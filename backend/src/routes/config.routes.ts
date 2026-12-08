import { Router } from 'express';
import { getPublicConfig } from '../controllers/config.controller';

const configRouter = Router();

configRouter.get('/public', getPublicConfig);

export { configRouter };
