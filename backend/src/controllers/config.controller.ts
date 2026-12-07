import { PaymentMethod, Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';

const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Color hexadecimal inválido (#RRGGBB)');

const httpUrlSchema = z
  .string()
  .trim()
  .url('URL inválida')
  .refine(
    (value) => value.startsWith('https://') || value.startsWith('http://'),
    'Solo se permiten URLs http o https'
  );

const bankDetailsSchema = z.object({
  bankName: z.string().trim().min(2).max(100),
  accountType: z.string().trim().min(2).max(50),
  accountNumber: z.string().trim().min(4).max(60),
  holderName: z.string().trim().min(2).max(120),
  documentId: z.string().trim().min(4).max(40),
  instructions: z.string().trim().max(500).optional(),
});

export const updateStoreConfigSchema = z.object({
  storeName: z.string().trim().min(2).max(120),
  logoUrl: httpUrlSchema.nullable().optional(),
  primaryColor: hexColorSchema,
  secondaryColor: hexColorSchema,
  accentColor: hexColorSchema,
  bankDetails: bankDetailsSchema.nullable().optional(),
  mercadopagoPublicKey: z.string().trim().min(1).max(255).nullable().optional(),
  mercadopagoAccessToken: z.string().trim().min(1).max(255).nullable().optional(),
  activePaymentMethods: z
    .array(z.enum(PaymentMethod))
    .min(1, 'Debe haber al menos un método de pago activo')
    .transform((methods) => Array.from(new Set(methods))),
});

const publicConfigSelect = {
  storeName: true,
  logoUrl: true,
  primaryColor: true,
  secondaryColor: true,
  accentColor: true,
  bankDetails: true,
  mercadopagoPublicKey: true,
  activePaymentMethods: true,
  updatedAt: true,
} as const;

const DEFAULT_PUBLIC_CONFIG = {
  storeName: 'Mi Tienda SaaS',
  logoUrl: null,
  primaryColor: '#0F172A',
  secondaryColor: '#334155',
  accentColor: '#2563EB',
  bankDetails: null,
  mercadopagoPublicKey: null,
  activePaymentMethods: [PaymentMethod.TRANSFER],
  updatedAt: null,
};

export const getPublicConfig = asyncHandler(async (_req: Request, res: Response) => {
  const config = await prisma.storeConfig.findUnique({
    where: { singletonKey: 'DEFAULT' },
    select: publicConfigSelect,
  });

  res.status(200).json({
    success: true,
    data: config ?? DEFAULT_PUBLIC_CONFIG,
  });
});

export const updateSuperadminConfig = asyncHandler(async (req: Request, res: Response) => {
  const payload = req.body as z.infer<typeof updateStoreConfigSchema>;

  const bankDetailsValue: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined =
    payload.bankDetails === undefined
      ? undefined
      : payload.bankDetails === null
        ? Prisma.JsonNull
        : payload.bankDetails;

  const updated = await prisma.storeConfig.upsert({
    where: { singletonKey: 'DEFAULT' },
    create: {
      singletonKey: 'DEFAULT',
      storeName: payload.storeName,
      logoUrl: payload.logoUrl ?? null,
      primaryColor: payload.primaryColor,
      secondaryColor: payload.secondaryColor,
      accentColor: payload.accentColor,
      bankDetails: bankDetailsValue ?? Prisma.JsonNull,
      mercadopagoPublicKey: payload.mercadopagoPublicKey ?? null,
      mercadopagoAccessToken: payload.mercadopagoAccessToken ?? null,
      activePaymentMethods: payload.activePaymentMethods,
    },
    update: {
      storeName: payload.storeName,
      ...(payload.logoUrl !== undefined ? { logoUrl: payload.logoUrl } : {}),
      primaryColor: payload.primaryColor,
      secondaryColor: payload.secondaryColor,
      accentColor: payload.accentColor,
      ...(bankDetailsValue !== undefined ? { bankDetails: bankDetailsValue } : {}),
      ...(payload.mercadopagoPublicKey !== undefined
        ? { mercadopagoPublicKey: payload.mercadopagoPublicKey }
        : {}),
      ...(payload.mercadopagoAccessToken !== undefined
        ? { mercadopagoAccessToken: payload.mercadopagoAccessToken }
        : {}),
      activePaymentMethods: payload.activePaymentMethods,
    },
    select: {
      ...publicConfigSelect,
      mercadopagoAccessToken: true,
    },
  });

  const { mercadopagoAccessToken, ...publicFields } = updated;

  res.status(200).json({
    success: true,
    data: {
      ...publicFields,
      mercadopagoAccessTokenConfigured: Boolean(mercadopagoAccessToken),
    },
  });
});
