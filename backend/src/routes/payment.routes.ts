import { Router } from 'express';
import {
  createMercadoPagoPreference,
  createPreferenceSchema,
  handleMercadoPagoWebhook,
} from '../controllers/payment.controller';
import { optionalVerifyToken } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';

const paymentRouter = Router();

paymentRouter.post(
  '/mercadopago/preference',
  optionalVerifyToken,
  validateBody(createPreferenceSchema),
  createMercadoPagoPreference
);

paymentRouter.post('/mercadopago/webhook', handleMercadoPagoWebhook);

export { paymentRouter };
