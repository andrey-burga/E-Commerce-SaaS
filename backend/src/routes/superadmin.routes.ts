import { Router } from 'express';
import {
  cloneStore,
  cloneStoreSchema,
  createAdminSchema,
  createStore,
  createStoreAdmin,
  createStoreSchema,
  deleteStore,
  getStoreDetail,
  getSuperadminStats,
  listStoreAdmins,
  listSuperadminStores,
  updateAdminSchema,
  updateStore,
  updateStoreAdmin,
  updateStoreSchema,
} from '../controllers/superadmin.controller';
import { requireSuperAdmin, verifyToken } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';

const superadminRouter = Router();

superadminRouter.use(verifyToken, requireSuperAdmin);

superadminRouter.get('/stats', getSuperadminStats);
superadminRouter.get('/stores', listSuperadminStores);
superadminRouter.post('/stores', validateBody(createStoreSchema), createStore);
superadminRouter.post('/stores/:id/clone', validateBody(cloneStoreSchema), cloneStore);
superadminRouter.get('/stores/:id', getStoreDetail);
superadminRouter.patch('/stores/:id', validateBody(updateStoreSchema), updateStore);
superadminRouter.delete('/stores/:id', deleteStore);

superadminRouter.get('/stores/:id/admins', listStoreAdmins);
superadminRouter.post('/stores/:id/admins', validateBody(createAdminSchema), createStoreAdmin);
superadminRouter.patch('/admins/:userId', validateBody(updateAdminSchema), updateStoreAdmin);

export { superadminRouter };
