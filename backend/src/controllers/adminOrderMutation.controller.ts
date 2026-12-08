import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { extractClientIp, recordOrderAuditLog } from '../utils/auditLogger';
import { restoreOrderStock } from '../utils/orderAccess';
import { adminOrderIdParamSchema } from './adminOrderQuery.controller';

export const reviewTransferPaymentSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  notes: z.string().trim().min(3, 'Debe registrar una nota de auditoría').max(500),
});

export const updateOrderStatusSchema = z.object({
  orderStatus: z.enum(OrderStatus),
  trackingNumber: z.string().trim().min(2).max(120).nullable().optional(),
  notes: z.string().trim().min(3, 'Debe registrar una nota de auditoría').max(500),
});

export const reviewTransferPayment = asyncHandler(
  async (req: StoreRequest, res: Response) => {
    const { id } = req.params as z.infer<typeof adminOrderIdParamSchema>;
    const storeId = req.targetStoreId ?? req.store?.id;
    const { decision, notes } = req.body as z.infer<typeof reviewTransferPaymentSchema>;
    const adminUserId = req.user!.id;
    const ipAddress = extractClientIp(req);

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: { select: { productId: true, quantity: true } } },
      });

      if (!order || order.storeId !== storeId) {
        throw new AppError(404, 'Orden no encontrada', 'ORDER_NOT_FOUND');
      }
      if (order.paymentMethod !== PaymentMethod.TRANSFER) {
        throw new AppError(
          400,
          'Solo aplicable a órdenes por transferencia',
          'INVALID_PAYMENT_METHOD'
        );
      }
      if (order.orderStatus === OrderStatus.CANCELLED) {
        throw new AppError(409, 'La orden ya está cancelada', 'ORDER_CANCELLED');
      }
      if (order.paymentStatus === PaymentStatus.APPROVED) {
        throw new AppError(409, 'El pago ya fue aprobado', 'PAYMENT_ALREADY_APPROVED');
      }

      if (decision === 'REJECTED' && !order.stockRestored) {
        await restoreOrderStock(tx, order.items);
      }

      const nextPaymentStatus =
        decision === 'APPROVED' ? PaymentStatus.APPROVED : PaymentStatus.REJECTED;
      const nextOrderStatus =
        decision === 'APPROVED'
          ? order.orderStatus === OrderStatus.NEW
            ? OrderStatus.PROCESSING
            : order.orderStatus
          : OrderStatus.CANCELLED;

      const saved = await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: nextPaymentStatus,
          orderStatus: nextOrderStatus,
          ...(decision === 'REJECTED' ? { stockRestored: true } : {}),
        },
        select: {
          id: true,
          orderNumber: true,
          paymentStatus: true,
          orderStatus: true,
          stockRestored: true,
          updatedAt: true,
        },
      });

      await recordOrderAuditLog(
        {
          orderId: order.id,
          changedByUserId: adminUserId,
          previousStatus: `ORDER:${order.orderStatus}|PAYMENT:${order.paymentStatus}`,
          newStatus: `ORDER:${nextOrderStatus}|PAYMENT:${nextPaymentStatus}`,
          notes,
          ipAddress,
        },
        tx
      );

      return saved;
    });

    res.status(200).json({ success: true, data: updated });
  }
);

export const updateAdminOrderStatus = asyncHandler(
  async (req: StoreRequest, res: Response) => {
    const { id } = req.params as z.infer<typeof adminOrderIdParamSchema>;
    const storeId = req.targetStoreId ?? req.store?.id;
    const { orderStatus, trackingNumber, notes } = req.body as z.infer<
      typeof updateOrderStatusSchema
    >;
    const adminUserId = req.user!.id;
    const ipAddress = extractClientIp(req);

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: { select: { productId: true, quantity: true } } },
      });

      if (!order || order.storeId !== storeId) {
        throw new AppError(404, 'Orden no encontrada', 'ORDER_NOT_FOUND');
      }
      if (order.orderStatus === OrderStatus.CANCELLED) {
        throw new AppError(409, 'No se puede modificar una orden cancelada', 'ORDER_CANCELLED');
      }
      if (order.orderStatus === OrderStatus.DELIVERED && orderStatus !== OrderStatus.DELIVERED) {
        throw new AppError(
          409,
          'Una orden entregada no puede retroceder',
          'INVALID_STATUS_TRANSITION'
        );
      }

      if (orderStatus === OrderStatus.CANCELLED && !order.stockRestored) {
        await restoreOrderStock(tx, order.items);
      }

      const saved = await tx.order.update({
        where: { id: order.id },
        data: {
          orderStatus,
          ...(trackingNumber !== undefined ? { trackingNumber } : {}),
          ...(orderStatus === OrderStatus.CANCELLED ? { stockRestored: true } : {}),
        },
        select: {
          id: true,
          orderNumber: true,
          orderStatus: true,
          paymentStatus: true,
          trackingNumber: true,
          stockRestored: true,
          updatedAt: true,
        },
      });

      await recordOrderAuditLog(
        {
          orderId: order.id,
          changedByUserId: adminUserId,
          previousStatus: `ORDER:${order.orderStatus}`,
          newStatus: `ORDER:${orderStatus}`,
          notes: trackingNumber ? `${notes} (Tracking: ${trackingNumber})` : notes,
          ipAddress,
        },
        tx
      );

      return saved;
    });

    res.status(200).json({ success: true, data: updated });
  }
);
