import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { extractClientIp, recordOrderAuditLog } from '../utils/auditLogger';
import { verifyOrderOwnership } from '../utils/orderAccess';

const httpUrlSchema = z
  .string()
  .trim()
  .url('URL de comprobante inválida')
  .max(500)
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'URL debe usar http/https');

export const orderIdParamSchema = z.object({
  id: z.string().uuid('ID de orden inválido'),
});

export const uploadProofSchema = z.object({
  paymentProofUrl: httpUrlSchema,
  orderAccessToken: z.string().trim().min(16).max(128).optional(),
});

export const uploadOrderProof = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { id } = req.params as z.infer<typeof orderIdParamSchema>;
  const { paymentProofUrl, orderAccessToken } = req.body as z.infer<typeof uploadProofSchema>;
  const headerToken = req.headers['x-order-token'];
  const providedToken =
    orderAccessToken ?? (typeof headerToken === 'string' ? headerToken : undefined);
  const ipAddress = extractClientIp(req);

  const updatedOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      select: {
        id: true,
        customerId: true,
        orderAccessTokenHash: true,
        paymentMethod: true,
        paymentStatus: true,
        orderStatus: true,
      },
    });

    if (!order) {
      throw new AppError(404, 'Orden no encontrada', 'ORDER_NOT_FOUND');
    }

    verifyOrderOwnership(order, req.user, providedToken);

    if (order.paymentMethod !== PaymentMethod.TRANSFER) {
      throw new AppError(400, 'Esta orden no utiliza pago por transferencia', 'INVALID_PAYMENT_METHOD');
    }

    if (order.orderStatus === OrderStatus.CANCELLED) {
      throw new AppError(409, 'La orden se encuentra cancelada', 'ORDER_CANCELLED');
    }

    if (
      order.paymentStatus !== PaymentStatus.PENDING &&
      order.paymentStatus !== PaymentStatus.REJECTED
    ) {
      throw new AppError(
        409,
        'El estado actual del pago no admite nuevo comprobante',
        'INVALID_PAYMENT_STATUS'
      );
    }

    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        paymentProofUrl,
        paymentStatus: PaymentStatus.PROOF_UPLOADED,
      },
      select: {
        id: true,
        orderNumber: true,
        paymentStatus: true,
        orderStatus: true,
        paymentProofUrl: true,
        updatedAt: true,
      },
    });

    await recordOrderAuditLog(
      {
        orderId: order.id,
        changedByUserId: req.user?.id ?? null,
        previousStatus: `PAYMENT:${order.paymentStatus}`,
        newStatus: `PAYMENT:${PaymentStatus.PROOF_UPLOADED}`,
        notes: 'Comprobante de transferencia adjuntado por el comprador',
        ipAddress,
      },
      tx
    );

    return updated;
  });

  res.status(200).json({ success: true, data: updatedOrder });
});

export const getOrderById = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { id } = req.params as z.infer<typeof orderIdParamSchema>;
  const headerToken = req.headers['x-order-token'];
  const providedToken = typeof headerToken === 'string' ? headerToken : undefined;

  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      orderNumber: true,
      customerId: true,
      orderAccessTokenHash: true,
      guestInfo: true,
      subtotal: true,
      discountAmount: true,
      couponCode: true,
      shippingCost: true,
      total: true,
      paymentMethod: true,
      paymentStatus: true,
      orderStatus: true,
      paymentProofUrl: true,
      trackingNumber: true,
      createdAt: true,
      updatedAt: true,
      items: {
        select: {
          id: true,
          productId: true,
          quantity: true,
          unitPrice: true,
          selectedOptions: true,
          product: { select: { name: true, slug: true, images: true } },
        },
      },
      auditLogs: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          previousStatus: true,
          newStatus: true,
          notes: true,
          createdAt: true,
        },
      },
    },
  });

  if (!order) {
    throw new AppError(404, 'Orden no encontrada', 'ORDER_NOT_FOUND');
  }

  verifyOrderOwnership(order, req.user, providedToken);

  const { orderAccessTokenHash: _omitted, ...safeOrder } = order;
  res.status(200).json({ success: true, data: safeOrder });
});
