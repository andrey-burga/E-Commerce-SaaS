import { Router } from 'express';
import { validateCouponSchema, validatePublicCoupon } from '../controllers/coupon.controller';
import { createOrder, createOrderSchema } from '../controllers/order.controller';
import {
  getOrderById,
  orderIdParamSchema,
  uploadOrderProof,
  uploadProofSchema,
} from '../controllers/orderProof.controller';
import { optionalVerifyToken } from '../middlewares/auth.middleware';
import { createRateLimiter } from '../middlewares/rateLimit.middleware';
import { validateBody, validateParams } from '../middlewares/validate.middleware';

const orderRouter = Router();
const orderLimiter = createRateLimiter(20, 15 * 60 * 1000);

orderRouter.post(
  '/validate-coupon',
  orderLimiter,
  validateBody(validateCouponSchema),
  validatePublicCoupon
);

orderRouter.post(
  '/',
  orderLimiter,
  optionalVerifyToken,
  validateBody(createOrderSchema),
  createOrder
);

orderRouter.get(
  '/:id',
  optionalVerifyToken,
  validateParams(orderIdParamSchema),
  getOrderById
);

orderRouter.post(
  '/:id/proof',
  orderLimiter,
  optionalVerifyToken,
  validateParams(orderIdParamSchema),
  validateBody(uploadProofSchema),
  uploadOrderProof
);

export { orderRouter };
