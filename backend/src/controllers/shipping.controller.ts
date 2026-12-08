import { Prisma } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';

export const shippingZoneIdParamSchema = z.object({
  id: z.string().uuid('ID de zona de envío inválido'),
});

export const createShippingZoneSchema = z.object({
  department: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  cost: z.coerce.number().min(0, 'El costo no puede ser negativo'),
  estimatedDays: z.string().trim().min(1).max(60),
  isActive: z.boolean().default(true),
});

export const updateShippingZoneSchema = createShippingZoneSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'Debe enviar al menos un campo para actualizar'
);

export const listPublicShippingZones = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.store?.id;
  const zones = await prisma.shippingZone.findMany({
    where: { storeId, isActive: true },
    orderBy: [{ department: 'asc' }, { city: 'asc' }],
    select: {
      id: true,
      department: true,
      city: true,
      cost: true,
      estimatedDays: true,
    },
  });

  res.status(200).json({ success: true, data: zones });
});

export const listAdminShippingZones = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  const zones = await prisma.shippingZone.findMany({
    where: { storeId },
    orderBy: [{ department: 'asc' }, { city: 'asc' }],
  });

  res.status(200).json({ success: true, data: zones });
});

export const createShippingZone = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  if (!storeId) {
    throw new AppError(400, 'ID de tienda requerido', 'STORE_ID_REQUIRED');
  }

  const payload = req.body as z.infer<typeof createShippingZoneSchema>;

  const zone = await prisma.shippingZone.create({
    data: {
      ...payload,
      storeId,
      cost: new Prisma.Decimal(payload.cost.toFixed(2)),
    },
  });

  res.status(201).json({ success: true, data: zone });
});

export const updateShippingZone = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { id } = req.params as z.infer<typeof shippingZoneIdParamSchema>;
  const storeId = req.targetStoreId ?? req.store?.id;
  const payload = req.body as z.infer<typeof updateShippingZoneSchema>;

  const existing = await prisma.shippingZone.findFirst({ where: { id, storeId } });
  if (!existing) {
    throw new AppError(404, 'Zona de envío no encontrada', 'SHIPPING_ZONE_NOT_FOUND');
  }

  const zone = await prisma.shippingZone.update({
    where: { id },
    data: {
      ...(payload.department !== undefined ? { department: payload.department } : {}),
      ...(payload.city !== undefined ? { city: payload.city } : {}),
      ...(payload.cost !== undefined ? { cost: new Prisma.Decimal(payload.cost.toFixed(2)) } : {}),
      ...(payload.estimatedDays !== undefined ? { estimatedDays: payload.estimatedDays } : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    },
  });

  res.status(200).json({ success: true, data: zone });
});

export const deleteShippingZone = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { id } = req.params as z.infer<typeof shippingZoneIdParamSchema>;
  const storeId = req.targetStoreId ?? req.store?.id;

  const existing = await prisma.shippingZone.findFirst({ where: { id, storeId } });
  if (!existing) {
    throw new AppError(404, 'Zona de envío no encontrada', 'SHIPPING_ZONE_NOT_FOUND');
  }

  await prisma.shippingZone.delete({ where: { id } });

  res.status(200).json({ success: true, data: { id, deleted: true } });
});
