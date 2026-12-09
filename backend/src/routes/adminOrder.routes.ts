import { Role } from '@prisma/client';
import { Router } from 'express';
import {
  reviewTransferPayment,
  reviewTransferPaymentSchema,
  updateAdminOrderStatus,
  updateOrderStatusSchema,
} from '../controllers/adminOrderMutation.controller';
import {
  adminOrderIdParamSchema,
  getAdminOrderDetail,
  getAdminStoreStats,
  listAdminOrders,
  listAdminOrdersQuerySchema,
} from '../controllers/adminOrderQuery.controller';
import { requireRole, verifyToken } from '../middlewares/auth.middleware';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.middleware';

const adminOrderRouter = Router();
adminOrderRouter.use(verifyToken, requireRole([Role.ADMIN, Role.SUPERADMIN]));

adminOrderRouter.get('/stats', getAdminStoreStats);
adminOrderRouter.get('/', validateQuery(listAdminOrdersQuerySchema), listAdminOrders);
adminOrderRouter.get('/:id', validateParams(adminOrderIdParamSchema), getAdminOrderDetail);
adminOrderRouter.patch(
  '/:id/payment',
  validateParams(adminOrderIdParamSchema),
  validateBody(reviewTransferPaymentSchema),
  reviewTransferPayment
);
adminOrderRouter.patch(
  '/:id/status',
  validateParams(adminOrderIdParamSchema),
  validateBody(updateOrderStatusSchema),
  updateAdminOrderStatus
);

export { adminOrderRouter };
