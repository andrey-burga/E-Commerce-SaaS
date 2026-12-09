import { Prisma } from '@prisma/client';
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  productSlugParamSchema,
  updateProductSchema,
  updateProductStockSchema,
} from '../utils/catalogSchemas';

export const listPublicProducts = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.store?.id;
  const { category, search, page, limit, sort } = req.query as unknown as z.infer<
    typeof listProductsQuerySchema
  >;

  const where: Prisma.ProductWhereInput = {
    storeId,
    isActive: true,
    category: { isActive: true },
  };

  if (category) {
    const isUuid = z.string().uuid().safeParse(category).success;
    where.category = isUuid
      ? { id: category, storeId, isActive: true }
      : { slug: category.toLowerCase(), storeId, isActive: true };
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === 'price_asc'
      ? { price: 'asc' }
      : sort === 'price_desc'
        ? { price: 'desc' }
        : { createdAt: 'desc' };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: { category: { select: { id: true, name: true, slug: true } } },
    }),
    prisma.product.count({ where }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    },
  });
});

export const getPublicProductBySlug = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.store?.id;
  const { slug } = req.params as z.infer<typeof productSlugParamSchema>;

  const product = await prisma.product.findFirst({
    where: { slug: slug.toLowerCase(), storeId, isActive: true, category: { isActive: true } },
    include: { category: { select: { id: true, name: true, slug: true } } },
  });

  if (!product) {
    throw new AppError(404, 'Producto no encontrado', 'PRODUCT_NOT_FOUND');
  }

  res.status(200).json({ success: true, data: product });
});

export const listAdminProducts = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  const products = await prisma.product.findMany({
    where: { storeId },
    orderBy: { createdAt: 'desc' },
    include: { category: { select: { id: true, name: true, slug: true, isActive: true } } },
  });

  res.status(200).json({ success: true, data: products });
});

export const createProduct = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  if (!storeId) {
    throw new AppError(400, 'ID de tienda requerido', 'STORE_ID_REQUIRED');
  }

  const { variants, specs, ...payload } = req.body as z.infer<typeof createProductSchema>;

  const category = await prisma.category.findFirst({
    where: { id: payload.categoryId, storeId },
    select: { id: true },
  });
  if (!category) {
    throw new AppError(404, 'Categoría no encontrada en esta tienda', 'CATEGORY_NOT_FOUND');
  }

  const product = await prisma.product.create({
    data: {
      ...payload,
      storeId,
      price: new Prisma.Decimal(payload.price.toFixed(2)),
      compareAtPrice:
        payload.compareAtPrice !== undefined && payload.compareAtPrice !== null
          ? new Prisma.Decimal(payload.compareAtPrice.toFixed(2))
          : null,
      variants:
        variants === undefined || variants === null
          ? Prisma.JsonNull
          : (variants as unknown as Prisma.InputJsonValue),
      specs:
        specs === undefined || specs === null
          ? Prisma.JsonNull
          : (specs as unknown as Prisma.InputJsonValue),
    },
    include: { category: { select: { id: true, name: true, slug: true } } },
  });

  res.status(201).json({ success: true, data: product });
});

export const updateProduct = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { id } = req.params as z.infer<typeof productIdParamSchema>;
  const storeId = req.targetStoreId ?? req.store?.id;
  const { variants, specs, ...payload } = req.body as z.infer<typeof updateProductSchema>;

  const existing = await prisma.product.findFirst({ where: { id, storeId } });
  if (!existing) {
    throw new AppError(404, 'Producto no encontrado', 'PRODUCT_NOT_FOUND');
  }

  const data: Prisma.ProductUpdateInput = {
    ...(payload.name !== undefined ? { name: payload.name } : {}),
    ...(payload.slug !== undefined ? { slug: payload.slug } : {}),
    ...(payload.description !== undefined ? { description: payload.description } : {}),
    ...(payload.price !== undefined ? { price: new Prisma.Decimal(payload.price.toFixed(2)) } : {}),
    ...(payload.compareAtPrice !== undefined
      ? {
          compareAtPrice:
            payload.compareAtPrice === null
              ? null
              : new Prisma.Decimal(payload.compareAtPrice.toFixed(2)),
        }
      : {}),
    ...(payload.stock !== undefined ? { stock: payload.stock } : {}),
    ...(payload.images !== undefined ? { images: payload.images } : {}),
    ...(variants !== undefined
      ? {
          variants:
            variants === null
              ? Prisma.JsonNull
              : (variants as unknown as Prisma.InputJsonValue),
        }
      : {}),
    ...(specs !== undefined
      ? {
          specs:
            specs === null
              ? Prisma.JsonNull
              : (specs as unknown as Prisma.InputJsonValue),
        }
      : {}),
    ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    ...(payload.categoryId !== undefined
      ? { category: { connect: { id: payload.categoryId } } }
      : {}),
  };

  const product = await prisma.product.update({
    where: { id },
    data,
    include: { category: { select: { id: true, name: true, slug: true } } },
  });

  res.status(200).json({ success: true, data: product });
});

export const updateProductStock = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { id } = req.params as z.infer<typeof productIdParamSchema>;
  const storeId = req.targetStoreId ?? req.store?.id;
  const { stock } = req.body as z.infer<typeof updateProductStockSchema>;

  const existing = await prisma.product.findFirst({ where: { id, storeId } });
  if (!existing) {
    throw new AppError(404, 'Producto no encontrado', 'PRODUCT_NOT_FOUND');
  }

  const updated = await prisma.product.update({
    where: { id },
    data: { stock },
    include: { category: { select: { id: true, name: true, slug: true } } },
  });

  res.status(200).json({ success: true, data: updated });
});

export const deleteProduct = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { id } = req.params as z.infer<typeof productIdParamSchema>;
  const storeId = req.targetStoreId ?? req.store?.id;

  const existing = await prisma.product.findFirst({ where: { id, storeId } });
  if (!existing) {
    throw new AppError(404, 'Producto no encontrado', 'PRODUCT_NOT_FOUND');
  }

  const orderRefs = await prisma.orderItem.count({ where: { productId: id } });
  if (orderRefs > 0) {
    const deactivated = await prisma.product.update({
      where: { id },
      data: { isActive: false },
      select: { id: true, isActive: true },
    });
    res.status(200).json({
      success: true,
      data: { ...deactivated, deleted: false, deactivated: true },
    });
    return;
  }

  await prisma.product.delete({ where: { id } });
  res.status(200).json({ success: true, data: { id, deleted: true } });
});
