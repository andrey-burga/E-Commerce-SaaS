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

export const getAdminStoreStats = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  if (!storeId) {
    throw new AppError(400, 'ID de tienda requerido', 'STORE_ID_REQUIRED');
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86_400_000);

  const [store, orders, products] = await Promise.all([
    prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true, name: true, slug: true, currency: true },
    }),
    prisma.order.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        guestInfo: true,
        total: true,
        paymentMethod: true,
        paymentStatus: true,
        orderStatus: true,
        createdAt: true,
        customer: { select: { id: true, fullName: true, email: true } },
      },
    }),
    prisma.product.findMany({
      where: { storeId, isActive: true },
      select: { id: true, name: true, slug: true, stock: true, price: true },
    }),
  ]);

  const monthlyApprovedOrders = orders.filter(
    (o) =>
      o.paymentStatus === PaymentStatus.APPROVED &&
      new Date(o.createdAt).getTime() >= thirtyDaysAgo.getTime()
  );
  const monthlyRevenue = monthlyApprovedOrders.reduce((acc, o) => acc + Number(o.total), 0);

  const allApprovedOrders = orders.filter((o) => o.paymentStatus === PaymentStatus.APPROVED);
  const totalApprovedRevenue = allApprovedOrders.reduce((acc, o) => acc + Number(o.total), 0);
  const averageOrderValue =
    allApprovedOrders.length > 0 ? Math.round(totalApprovedRevenue / allApprovedOrders.length) : 0;

  const pendingPaymentCount = orders.filter(
    (o) =>
      o.orderStatus !== OrderStatus.CANCELLED &&
      (o.paymentStatus === PaymentStatus.PENDING || o.paymentStatus === PaymentStatus.PROOF_UPLOADED)
  ).length;

  const pendingShipmentCount = orders.filter(
    (o) =>
      o.paymentStatus === PaymentStatus.APPROVED &&
      (o.orderStatus === OrderStatus.NEW || o.orderStatus === OrderStatus.PROCESSING)
  ).length;

  const pendingOrdersCount = orders.filter(
    (o) =>
      o.orderStatus !== OrderStatus.CANCELLED &&
      o.orderStatus !== OrderStatus.DELIVERED &&
      (o.paymentStatus === PaymentStatus.PENDING ||
        o.paymentStatus === PaymentStatus.PROOF_UPLOADED ||
        o.orderStatus === OrderStatus.NEW ||
        o.orderStatus === OrderStatus.PROCESSING)
  ).length;

  const lowStockProducts = products
    .filter((p) => p.stock <= 5)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      stock: p.stock,
      price: Number(p.price),
    }));

  // 14-day series
  const dayKeys: string[] = [];
  const dailyMap = new Map<string, { date: string; label: string; revenue: number; orders: number }>();

  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
    dayKeys.push(key);
    dailyMap.set(key, { date: key, label, revenue: 0, orders: 0 });
  }

  for (const o of orders) {
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    const bucket = dailyMap.get(key);
    if (!bucket) continue;
    bucket.orders += 1;
    if (o.paymentStatus === PaymentStatus.APPROVED) {
      bucket.revenue += Number(o.total);
    }
  }

  const dailySeries = dayKeys.map((k) => dailyMap.get(k)!);

  const attentionOrders = orders
    .filter(
      (o) =>
        o.orderStatus !== OrderStatus.CANCELLED &&
        (o.paymentStatus === PaymentStatus.PROOF_UPLOADED ||
          o.paymentStatus === PaymentStatus.PENDING ||
          o.orderStatus === OrderStatus.NEW)
    )
    .slice(0, 6);

  res.status(200).json({
    success: true,
    data: {
      store,
      monthlyRevenue,
      monthlyOrdersCount: monthlyApprovedOrders.length,
      totalOrdersCount: orders.length,
      pendingOrdersCount,
      pendingPaymentCount,
      pendingShipmentCount,
      averageOrderValue,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      dailySeries,
      attentionOrders,
    },
  });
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
        discountAmount: true,
        couponCode: true,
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
            selectedOptions: true,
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
