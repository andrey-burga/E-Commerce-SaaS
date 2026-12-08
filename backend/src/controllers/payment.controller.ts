import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { extractClientIp, recordOrderAuditLog } from '../utils/auditLogger';
import {
  createMpCheckoutPreference,
  fetchMpPaymentById,
  verifyMercadoPagoSignature,
} from '../utils/mercadopago';
import { restoreOrderStock, verifyOrderOwnership } from '../utils/orderAccess';

export const createPreferenceSchema = z.object({
  orderId: z.string().uuid('ID de orden inválido'),
  orderAccessToken: z.string().trim().min(16).max(128).optional(),
});

export const createMercadoPagoPreference = asyncHandler(
  async (req: StoreRequest, res: Response) => {
    const { orderId, orderAccessToken } = req.body as z.infer<typeof createPreferenceSchema>;
    const headerToken = req.headers['x-order-token'];
    const providedToken =
      orderAccessToken ?? (typeof headerToken === 'string' ? headerToken : undefined);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { product: { select: { name: true } } } },
        store: { select: { id: true, activePaymentMethods: true, mercadopagoAccessToken: true } },
      },
    });

    if (!order) {
      throw new AppError(404, 'Orden no encontrada', 'ORDER_NOT_FOUND');
    }

    verifyOrderOwnership(order, req.user, providedToken);

    if (order.paymentMethod !== PaymentMethod.MERCADOPAGO) {
      throw new AppError(400, 'La orden no usa Mercado Pago', 'INVALID_PAYMENT_METHOD');
    }
    if (order.orderStatus === OrderStatus.CANCELLED) {
      throw new AppError(409, 'La orden se encuentra cancelada', 'ORDER_CANCELLED');
    }
    if (order.paymentStatus === PaymentStatus.APPROVED) {
      throw new AppError(409, 'La orden ya fue pagada', 'ORDER_ALREADY_PAID');
    }

    const storeConfig = order.store;
    if (
      !storeConfig ||
      !storeConfig.activePaymentMethods.includes(PaymentMethod.MERCADOPAGO) ||
      !storeConfig.mercadopagoAccessToken
    ) {
      throw new AppError(503, 'Mercado Pago no está configurado en la tienda', 'MP_NOT_CONFIGURED');
    }

    const preference = await createMpCheckoutPreference({
      accessToken: storeConfig.mercadopagoAccessToken,
      orderId: order.id,
      items: order.items.map((item) => ({
        id: item.productId,
        title: item.product.name,
        quantity: item.quantity,
        unit_price: Number(item.unitPrice),
      })),
      shippingCost: Number(order.shippingCost),
    });

    res.status(200).json({ success: true, data: preference });
  }
);

export const handleMercadoPagoWebhook = asyncHandler(async (req: Request, res: Response) => {
  const rawTopic = req.query.type ?? req.query.topic ?? req.body?.type ?? req.body?.topic;
  const rawDataId = req.query['data.id'] ?? req.query.id ?? req.body?.data?.id;

  if (typeof rawDataId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(rawDataId)) {
    throw new AppError(400, 'Identificador de notificación inválido', 'INVALID_WEBHOOK_PAYLOAD');
  }

  verifyMercadoPagoSignature(req, rawDataId);

  if (rawTopic && rawTopic !== 'payment') {
    res.status(200).json({ success: true, ignored: true });
    return;
  }

  // Find order first or check fallback store
  const tempOrderPayment = await fetchMpPaymentByIdAnyStore(rawDataId);
  if (!tempOrderPayment?.externalReference) {
    res.status(200).json({ success: true, ignored: true });
    return;
  }

  const orderId = tempOrderPayment.externalReference;
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { store: { select: { mercadopagoAccessToken: true } }, items: { select: { productId: true, quantity: true } } },
  });

  if (!order || !order.store?.mercadopagoAccessToken) {
    res.status(200).json({ success: true, ignored: true });
    return;
  }

  const paymentData = await fetchMpPaymentById(order.store.mercadopagoAccessToken, rawDataId);

  let targetPaymentStatus: PaymentStatus | null = null;
  if (paymentData.status === 'approved') {
    targetPaymentStatus = PaymentStatus.APPROVED;
  } else if (['rejected', 'cancelled', 'refunded', 'charged_back'].includes(paymentData.status)) {
    targetPaymentStatus = PaymentStatus.REJECTED;
  }

  if (!targetPaymentStatus) {
    res.status(200).json({ success: true, status: paymentData.status });
    return;
  }

  const ipAddress = extractClientIp(req);

  await prisma.$transaction(async (tx) => {
    if (
      order.paymentStatus === targetPaymentStatus &&
      order.externalPaymentId === paymentData.id
    ) {
      return;
    }

    if (targetPaymentStatus === PaymentStatus.APPROVED) {
      if (
        typeof paymentData.transactionAmount !== 'number' ||
        Math.abs(Number(order.total) - paymentData.transactionAmount) > 0.01
      ) {
        throw new AppError(400, 'Monto de pago no coincide con la orden', 'AMOUNT_MISMATCH');
      }

      const nextOrderStatus =
        order.orderStatus === OrderStatus.NEW ? OrderStatus.PROCESSING : order.orderStatus;

      await tx.order.update({
        where: { id: order.id },
        data: { paymentStatus: PaymentStatus.APPROVED, orderStatus: nextOrderStatus, externalPaymentId: paymentData.id },
      });

      await recordOrderAuditLog({
        orderId: order.id,
        changedByUserId: null,
        previousStatus: `ORDER:${order.orderStatus}|PAYMENT:${order.paymentStatus}`,
        newStatus: `ORDER:${nextOrderStatus}|PAYMENT:${PaymentStatus.APPROVED}`,
        notes: `Webhook Mercado Pago (${paymentData.status}) pago ${paymentData.id}`,
        ipAddress,
      }, tx);
      return;
    }

    if (!order.stockRestored) {
      await restoreOrderStock(tx, order.items);
    }

    const nextOrderStatus =
      order.orderStatus === OrderStatus.DELIVERED ? OrderStatus.DELIVERED : OrderStatus.CANCELLED;

    await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: PaymentStatus.REJECTED,
        orderStatus: nextOrderStatus,
        stockRestored: true,
        externalPaymentId: paymentData.id,
      },
    });

    await recordOrderAuditLog(
      {
        orderId: order.id,
        changedByUserId: null,
        previousStatus: `ORDER:${order.orderStatus}|PAYMENT:${order.paymentStatus}`,
        newStatus: `ORDER:${nextOrderStatus}|PAYMENT:${PaymentStatus.REJECTED}`,
        notes: `Webhook Mercado Pago (${paymentData.status}) pago ${paymentData.id} - stock restituido`,
        ipAddress,
      },
      tx
    );
  });

  res.status(200).json({ success: true });
});

async function fetchMpPaymentByIdAnyStore(paymentId: string) {
  const stores = await prisma.store.findMany({
    where: { mercadopagoAccessToken: { not: null } },
    select: { mercadopagoAccessToken: true },
  });
  for (const s of stores) {
    if (!s.mercadopagoAccessToken) continue;
    try {
      const p = await fetchMpPaymentById(s.mercadopagoAccessToken, paymentId);
      if (p) return p;
    } catch {
      // try next store
    }
  }
  return null;
}
