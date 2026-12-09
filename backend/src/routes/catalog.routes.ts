import { Role } from '@prisma/client';
import { Router } from 'express';
import {
  categoryIdParamSchema,
  createCategory,
  createCategorySchema,
  deleteCategory,
  listAdminCategories,
  listPublicCategories,
  updateCategory,
  updateCategorySchema,
} from '../controllers/category.controller';
import {
  createProduct,
  deleteProduct,
  getPublicProductBySlug,
  listAdminProducts,
  listPublicProducts,
  updateProduct,
  updateProductStock,
} from '../controllers/product.controller';
import { requireRole, verifyToken } from '../middlewares/auth.middleware';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.middleware';
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  productSlugParamSchema,
  updateProductSchema,
  updateProductStockSchema,
} from '../utils/catalogSchemas';

const catalogRouter = Router();
const adminGuard = [verifyToken, requireRole([Role.ADMIN, Role.SUPERADMIN])];

catalogRouter.get('/categories', listPublicCategories);
catalogRouter.get('/admin/categories', ...adminGuard, listAdminCategories);
catalogRouter.post('/categories', ...adminGuard, validateBody(createCategorySchema), createCategory);
catalogRouter.put(
  '/categories/:id',
  ...adminGuard,
  validateParams(categoryIdParamSchema),
  validateBody(updateCategorySchema),
  updateCategory
);
catalogRouter.delete(
  '/categories/:id',
  ...adminGuard,
  validateParams(categoryIdParamSchema),
  deleteCategory
);

catalogRouter.get('/products', validateQuery(listProductsQuerySchema), listPublicProducts);
catalogRouter.get('/admin/products', ...adminGuard, listAdminProducts);
catalogRouter.get('/products/:slug', validateParams(productSlugParamSchema), getPublicProductBySlug);
catalogRouter.post('/products', ...adminGuard, validateBody(createProductSchema), createProduct);
catalogRouter.put(
  '/products/:id',
  ...adminGuard,
  validateParams(productIdParamSchema),
  validateBody(updateProductSchema),
  updateProduct
);
catalogRouter.patch(
  '/products/:id/stock',
  ...adminGuard,
  validateParams(productIdParamSchema),
  validateBody(updateProductStockSchema),
  updateProductStock
);
catalogRouter.delete(
  '/products/:id',
  ...adminGuard,
  validateParams(productIdParamSchema),
  deleteProduct
);

export { catalogRouter };
