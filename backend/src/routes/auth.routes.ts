import { Router } from 'express';
import {
  loginSchema,
  loginUser,
  registerCustomer,
  registerSchema,
  setupSuperadmin,
  setupSuperadminSchema,
} from '../controllers/auth.controller';
import { validateBody } from '../middlewares/validate.middleware';

const authRouter = Router();

authRouter.post('/register', validateBody(registerSchema), registerCustomer);
authRouter.post('/login', validateBody(loginSchema), loginUser);
authRouter.post('/setup-superadmin', validateBody(setupSuperadminSchema), setupSuperadmin);

export { authRouter };
