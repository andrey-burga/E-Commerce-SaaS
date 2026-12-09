import { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { extractClientIp, recordOrderAuditLog } from '../utils/auditLogger';
import { selectedOptionsValidator } from '../utils/businessPresets';
import { generateOrderAccessToken } from '../utils/orderAccess';
import { validateCouponForStore } from './coupon.controller';

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid('ID de producto inválido'),
        quantity: z.number().int().min(1).max(100),
        selectedOptions: selectedOptionsValidator.nullable().optional(),
      })
    )
    .min(1, 'La orden debe contener al menos un producto')
    .max(50),
  shippingZoneId: z.string().uuid('Zona de envío inválida'),
  paymentMethod: z.enum(PaymentMethod),
  couponCode: z.string().trim().max(40).optional(),
  guestInfo: z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().toLowerCase().email().max(255).optional(),
    phone: z.string().trim().min(5).max(30),
    address: z.string().trim().min(5).max(255),
    city: z.string().trim().min(2).max(100),
    notes: z.string().trim().max(500).optional(),
  }),
});

export const createOrder = asyncHandler(async (req: StoreRequest, res: Response) => {
  const store = req.store;
  if (!store) {
    throw new AppError(404, 'Tienda no encontrada', 'STORE_NOT_FOUND');
  }

  const payload = req.body as z.infer<typeof createOrderSchema>;
  const customerId = req.user?.id ?? null;

  const contactName = payload.guestInfo.fullName ?? req.user?.fullName;
  const contactEmail = payload.guestInfo.email ?? req.user?.email;

  if (!contactName || !contactEmail) {
    throw new AppError(400, 'Nombre y correo de contacto son requeridos', 'CONTACT_INFO_REQUIRED');
  }

  if (!store.activePaymentMethods.includes(payload.paymentMethod)) {
    throw new AppError(400, 'Método de pago no habilitado en la tienda', 'PAYMENT_METHOD_DISABLED');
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
    const shippingZone = await tx.shippingZone.findFirst({
      where: { id: payload.shippingZoneId, storeId: store.id, isActive: true },
    });
    if (!shippingZone) {
      throw new AppError(404, 'Zona de envío no disponible', 'SHIPPING_ZONE_NOT_FOUND');
    }

    const products = await tx.product.findMany({
      where: { id: { in: productIds }, storeId: store.id, isActive: true, category: { isActive: true } },
      select: { id: true, name: true, price: true },
    });
    if (products.length !== productIds.length) {
      throw new AppError(400, 'Uno o más productos no están disponibles', 'PRODUCT_UNAVAILABLE');
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const [productId, totalQty] of sortedEntries) {
      const product = productMap.get(productId)!;
      const updated = await tx.product.updateMany({
        where: { id: productId, storeId: store.id, isActive: true, stock: { gte: totalQty } },
        data: { stock: { decrement: totalQty } },
      });

      if (updated.count === 0) {
        throw new AppError(409, `Stock insuficiente para ${product.name}`, 'INSUFFICIENT_STOCK');
      }
    }

    let subtotal = new Prisma.Decimal(0);
    const orderItemsData: Array<{
      productId: string;
      quantity: number;
      unitPrice: Prisma.Decimal;
      selectedOptions: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput;
    }> = [];

    for (const item of payload.items) {
      const product = productMap.get(item.productId)!;
      subtotal = subtotal.plus(product.price.mul(item.quantity));
      orderItemsData.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.price,
        selectedOptions:
          item.selectedOptions && Object.keys(item.selectedOptions).length > 0
            ? (item.selectedOptions as Prisma.InputJsonValue)
            : Prisma.JsonNull,
      });
    }

    let discountAmount = new Prisma.Decimal(0);
    let appliedCouponCode: string | null = null;

    if (payload.couponCode && payload.couponCode.trim().length > 0) {
      const { coupon, discountAmount: computedDiscount } = await validateCouponForStore(
        tx,
        store.id,
        payload.couponCode,
        subtotal
      );

      if (coupon.maxUses !== null) {
        const couponUpdate = await tx.coupon.updateMany({
          where: {
            id: coupon.id,
            storeId: store.id,
            isActive: true,
            usedCount: { lt: coupon.maxUses },
          },
          data: { usedCount: { increment: 1 } },
        });
        if (couponUpdate.count === 0) {
          throw new AppError(409, 'Este cupón alcanzó su límite máximo de usos', 'COUPON_EXHAUSTED');
        }
      } else {
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      discountAmount = computedDiscount;
      appliedCouponCode = coupon.code;
    }

    const freeThreshold =
      store.freeShippingThreshold !== null && store.freeShippingThreshold !== undefined
        ? new Prisma.Decimal(store.freeShippingThreshold)
        : null;
    const netSubtotal = subtotal.minus(discountAmount);
    const qualifiesFreeShipping =
      freeThreshold !== null && freeThreshold.gt(0) && netSubtotal.gte(freeThreshold);

    const shippingCost = qualifiesFreeShipping ? new Prisma.Decimal(0) : shippingZone.cost;
    const total = netSubtotal.plus(shippingCost);

    const order = await tx.order.create({
      data: {
        storeId: store.id,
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
        discountAmount,
        couponCode: appliedCouponCode,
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
        discountAmount: true,
        couponCode: true,
        shippingCost: true,
        total: true,
        paymentMethod: true,
        paymentStatus: true,
        orderStatus: true,
        createdAt: true,
        items: {
          select: {
            id: true,
            productId: true,
            quantity: true,
            unitPrice: true,
            selectedOptions: true,
          },
        },
      },
    });

    await recordOrderAuditLog(
      {
        orderId: order.id,
        changedByUserId: customerId,
        previousStatus: 'NONE',
        newStatus: `ORDER:${OrderStatus.NEW}|PAYMENT:${PaymentStatus.PENDING}`,
        notes: appliedCouponCode
          ? `Orden creada con cupón ${appliedCouponCode} y reserva atómica de stock`
          : 'Orden creada con reserva atómica de stock',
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
