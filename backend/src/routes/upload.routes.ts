import { Role } from '@prisma/client';
import { Router } from 'express';
import { serveUploadedFile, uploadAdminImage, uploadProofImage } from '../controllers/upload.controller';
import { requireRole, verifyToken } from '../middlewares/auth.middleware';
import { createRateLimiter } from '../middlewares/rateLimit.middleware';
import { uploadSingleImage } from '../utils/storage';

const uploadRouter = Router();
const proofUploadLimiter = createRateLimiter(15, 15 * 60 * 1000);

uploadRouter.get('/files/:id', serveUploadedFile);
uploadRouter.post('/proof', proofUploadLimiter, uploadSingleImage, uploadProofImage);
uploadRouter.post(
  '/admin',
  verifyToken,
  requireRole([Role.ADMIN, Role.SUPERADMIN]),
  uploadSingleImage,
  uploadAdminImage
);

export { uploadRouter };
