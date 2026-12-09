import { z } from 'zod';
import { productSpecsValidator, variantSchemaListValidator } from './businessPresets';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const httpUrlSchema = z
  .string()
  .trim()
  .url('URL de imagen inválida')
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'URL debe usar http/https');

export const productIdParamSchema = z.object({
  id: z.string().uuid('ID de producto inválido'),
});

export const productSlugParamSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export const listProductsQuerySchema = z.object({
  category: z.string().trim().max(120).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
});

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().toLowerCase().regex(slugRegex, 'Slug inválido').max(160),
  description: z.string().trim().min(1).max(5000),
  price: z.coerce.number().positive('El precio debe ser mayor a 0'),
  compareAtPrice: z.coerce.number().positive().nullable().optional(),
  stock: z.coerce.number().int().min(0).default(0),
  images: z.array(httpUrlSchema).max(10).default([]),
  variants: variantSchemaListValidator.nullable().optional(),
  specs: productSpecsValidator.nullable().optional(),
  categoryId: z.string().uuid('Categoría inválida'),
  isActive: z.boolean().default(true),
});

export const updateProductSchema = createProductSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'Debe enviar al menos un campo para actualizar'
);

export const updateProductStockSchema = z.object({
  stock: z.coerce.number().int().min(0, 'El stock no puede ser negativo').max(100000),
});
