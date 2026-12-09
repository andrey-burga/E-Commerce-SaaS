import { PaymentMethod, Prisma } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';

const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Color hexadecimal inválido (#RRGGBB)');

const httpUrlSchema = z
  .string()
  .trim()
  .url('URL inválida')
  .refine((v) => v.startsWith('https://') || v.startsWith('http://'), 'Solo se permiten URLs http o https');

const bankDetailsSchema = z.object({
  bankName: z.string().trim().min(2).max(100),
  accountType: z.string().trim().min(2).max(50),
  accountNumber: z.string().trim().min(4).max(60),
  holderName: z.string().trim().min(2).max(120),
  documentId: z.string().trim().min(4).max(40),
  instructions: z.string().trim().max(500).optional(),
});

export const updateAdminStoreConfigSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  logoUrl: httpUrlSchema.nullable().optional(),
  heroBannerUrl: httpUrlSchema.nullable().optional(),
  heroTitle: z.string().trim().max(200).nullable().optional(),
  heroSubtitle: z.string().trim().max(400).nullable().optional(),
  announcementText: z.string().trim().max(240).nullable().optional(),
  announcementBgColor: hexColorSchema.optional(),
  whatsappNumber: z.string().trim().max(30).nullable().optional(),
  contactEmail: z.string().trim().email('Correo inválido').max(255).nullable().optional(),
  instagramUrl: httpUrlSchema.nullable().optional(),
  footerText: z.string().trim().max(300).nullable().optional(),
  bankDetails: bankDetailsSchema.nullable().optional(),
  mercadopagoPublicKey: z.string().trim().max(255).nullable().optional(),
  mercadopagoAccessToken: z.string().trim().max(255).nullable().optional(),
  activePaymentMethods: z.array(z.enum(PaymentMethod)).min(1).optional(),
});

export const getPublicConfig = asyncHandler(async (req: StoreRequest, res: Response) => {
  const store = req.store;
  if (!store) {
    res.status(404).json({ success: false, error: { message: 'Tienda no encontrada' } });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      storeName: store.name,
      slug: store.slug,
      customDomain: store.customDomain,
      businessType: store.businessType ?? 'general',
      variantSchema: store.variantSchema ?? null,
      logoUrl: store.logoUrl,
      faviconUrl: store.faviconUrl,
      heroBannerUrl: store.heroBannerUrl,
      heroTitle: store.heroTitle,
      heroSubtitle: store.heroSubtitle,
      primaryColor: store.primaryColor,
      secondaryColor: store.secondaryColor,
      accentColor: store.accentColor,
      backgroundColor: store.backgroundColor,
      fontFamily: store.fontFamily,
      announcementText: store.announcementText,
      announcementBgColor: store.announcementBgColor,
      cardStyle: store.cardStyle,
      borderRadius: store.borderRadius,
      currency: store.currency,
      whatsappNumber: store.whatsappNumber,
      contactEmail: store.contactEmail,
      instagramUrl: store.instagramUrl,
      footerText: store.footerText,
      bankDetails: store.bankDetails,
      mercadopagoPublicKey: store.mercadopagoPublicKey,
      activePaymentMethods: store.activePaymentMethods,
      updatedAt: store.updatedAt,
    },
  });
});

export const getAdminStoreConfig = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  if (!storeId) {
    throw new AppError(400, 'ID de tienda requerido', 'STORE_ID_REQUIRED');
  }

  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) {
    throw new AppError(404, 'Tienda no encontrada', 'STORE_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: {
      id: store.id,
      name: store.name,
      slug: store.slug,
      customDomain: store.customDomain,
      businessType: store.businessType ?? 'general',
      variantSchema: store.variantSchema ?? null,
      currency: store.currency,
      logoUrl: store.logoUrl,
      heroBannerUrl: store.heroBannerUrl,
      heroTitle: store.heroTitle,
      heroSubtitle: store.heroSubtitle,
      announcementText: store.announcementText,
      announcementBgColor: store.announcementBgColor,
      whatsappNumber: store.whatsappNumber,
      contactEmail: store.contactEmail,
      instagramUrl: store.instagramUrl,
      footerText: store.footerText,
      bankDetails: store.bankDetails,
      mercadopagoPublicKey: store.mercadopagoPublicKey,
      mercadopagoConfigured: Boolean(store.mercadopagoAccessToken),
      activePaymentMethods: store.activePaymentMethods,
      updatedAt: store.updatedAt,
    },
  });
});

export const updateAdminStoreConfig = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  if (!storeId) {
    throw new AppError(400, 'ID de tienda requerido', 'STORE_ID_REQUIRED');
  }

  const existing = await prisma.store.findUnique({ where: { id: storeId } });
  if (!existing) {
    throw new AppError(404, 'Tienda no encontrada', 'STORE_NOT_FOUND');
  }

  const { bankDetails, mercadopagoAccessToken, ...rest } = req.body as z.infer<
    typeof updateAdminStoreConfigSchema
  >;

  const bankDetailsValue: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined =
    bankDetails === undefined
      ? undefined
      : bankDetails === null
        ? Prisma.JsonNull
        : (bankDetails as Prisma.InputJsonValue);

  const data: Prisma.StoreUpdateInput = {
    ...rest,
    ...(bankDetailsValue !== undefined ? { bankDetails: bankDetailsValue } : {}),
    ...(mercadopagoAccessToken !== undefined && mercadopagoAccessToken !== ''
      ? { mercadopagoAccessToken }
      : {}),
    ...(mercadopagoAccessToken === null ? { mercadopagoAccessToken: null } : {}),
  };

  const updated = await prisma.store.update({
    where: { id: storeId },
    data,
  });

  res.status(200).json({
    success: true,
    data: {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      logoUrl: updated.logoUrl,
      heroBannerUrl: updated.heroBannerUrl,
      heroTitle: updated.heroTitle,
      heroSubtitle: updated.heroSubtitle,
      announcementText: updated.announcementText,
      announcementBgColor: updated.announcementBgColor,
      whatsappNumber: updated.whatsappNumber,
      contactEmail: updated.contactEmail,
      instagramUrl: updated.instagramUrl,
      footerText: updated.footerText,
      bankDetails: updated.bankDetails,
      mercadopagoPublicKey: updated.mercadopagoPublicKey,
      mercadopagoConfigured: Boolean(updated.mercadopagoAccessToken),
      activePaymentMethods: updated.activePaymentMethods,
      updatedAt: updated.updatedAt,
    },
  });
});
