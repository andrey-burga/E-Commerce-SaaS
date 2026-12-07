import { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { extractClientIp, recordOrderAuditLog } from '../utils/auditLogger';
import { generateOrderAccessToken } from '../utils/orderAccess';

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid('ID de producto inválido'),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1, 'La orden debe contener al menos un producto')
    .max(50),
  shippingZoneId: z.string().uuid('Zona de envío inválida'),
  paymentMethod: z.enum(PaymentMethod),
  guestInfo: z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().toLowerCase().email().max(255).optional(),
    phone: z.string().trim().min(5).max(30),
    address: z.string().trim().min(5).max(255),
    city: z.string().trim().min(2).max(100),
    notes: z.string().trim().max(500).optional(),
  }),
});

export const createOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const payload = req.body as z.infer<typeof createOrderSchema>;
  const customerId = req.user?.id ?? null;

  const contactName = payload.guestInfo.fullName ?? req.user?.fullName;
  const contactEmail = payload.guestInfo.email ?? req.user?.email;

  if (!contactName || !contactEmail) {
    throw new AppError(400, 'Nombre y correo de contacto son requeridos', 'CONTACT_INFO_REQUIRED');
  }

  const quantityByProduct = new Map<string, number>();
  for (const item of payload.items) {
    quantityByProduct.set(
      item.productId,
      (quantityByProduct.get(item.productId) ?? 0) + item.quantity
    );
  }
  const sortedEntries = Array.from(quantityByProduct.entries()).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  const productIds = sortedEntries.map(([productId]) => productId);

  const { rawToken, tokenHash } = generateOrderAccessToken();
  const ipAddress = extractClientIp(req);

  const createdOrder = await prisma.$transaction(async (tx) => {
    const storeConfig = await tx.storeConfig.findUnique({
      where: { singletonKey: 'DEFAULT' },
      select: { activePaymentMethods: true },
    });
    const allowedMethods = storeConfig?.activePaymentMethods ?? [PaymentMethod.TRANSFER];
    if (!allowedMethods.includes(payload.paymentMethod)) {
      throw new AppError(400, 'Método de pago no habilitado en la tienda', 'PAYMENT_METHOD_DISABLED');
    }

    const shippingZone = await tx.shippingZone.findFirst({
      where: { id: payload.shippingZoneId, isActive: true },
    });
    if (!shippingZone) {
      throw new AppError(404, 'Zona de envío no disponible', 'SHIPPING_ZONE_NOT_FOUND');
    }

    const products = await tx.product.findMany({
      where: { id: { in: productIds }, isActive: true, category: { isActive: true } },
      select: { id: true, name: true, price: true },
    });
    if (products.length !== productIds.length) {
      throw new AppError(400, 'Uno o más productos no están disponibles', 'PRODUCT_UNAVAILABLE');
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    let subtotal = new Prisma.Decimal(0);
    const orderItemsData: Array<{ productId: string; quantity: number; unitPrice: Prisma.Decimal }> = [];

    for (const [productId, quantity] of sortedEntries) {
      const product = productMap.get(productId)!;
      const updated = await tx.product.updateMany({
        where: { id: productId, isActive: true, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });

      if (updated.count === 0) {
        throw new AppError(409, `Stock insuficiente para ${product.name}`, 'INSUFFICIENT_STOCK');
      }

      subtotal = subtotal.plus(product.price.mul(quantity));
      orderItemsData.push({ productId, quantity, unitPrice: product.price });
    }

    const shippingCost = shippingZone.cost;
    const total = subtotal.plus(shippingCost);

    const order = await tx.order.create({
      data: {
        customerId,
        shippingZoneId: shippingZone.id,
        guestInfo: {
          fullName: contactName,
          email: contactEmail,
          phone: payload.guestInfo.phone,
          address: payload.guestInfo.address,
          city: payload.guestInfo.city,
          ...(payload.guestInfo.notes ? { notes: payload.guestInfo.notes } : {}),
        },
        orderAccessTokenHash: tokenHash,
        subtotal,
        shippingCost,
        total,
        paymentMethod: payload.paymentMethod,
        paymentStatus: PaymentStatus.PENDING,
        orderStatus: OrderStatus.NEW,
        items: { create: orderItemsData },
      },
      select: {
        id: true,
        orderNumber: true,
        customerId: true,
        shippingZoneId: true,
        guestInfo: true,
        subtotal: true,
        shippingCost: true,
        total: true,
        paymentMethod: true,
        paymentStatus: true,
        orderStatus: true,
        createdAt: true,
        items: {
          select: { id: true, productId: true, quantity: true, unitPrice: true },
        },
      },
    });

    await recordOrderAuditLog(
      {
        orderId: order.id,
        changedByUserId: customerId,
        previousStatus: 'NONE',
        newStatus: `ORDER:${OrderStatus.NEW}|PAYMENT:${PaymentStatus.PENDING}`,
        notes: 'Orden creada con reserva atómica de stock',
        ipAddress,
      },
      tx
    );

    return order;
  });

  res.status(201).json({
    success: true,
    data: { order: createdOrder, orderAccessToken: rawToken },
  });
});
