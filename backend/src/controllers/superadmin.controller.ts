import crypto from 'crypto';
import { PaymentMethod, Prisma, Role } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  BUSINESS_TYPES,
  BUSINESS_VARIANT_PRESETS,
  BusinessType,
  variantSchemaListValidator,
} from '../utils/businessPresets';
import {
  homeSectionsArrayValidator,
  resolveStoreHomeSections,
  THEME_PRESETS,
} from '../utils/homeSections';
import { hashPassword } from '../utils/password';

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

export const createStoreSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug inválido').max(100),
  customDomain: z.string().trim().toLowerCase().max(150).nullable().optional(),
  logoUrl: httpUrlSchema.nullable().optional(),
  faviconUrl: httpUrlSchema.nullable().optional(),
  heroBannerUrl: httpUrlSchema.nullable().optional(),
  heroTitle: z.string().trim().max(200).optional(),
  heroSubtitle: z.string().trim().max(400).optional(),
  primaryColor: hexColorSchema.default('#0F172A'),
  secondaryColor: hexColorSchema.default('#334155'),
  accentColor: hexColorSchema.default('#2563EB'),
  backgroundColor: hexColorSchema.default('#FFFFFF'),
  fontFamily: z.string().trim().max(50).default('Plus Jakarta Sans'),
  announcementText: z.string().trim().max(240).nullable().optional(),
  announcementBgColor: hexColorSchema.default('#0F172A'),
  cardStyle: z.enum(['minimal', 'elevated', 'editorial']).default('elevated'),
  borderRadius: z.enum(['sharp', 'rounded', 'pill']).default('rounded'),
  themePreset: z.enum(THEME_PRESETS).default('minimal-luxe'),
  freeShippingThreshold: z.coerce.number().min(0).nullable().optional(),
  homeSections: homeSectionsArrayValidator.nullable().optional(),
  currency: z.string().trim().max(10).default('COP'),
  whatsappNumber: z.string().trim().max(30).nullable().optional(),
  contactEmail: z.string().trim().email().max(255).nullable().optional(),
  instagramUrl: httpUrlSchema.nullable().optional(),
  footerText: z.string().trim().max(300).nullable().optional(),
  bankDetails: bankDetailsSchema.nullable().optional(),
  mercadopagoPublicKey: z.string().trim().max(255).nullable().optional(),
  mercadopagoAccessToken: z.string().trim().max(255).nullable().optional(),
  activePaymentMethods: z.array(z.enum(PaymentMethod)).min(1).default([PaymentMethod.TRANSFER]),
  businessType: z.enum(BUSINESS_TYPES).default('general'),
  variantSchema: variantSchemaListValidator.nullable().optional(),
  adminEmail: z.string().trim().toLowerCase().email().optional(),
  adminPassword: z.string().min(8).optional(),
  adminFullName: z.string().trim().min(2).optional(),
});

export const updateStoreSchema = createStoreSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const cloneStoreSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug inválido').max(100).optional(),
});

export const createAdminSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido').max(255),
  password: z.string().min(8, 'Mínimo 8 caracteres').max(128),
  fullName: z.string().trim().min(2, 'Nombre requerido').max(120),
  phone: z.string().trim().min(5).max(30).optional(),
});

export const updateAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  password: z.string().min(8).max(128).optional(),
  phone: z.string().trim().min(5).max(30).nullable().optional(),
});

export const getSuperadminStats = asyncHandler(async (_req: StoreRequest, res: Response) => {
  const [stores, orders, usersCount, adminsCount] = await Promise.all([
    prisma.store.findMany(),
    prisma.order.findMany({
      select: { total: true, storeId: true, paymentStatus: true, orderStatus: true, createdAt: true },
    }),
    prisma.user.count(),
    prisma.user.count({ where: { role: Role.ADMIN } }),
  ]);

  const totalStores = stores.length;
  const activeStores = stores.filter((s) => s.isActive).length;
  const suspendedStores = totalStores - activeStores;
  const totalOrders = orders.length;

  const approvedOrders = orders.filter((o) => o.paymentStatus === 'APPROVED');
  const totalRevenue = approvedOrders.reduce((acc, o) => acc + Number(o.total), 0);
  const averageOrderValue = approvedOrders.length > 0 ? Math.round(totalRevenue / approvedOrders.length) : 0;
  const conversionRate = totalOrders > 0 ? Number(((approvedOrders.length / totalOrders) * 100).toFixed(1)) : 0;

  const revenueByStore: Record<string, number> = {};
  for (const o of approvedOrders) {
    revenueByStore[o.storeId] = (revenueByStore[o.storeId] ?? 0) + Number(o.total);
  }

  // Build 14-day series
  const today = new Date();
  const dayKeys: string[] = [];
  const dailyMap = new Map<
    string,
    {
      date: string;
      label: string;
      revenue: number;
      orders: number;
      byStore: Record<string, { revenue: number; orders: number }>;
    }
  >();

  for (let i = 13; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
    dayKeys.push(key);
    dailyMap.set(key, { date: key, label, revenue: 0, orders: 0, byStore: {} });
  }

  for (const o of orders) {
    const dt = new Date(o.createdAt);
    const key = dt.toISOString().slice(0, 10);
    const bucket = dailyMap.get(key);
    if (!bucket) continue;

    const rev = o.paymentStatus === 'APPROVED' ? Number(o.total) : 0;
    bucket.orders += 1;
    bucket.revenue += rev;

    if (!bucket.byStore[o.storeId]) {
      bucket.byStore[o.storeId] = { revenue: 0, orders: 0 };
    }
    bucket.byStore[o.storeId].orders += 1;
    bucket.byStore[o.storeId].revenue += rev;
  }

  const dailySeries = dayKeys.map((k) => dailyMap.get(k)!);

  const storeComparison = stores.map((store) => {
    const storeOrders = orders.filter((o) => o.storeId === store.id);
    const storeApproved = storeOrders.filter((o) => o.paymentStatus === 'APPROVED');
    const rev = storeApproved.reduce((acc, o) => acc + Number(o.total), 0);
    const avgTicket = storeApproved.length > 0 ? Math.round(rev / storeApproved.length) : 0;
    return {
      storeId: store.id,
      storeName: store.name,
      slug: store.slug,
      revenue: rev,
      orders: storeOrders.length,
      avgTicket,
      primaryColor: store.primaryColor,
      accentColor: store.accentColor,
    };
  });

  res.status(200).json({
    success: true,
    data: {
      totalStores,
      activeStores,
      suspendedStores,
      totalOrders,
      totalRevenue,
      totalUsers: usersCount,
      totalAdmins: adminsCount,
      averageOrderValue,
      conversionRate,
      revenueByStore,
      dailySeries,
      storeComparison,
    },
  });
});

export const listSuperadminStores = asyncHandler(async (_req: StoreRequest, res: Response) => {
  const stores = await prisma.store.findMany({
    orderBy: { createdAt: 'desc' },
  });

  const storesWithStats = await Promise.all(
    stores.map(async (store) => {
      const [productCount, orderCount, adminCount, storeOrders] = await Promise.all([
        prisma.product.count({ where: { storeId: store.id } }),
        prisma.order.count({ where: { storeId: store.id } }),
        prisma.user.count({ where: { storeId: store.id, role: Role.ADMIN } }),
        prisma.order.findMany({ where: { storeId: store.id, paymentStatus: 'APPROVED' }, select: { total: true } }),
      ]);

      const storeRevenue = storeOrders.reduce((acc, o) => acc + Number(o.total), 0);

      return {
        ...store,
        mercadopagoConfigured: Boolean(store.mercadopagoAccessToken),
        stats: {
          products: productCount,
          orders: orderCount,
          admins: adminCount,
          revenue: storeRevenue,
        },
      };
    })
  );

  res.status(200).json({ success: true, data: storesWithStats });
});

export const createStore = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { adminEmail, adminPassword, adminFullName, ...storePayload } = req.body as z.infer<
    typeof createStoreSchema
  >;

  const existingSlug = await prisma.store.findUnique({
    where: { slug: storePayload.slug },
  });
  if (existingSlug) {
    throw new AppError(409, 'El slug de la tienda ya está en uso', 'SLUG_IN_USE');
  }

  const bankDetailsValue: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput =
    storePayload.bankDetails === undefined || storePayload.bankDetails === null
      ? Prisma.JsonNull
      : (storePayload.bankDetails as Prisma.InputJsonValue);

  const createdStore = await prisma.$transaction(async (tx) => {
    const store = await tx.store.create({
      data: {
        name: storePayload.name,
        slug: storePayload.slug,
        customDomain: storePayload.customDomain ?? null,
        isActive: true,
        logoUrl: storePayload.logoUrl ?? null,
        faviconUrl: storePayload.faviconUrl ?? null,
        heroBannerUrl: storePayload.heroBannerUrl ?? null,
        heroTitle: storePayload.heroTitle ?? 'Bienvenido a nuestra tienda',
        heroSubtitle: storePayload.heroSubtitle ?? 'Explora nuestros productos y compra seguro.',
        primaryColor: storePayload.primaryColor ?? '#0F172A',
        secondaryColor: storePayload.secondaryColor ?? '#334155',
        accentColor: storePayload.accentColor ?? '#2563EB',
        backgroundColor: storePayload.backgroundColor ?? '#FFFFFF',
        fontFamily: storePayload.fontFamily ?? 'Plus Jakarta Sans',
        announcementText: storePayload.announcementText ?? null,
        announcementBgColor: storePayload.announcementBgColor ?? '#0F172A',
        cardStyle: storePayload.cardStyle ?? 'elevated',
        borderRadius: storePayload.borderRadius ?? 'rounded',
        themePreset: storePayload.themePreset ?? 'minimal-luxe',
        freeShippingThreshold:
          storePayload.freeShippingThreshold !== undefined &&
          storePayload.freeShippingThreshold !== null &&
          storePayload.freeShippingThreshold > 0
            ? new Prisma.Decimal(storePayload.freeShippingThreshold.toFixed(2))
            : null,
        homeSections:
          storePayload.homeSections === undefined || storePayload.homeSections === null
            ? Prisma.JsonNull
            : (storePayload.homeSections as unknown as Prisma.InputJsonValue),
        currency: storePayload.currency ?? 'COP',
        whatsappNumber: storePayload.whatsappNumber ?? null,
        contactEmail: storePayload.contactEmail ?? null,
        instagramUrl: storePayload.instagramUrl ?? null,
        footerText: storePayload.footerText ?? null,
        bankDetails: bankDetailsValue,
        mercadopagoPublicKey: storePayload.mercadopagoPublicKey ?? null,
        mercadopagoAccessToken: storePayload.mercadopagoAccessToken ?? null,
        activePaymentMethods: storePayload.activePaymentMethods ?? [PaymentMethod.TRANSFER],
        businessType: storePayload.businessType ?? 'general',
        variantSchema:
          storePayload.variantSchema === undefined
            ? (BUSINESS_VARIANT_PRESETS[storePayload.businessType as BusinessType] as unknown as Prisma.InputJsonValue)
            : storePayload.variantSchema === null
              ? Prisma.JsonNull
              : (storePayload.variantSchema as unknown as Prisma.InputJsonValue),
      },
    });

    if (adminEmail && adminPassword) {
      const existingUser = await tx.user.findUnique({ where: { email: adminEmail } });
      if (existingUser) {
        throw new AppError(409, 'El correo del administrador ya está registrado', 'EMAIL_IN_USE');
      }
      const passwordHash = await hashPassword(adminPassword);
      await tx.user.create({
        data: {
          storeId: store.id,
          email: adminEmail,
          passwordHash,
          fullName: adminFullName ?? `Admin ${store.name}`,
          role: Role.ADMIN,
        },
      });
    }

    return store;
  });

  res.status(201).json({ success: true, data: createdStore });
});

export const cloneStore = asyncHandler(async (req: StoreRequest, res: Response) => {
  const sourceId = req.params.id;
  const body = (req.body ?? {}) as z.infer<typeof cloneStoreSchema>;

  const source = await prisma.store.findUnique({ where: { id: sourceId } });
  if (!source) {
    throw new AppError(404, 'Tienda origen no encontrada', 'STORE_NOT_FOUND');
  }

  const suffix = crypto.randomBytes(2).toString('hex');
  const candidateSlug = body.slug || `${source.slug}-copia-${suffix}`;
  const candidateName = body.name || `${source.name} (Copia)`;

  const existingSlug = await prisma.store.findUnique({ where: { slug: candidateSlug } });
  if (existingSlug) {
    throw new AppError(409, 'El slug de la tienda clonada ya está en uso', 'SLUG_IN_USE');
  }

  const [sourceCategories, sourceZones] = await Promise.all([
    prisma.category.findMany({ where: { storeId: source.id } }),
    prisma.shippingZone.findMany({ where: { storeId: source.id } }),
  ]);

  const bankDetailsValue: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput =
    source.bankDetails === null || source.bankDetails === undefined
      ? Prisma.JsonNull
      : (source.bankDetails as Prisma.InputJsonValue);

  const cloned = await prisma.$transaction(async (tx) => {
    const newStore = await tx.store.create({
      data: {
        name: candidateName,
        slug: candidateSlug,
        customDomain: null,
        isActive: true,
        logoUrl: source.logoUrl,
        faviconUrl: source.faviconUrl,
        heroBannerUrl: source.heroBannerUrl,
        heroTitle: source.heroTitle,
        heroSubtitle: source.heroSubtitle,
        primaryColor: source.primaryColor,
        secondaryColor: source.secondaryColor,
        accentColor: source.accentColor,
        backgroundColor: source.backgroundColor,
        fontFamily: source.fontFamily,
        announcementText: source.announcementText,
        announcementBgColor: source.announcementBgColor,
        cardStyle: source.cardStyle,
        borderRadius: source.borderRadius,
        themePreset: source.themePreset,
        freeShippingThreshold: source.freeShippingThreshold,
        homeSections:
          source.homeSections === null || source.homeSections === undefined
            ? Prisma.JsonNull
            : (source.homeSections as Prisma.InputJsonValue),
        currency: source.currency,
        whatsappNumber: source.whatsappNumber,
        contactEmail: source.contactEmail,
        instagramUrl: source.instagramUrl,
        footerText: source.footerText,
        bankDetails: bankDetailsValue,
        mercadopagoPublicKey: source.mercadopagoPublicKey,
        mercadopagoAccessToken: null,
        activePaymentMethods: source.activePaymentMethods,
        businessType: source.businessType,
        variantSchema:
          source.variantSchema === null || source.variantSchema === undefined
            ? Prisma.JsonNull
            : (source.variantSchema as Prisma.InputJsonValue),
      },
    });

    for (const cat of sourceCategories) {
      await tx.category.create({
        data: {
          storeId: newStore.id,
          name: cat.name,
          slug: cat.slug,
          isActive: cat.isActive,
        },
      });
    }

    for (const zone of sourceZones) {
      await tx.shippingZone.create({
        data: {
          storeId: newStore.id,
          department: zone.department,
          city: zone.city,
          cost: zone.cost,
          estimatedDays: zone.estimatedDays,
          isActive: zone.isActive,
        },
      });
    }

    return newStore;
  });

  res.status(201).json({ success: true, data: cloned });
});

export const getStoreDetail = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.params.id;

  const store = await prisma.store.findUnique({
    where: { id: storeId },
  });

  if (!store) {
    throw new AppError(404, 'Tienda no encontrada', 'STORE_NOT_FOUND');
  }

  const admins = await prisma.user.findMany({
    where: { storeId: store.id, role: Role.ADMIN },
    select: { id: true, email: true, fullName: true, phone: true, createdAt: true },
  });

  res.status(200).json({
    success: true,
    data: {
      ...store,
      freeShippingThreshold:
        store.freeShippingThreshold !== null && store.freeShippingThreshold !== undefined
          ? Number(store.freeShippingThreshold)
          : null,
      homeSections: resolveStoreHomeSections(store),
      mercadopagoConfigured: Boolean(store.mercadopagoAccessToken),
      admins,
    },
  });
});

export const updateStore = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.params.id;
  const {
    adminEmail: _ae,
    adminPassword: _ap,
    adminFullName: _af,
    bankDetails,
    variantSchema,
    homeSections,
    freeShippingThreshold,
    ...payload
  } = req.body as z.infer<typeof updateStoreSchema>;

  const existing = await prisma.store.findUnique({ where: { id: storeId } });
  if (!existing) {
    throw new AppError(404, 'Tienda no encontrada', 'STORE_NOT_FOUND');
  }

  if (payload.slug && payload.slug !== existing.slug) {
    const slugCheck = await prisma.store.findUnique({ where: { slug: payload.slug } });
    if (slugCheck) {
      throw new AppError(409, 'El slug de la tienda ya está en uso', 'SLUG_IN_USE');
    }
  }

  const bankDetailsValue: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined =
    bankDetails === undefined
      ? undefined
      : bankDetails === null
        ? Prisma.JsonNull
        : (bankDetails as Prisma.InputJsonValue);

  const variantSchemaValue: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined =
    variantSchema === undefined
      ? undefined
      : variantSchema === null
        ? Prisma.JsonNull
        : (variantSchema as unknown as Prisma.InputJsonValue);

  const homeSectionsValue: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined =
    homeSections === undefined
      ? undefined
      : homeSections === null
        ? Prisma.JsonNull
        : (homeSections as unknown as Prisma.InputJsonValue);

  const freeShippingValue =
    freeShippingThreshold === undefined
      ? undefined
      : freeShippingThreshold === null || freeShippingThreshold <= 0
        ? null
        : new Prisma.Decimal(freeShippingThreshold.toFixed(2));

  const updated = await prisma.store.update({
    where: { id: storeId },
    data: {
      ...payload,
      ...(bankDetailsValue !== undefined ? { bankDetails: bankDetailsValue } : {}),
      ...(variantSchemaValue !== undefined ? { variantSchema: variantSchemaValue } : {}),
      ...(homeSectionsValue !== undefined ? { homeSections: homeSectionsValue } : {}),
      ...(freeShippingValue !== undefined ? { freeShippingThreshold: freeShippingValue } : {}),
    },
  });

  res.status(200).json({
    success: true,
    data: {
      ...updated,
      freeShippingThreshold:
        updated.freeShippingThreshold !== null && updated.freeShippingThreshold !== undefined
          ? Number(updated.freeShippingThreshold)
          : null,
      homeSections: resolveStoreHomeSections(updated),
    },
  });
});

export const deleteStore = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.params.id;

  const storeCount = await prisma.store.count();
  if (storeCount <= 1) {
    throw new AppError(400, 'No puedes eliminar la única tienda existente en el sistema', 'CANNOT_DELETE_LAST_STORE');
  }

  const existing = await prisma.store.findUnique({ where: { id: storeId } });
  if (!existing) {
    throw new AppError(404, 'Tienda no encontrada', 'STORE_NOT_FOUND');
  }

  await prisma.$transaction(async (tx) => {
    await tx.orderAuditLog.deleteMany({ where: { order: { storeId } } });
    await tx.orderItem.deleteMany({ where: { order: { storeId } } });
    await tx.order.deleteMany({ where: { storeId } });
    await tx.coupon.deleteMany({ where: { storeId } });
    await tx.product.deleteMany({ where: { storeId } });
    await tx.category.deleteMany({ where: { storeId } });
    await tx.shippingZone.deleteMany({ where: { storeId } });
    await tx.user.deleteMany({ where: { storeId } });
    await tx.store.delete({ where: { id: storeId } });
  });

  res.status(200).json({ success: true, data: { id: storeId, deleted: true } });
});

export const listStoreAdmins = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.params.id;

  const admins = await prisma.user.findMany({
    where: { storeId, role: Role.ADMIN },
    select: { id: true, email: true, fullName: true, phone: true, createdAt: true },
  });

  res.status(200).json({ success: true, data: admins });
});

export const createStoreAdmin = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.params.id;
  const { email, password, fullName, phone } = req.body as z.infer<typeof createAdminSchema>;

  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) {
    throw new AppError(404, 'Tienda no encontrada', 'STORE_NOT_FOUND');
  }

  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail) {
    throw new AppError(409, 'El correo electrónico ya está registrado', 'EMAIL_IN_USE');
  }

  const passwordHash = await hashPassword(password);
  const admin = await prisma.user.create({
    data: {
      storeId,
      email,
      passwordHash,
      fullName,
      phone: phone ?? null,
      role: Role.ADMIN,
    },
    select: { id: true, email: true, fullName: true, phone: true, role: true, createdAt: true },
  });

  res.status(201).json({ success: true, data: admin });
});

export const updateStoreAdmin = asyncHandler(async (req: StoreRequest, res: Response) => {
  const userId = req.params.userId;
  const { fullName, password, phone } = req.body as z.infer<typeof updateAdminSchema>;

  const admin = await prisma.user.findUnique({ where: { id: userId } });
  if (!admin || admin.role !== Role.ADMIN) {
    throw new AppError(404, 'Administrador no encontrado', 'ADMIN_NOT_FOUND');
  }

  const data: any = {};
  if (fullName !== undefined) data.fullName = fullName;
  if (phone !== undefined) data.phone = phone;
  if (password) {
    data.passwordHash = await hashPassword(password);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true, email: true, fullName: true, phone: true, role: true, updatedAt: true },
  });

  res.status(200).json({ success: true, data: updated });
});
