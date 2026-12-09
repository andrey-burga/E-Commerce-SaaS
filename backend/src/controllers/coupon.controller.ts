import { Coupon, DiscountType, Prisma } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';

export const couponIdParamSchema = z.object({
  id: z.string().uuid('ID de cupón inválido'),
});

export const createCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,32}$/, 'El código debe tener 3-32 caracteres alfanuméricos, guión o guión bajo'),
    discountType: z.enum(DiscountType),
    value: z.coerce.number().positive('El valor del descuento debe ser mayor a 0'),
    minOrderAmount: z.coerce.number().min(0).nullable().optional(),
    maxUses: z.coerce.number().int().min(1).nullable().optional(),
    expiresAt: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) => data.discountType !== DiscountType.PERCENTAGE || data.value <= 100,
    { message: 'El descuento porcentual no puede superar 100%', path: ['value'] }
  );

export const updateCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,32}$/, 'Código inválido')
      .optional(),
    discountType: z.enum(DiscountType).optional(),
    value: z.coerce.number().positive().optional(),
    minOrderAmount: z.coerce.number().min(0).nullable().optional(),
    maxUses: z.coerce.number().int().min(1).nullable().optional(),
    expiresAt: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, 'Envía al menos un campo para actualizar');

export const validateCouponSchema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal: z.coerce.number().nonnegative(),
});

export async function validateCouponForStore(
  tx: Pick<typeof prisma, 'coupon'>,
  storeId: string,
  rawCode: string,
  subtotalDecimal: Prisma.Decimal
): Promise<{ coupon: Coupon; discountAmount: Prisma.Decimal }> {
  const normalizedCode = rawCode.trim().toUpperCase();
  const coupon = await tx.coupon.findUnique({
    where: { storeId_code: { storeId, code: normalizedCode } },
  });

  if (!coupon) {
    throw new AppError(404, 'El cupón ingresado no existe en esta tienda', 'COUPON_NOT_FOUND');
  }

  if (!coupon.isActive) {
    throw new AppError(400, 'Este cupón está desactivado', 'COUPON_INACTIVE');
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    throw new AppError(400, 'Este cupón ha expirado', 'COUPON_EXPIRED');
  }

  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    throw new AppError(400, 'Este cupón alcanzó el límite máximo de usos', 'COUPON_EXHAUSTED');
  }

  if (coupon.minOrderAmount !== null) {
    const minAmount = new Prisma.Decimal(coupon.minOrderAmount);
    if (subtotalDecimal.lt(minAmount)) {
      throw new AppError(
        400,
        `El pedido mínimo para usar ${coupon.code} es $${Number(minAmount).toLocaleString('es-CO')}`,
        'COUPON_MIN_AMOUNT'
      );
    }
  }

  const couponVal = new Prisma.Decimal(coupon.value);
  let discountAmount =
    coupon.discountType === DiscountType.PERCENTAGE
      ? subtotalDecimal.mul(couponVal).div(100).toDecimalPlaces(2)
      : couponVal;

  if (discountAmount.gt(subtotalDecimal)) {
    discountAmount = subtotalDecimal;
  }
  if (discountAmount.lt(0)) {
    discountAmount = new Prisma.Decimal(0);
  }

  return { coupon, discountAmount };
}

function parseExpirationDate(raw: string | null | undefined): Date | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T23:59:59.999Z`);
  }
  return new Date(raw);
}

export const listAdminCoupons = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  if (!storeId) {
    throw new AppError(400, 'ID de tienda requerido', 'STORE_ID_REQUIRED');
  }

  const coupons = await prisma.coupon.findMany({
    where: { storeId },
    orderBy: { createdAt: 'desc' },
  });

  res.status(200).json({ success: true, data: coupons });
});

export const createAdminCoupon = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  if (!storeId) {
    throw new AppError(400, 'ID de tienda requerido', 'STORE_ID_REQUIRED');
  }

  const payload = req.body as z.infer<typeof createCouponSchema>;

  const existing = await prisma.coupon.findUnique({
    where: { storeId_code: { storeId, code: payload.code } },
  });
  if (existing) {
    throw new AppError(409, 'Ya existe un cupón con ese código en esta tienda', 'COUPON_EXISTS');
  }

  const coupon = await prisma.coupon.create({
    data: {
      storeId,
      code: payload.code,
      discountType: payload.discountType,
      value: new Prisma.Decimal(payload.value.toFixed(2)),
      minOrderAmount:
        payload.minOrderAmount !== undefined && payload.minOrderAmount !== null
          ? new Prisma.Decimal(payload.minOrderAmount.toFixed(2))
          : null,
      maxUses: payload.maxUses ?? null,
      expiresAt: parseExpirationDate(payload.expiresAt) ?? null,
      isActive: payload.isActive,
    },
  });

  res.status(201).json({ success: true, data: coupon });
});

export const updateAdminCoupon = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  const { id } = req.params as z.infer<typeof couponIdParamSchema>;
  const payload = req.body as z.infer<typeof updateCouponSchema>;

  const existing = await prisma.coupon.findFirst({ where: { id, storeId: storeId ?? undefined } });
  if (!existing || existing.storeId !== storeId) {
    throw new AppError(404, 'Cupón no encontrado', 'COUPON_NOT_FOUND');
  }

  const nextType = payload.discountType ?? existing.discountType;
  const nextVal = payload.value ?? Number(existing.value);
  if (nextType === DiscountType.PERCENTAGE && nextVal > 100) {
    throw new AppError(400, 'El descuento porcentual no puede superar 100%', 'INVALID_PERCENTAGE');
  }

  if (payload.code && payload.code !== existing.code) {
    const dup = await prisma.coupon.findUnique({
      where: { storeId_code: { storeId, code: payload.code } },
    });
    if (dup) {
      throw new AppError(409, 'Ya existe otro cupón con ese código', 'COUPON_EXISTS');
    }
  }

  const parsedExpires = parseExpirationDate(payload.expiresAt);

  const updated = await prisma.coupon.update({
    where: { id },
    data: {
      ...(payload.code !== undefined ? { code: payload.code } : {}),
      ...(payload.discountType !== undefined ? { discountType: payload.discountType } : {}),
      ...(payload.value !== undefined ? { value: new Prisma.Decimal(payload.value.toFixed(2)) } : {}),
      ...(payload.minOrderAmount !== undefined
        ? {
            minOrderAmount:
              payload.minOrderAmount === null
                ? null
                : new Prisma.Decimal(payload.minOrderAmount.toFixed(2)),
          }
        : {}),
      ...(payload.maxUses !== undefined ? { maxUses: payload.maxUses } : {}),
      ...(parsedExpires !== undefined ? { expiresAt: parsedExpires } : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    },
  });

  res.status(200).json({ success: true, data: updated });
});

export const deleteAdminCoupon = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  const { id } = req.params as z.infer<typeof couponIdParamSchema>;

  const existing = await prisma.coupon.findFirst({ where: { id, storeId: storeId ?? undefined } });
  if (!existing || existing.storeId !== storeId) {
    throw new AppError(404, 'Cupón no encontrado', 'COUPON_NOT_FOUND');
  }

  await prisma.coupon.delete({ where: { id } });
  res.status(200).json({ success: true, data: { id, deleted: true } });
});

export const validatePublicCoupon = asyncHandler(async (req: StoreRequest, res: Response) => {
  const store = req.store;
  if (!store) {
    throw new AppError(404, 'Tienda no encontrada', 'STORE_NOT_FOUND');
  }

  const { code, subtotal } = req.body as z.infer<typeof validateCouponSchema>;
  const subtotalDec = new Prisma.Decimal(subtotal.toFixed(2));
  const { coupon, discountAmount } = await validateCouponForStore(prisma, store.id, code, subtotalDec);

  res.status(200).json({
    success: true,
    data: {
      code: coupon.code,
      discountType: coupon.discountType,
      value: Number(coupon.value),
      discountAmount: Number(discountAmount),
    },
  });
});
