import { Role } from '@prisma/client';
import { Router } from 'express';
import {
  getAdminStoreConfig,
  getPublicConfig,
  updateAdminStoreConfig,
  updateAdminStoreConfigSchema,
} from '../controllers/config.controller';
import { requireRole, verifyToken } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';

const configRouter = Router();

configRouter.get('/public', getPublicConfig);
configRouter.get(
  '/admin',
  verifyToken,
  requireRole([Role.ADMIN, Role.SUPERADMIN]),
  getAdminStoreConfig
);
configRouter.patch(
  '/admin',
  verifyToken,
  requireRole([Role.ADMIN, Role.SUPERADMIN]),
  validateBody(updateAdminStoreConfigSchema),
  updateAdminStoreConfig
);

export { configRouter };
