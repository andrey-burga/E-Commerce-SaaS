import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { StoreRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const categoryIdParamSchema = z.object({
  id: z.string().uuid('ID de categoría inválido'),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().toLowerCase().regex(slugRegex, 'Slug inválido').max(120),
  isActive: z.boolean().default(true),
});

export const updateCategorySchema = createCategorySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'Debe enviar al menos un campo para actualizar'
);

export const listPublicCategories = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.store?.id;
  const categories = await prisma.category.findMany({
    where: { storeId, isActive: true },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });

  res.status(200).json({ success: true, data: categories });
});

export const listAdminCategories = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  const categories = await prisma.category.findMany({
    where: { storeId },
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { products: true } } },
  });

  res.status(200).json({ success: true, data: categories });
});

export const createCategory = asyncHandler(async (req: StoreRequest, res: Response) => {
  const storeId = req.targetStoreId ?? req.store?.id;
  if (!storeId) {
    throw new AppError(400, 'ID de tienda requerido', 'STORE_ID_REQUIRED');
  }

  const payload = req.body as z.infer<typeof createCategorySchema>;
  const category = await prisma.category.create({ data: { ...payload, storeId } });

  res.status(201).json({ success: true, data: category });
});

export const updateCategory = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { id } = req.params as z.infer<typeof categoryIdParamSchema>;
  const storeId = req.targetStoreId ?? req.store?.id;
  const payload = req.body as z.infer<typeof updateCategorySchema>;

  const existing = await prisma.category.findFirst({ where: { id, storeId } });
  if (!existing) {
    throw new AppError(404, 'Categoría no encontrada', 'CATEGORY_NOT_FOUND');
  }

  const category = await prisma.category.update({
    where: { id },
    data: payload,
  });

  res.status(200).json({ success: true, data: category });
});

export const deleteCategory = asyncHandler(async (req: StoreRequest, res: Response) => {
  const { id } = req.params as z.infer<typeof categoryIdParamSchema>;
  const storeId = req.targetStoreId ?? req.store?.id;

  const existing = await prisma.category.findFirst({ where: { id, storeId } });
  if (!existing) {
    throw new AppError(404, 'Categoría no encontrada', 'CATEGORY_NOT_FOUND');
  }

  const productCount = await prisma.product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    throw new AppError(
      409,
      'No se puede eliminar una categoría con productos asociados',
      'CATEGORY_HAS_PRODUCTS'
    );
  }

  await prisma.category.delete({ where: { id } });

  res.status(200).json({ success: true, data: { id, deleted: true } });
});
