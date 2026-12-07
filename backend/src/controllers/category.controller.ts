import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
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

export const listPublicCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true },
  });

  res.status(200).json({ success: true, data: categories });
});

export const listAdminCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await prisma.category.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { products: true } } },
  });

  res.status(200).json({ success: true, data: categories });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const payload = req.body as z.infer<typeof createCategorySchema>;
  const category = await prisma.category.create({ data: payload });

  res.status(201).json({ success: true, data: category });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as z.infer<typeof categoryIdParamSchema>;
  const payload = req.body as z.infer<typeof updateCategorySchema>;

  const category = await prisma.category.update({
    where: { id },
    data: payload,
  });

  res.status(200).json({ success: true, data: category });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as z.infer<typeof categoryIdParamSchema>;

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
