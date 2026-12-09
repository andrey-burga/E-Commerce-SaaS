import { Role } from '@prisma/client';
import { Router } from 'express';
import {
  couponIdParamSchema,
  createAdminCoupon,
  createCouponSchema,
  deleteAdminCoupon,
  listAdminCoupons,
  updateAdminCoupon,
  updateCouponSchema,
} from '../controllers/coupon.controller';
import { requireRole, verifyToken } from '../middlewares/auth.middleware';
import { validateBody, validateParams } from '../middlewares/validate.middleware';

const couponRouter = Router();
couponRouter.use(verifyToken, requireRole([Role.ADMIN, Role.SUPERADMIN]));

couponRouter.get('/', listAdminCoupons);
couponRouter.post('/', validateBody(createCouponSchema), createAdminCoupon);
couponRouter.patch(
  '/:id',
  validateParams(couponIdParamSchema),
  validateBody(updateCouponSchema),
  updateAdminCoupon
);
couponRouter.delete('/:id', validateParams(couponIdParamSchema), deleteAdminCoupon);

export { couponRouter };
