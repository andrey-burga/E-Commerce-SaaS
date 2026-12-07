import { Role } from '@prisma/client';
import { Router } from 'express';
import {
  getPublicConfig,
  updateStoreConfigSchema,
  updateSuperadminConfig,
} from '../controllers/config.controller';
import { requireRole, verifyToken } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';

const configRouter = Router();

configRouter.get('/public', getPublicConfig);
configRouter.put(
  '/superadmin',
  verifyToken,
  requireRole([Role.SUPERADMIN]),
  validateBody(updateStoreConfigSchema),
  updateSuperadminConfig
);

export { configRouter };
