import { Role } from '@prisma/client';
import { Router } from 'express';
import {
  createShippingZone,
  createShippingZoneSchema,
  deleteShippingZone,
  listAdminShippingZones,
  listPublicShippingZones,
  shippingZoneIdParamSchema,
  updateShippingZone,
  updateShippingZoneSchema,
} from '../controllers/shipping.controller';
import { requireRole, verifyToken } from '../middlewares/auth.middleware';
import { validateBody, validateParams } from '../middlewares/validate.middleware';

const shippingRouter = Router();
const adminGuard = [verifyToken, requireRole([Role.ADMIN, Role.SUPERADMIN])];

shippingRouter.get('/zones', listPublicShippingZones);
shippingRouter.get('/admin/zones', ...adminGuard, listAdminShippingZones);
shippingRouter.post(
  '/zones',
  ...adminGuard,
  validateBody(createShippingZoneSchema),
  createShippingZone
);
shippingRouter.put(
  '/zones/:id',
  ...adminGuard,
  validateParams(shippingZoneIdParamSchema),
  validateBody(updateShippingZoneSchema),
  updateShippingZone
);
shippingRouter.delete(
  '/zones/:id',
  ...adminGuard,
  validateParams(shippingZoneIdParamSchema),
  deleteShippingZone
);

export { shippingRouter };
