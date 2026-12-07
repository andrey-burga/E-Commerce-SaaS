import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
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

export const listPublicShippingZones = asyncHandler(async (_req: Request, res: Response) => {
  const zones = await prisma.shippingZone.findMany({
    where: { isActive: true },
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

export const listAdminShippingZones = asyncHandler(async (_req: Request, res: Response) => {
  const zones = await prisma.shippingZone.findMany({
    orderBy: [{ department: 'asc' }, { city: 'asc' }],
  });

  res.status(200).json({ success: true, data: zones });
});

export const createShippingZone = asyncHandler(async (req: Request, res: Response) => {
  const payload = req.body as z.infer<typeof createShippingZoneSchema>;

  const zone = await prisma.shippingZone.create({
    data: {
      ...payload,
      cost: new Prisma.Decimal(payload.cost.toFixed(2)),
    },
  });

  res.status(201).json({ success: true, data: zone });
});

export const updateShippingZone = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as z.infer<typeof shippingZoneIdParamSchema>;
  const payload = req.body as z.infer<typeof updateShippingZoneSchema>;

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

export const deleteShippingZone = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as z.infer<typeof shippingZoneIdParamSchema>;

  await prisma.shippingZone.delete({ where: { id } });

  res.status(200).json({ success: true, data: { id, deleted: true } });
});
