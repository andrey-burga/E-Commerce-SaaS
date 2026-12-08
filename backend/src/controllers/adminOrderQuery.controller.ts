import { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';

export const adminOrderIdParamSchema = z.object({
  id: z.string().uuid('ID de orden inválido'),
});

export const listAdminOrdersQuerySchema = z.object({
  orderStatus: z.enum(OrderStatus).optional(),
  paymentStatus: z.enum(PaymentStatus).optional(),
  paymentMethod: z.enum(PaymentMethod).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listAdminOrders = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  const { orderStatus, paymentStatus, paymentMethod, search, page, limit } =
    req.query as unknown as z.infer<typeof listAdminOrdersQuerySchema>;

  const where: Prisma.OrderWhereInput = {
    storeId,
    ...(orderStatus ? { orderStatus } : {}),
    ...(paymentStatus ? { paymentStatus } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
  };

  if (search) {
    const numericOrderNumber = Number(search);
    where.OR = [
      ...(Number.isInteger(numericOrderNumber) && numericOrderNumber > 0
        ? [{ orderNumber: numericOrderNumber }]
        : []),
      { trackingNumber: { contains: search, mode: 'insensitive' } },
      { customer: { email: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        orderNumber: true,
        customerId: true,
        guestInfo: true,
        subtotal: true,
        shippingCost: true,
        total: true,
        paymentMethod: true,
        paymentStatus: true,
        orderStatus: true,
        paymentProofUrl: true,
        trackingNumber: true,
        createdAt: true,
        updatedAt: true,
        customer: { select: { id: true, email: true, fullName: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    },
  });
});

export const getAdminOrderDetail = asyncHandler(
  async (req: StoreRequest, res: Response) => {
    const { id } = req.params as z.infer<typeof adminOrderIdParamSchema>;
    const storeId = req.targetStoreId ?? req.store?.id;

    const order = await prisma.order.findUnique({
      where: { id },
      select: {
        id: true,
        storeId: true,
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
        stockRestored: true,
        paymentProofUrl: true,
        externalPaymentId: true,
        trackingNumber: true,
        createdAt: true,
        updatedAt: true,
        customer: { select: { id: true, email: true, fullName: true, phone: true } },
        items: {
          select: {
            id: true,
            productId: true,
            quantity: true,
            unitPrice: true,
            product: { select: { id: true, name: true, slug: true, images: true } },
          },
        },
        auditLogs: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            changedByUserId: true,
            previousStatus: true,
            newStatus: true,
            notes: true,
            ipAddress: true,
            createdAt: true,
            changedBy: { select: { id: true, fullName: true, email: true, role: true } },
          },
        },
      },
    });

    if (!order || order.storeId !== storeId) {
      throw new AppError(404, 'Orden no encontrada', 'ORDER_NOT_FOUND');
    }

    res.status(200).json({ success: true, data: order });
  }
);
