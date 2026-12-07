import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { uploadImageToCloudinary } from '../utils/storage';

const adminFolderSchema = z.enum(['products', 'branding']).default('products');

export const uploadProofImage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    throw new AppError(400, 'Archivo de imagen requerido (campo "file")', 'FILE_REQUIRED');
  }

  const uploaded = await uploadImageToCloudinary(req.file.buffer, 'ecommerce/payment-proofs');

  res.status(201).json({
    success: true,
    data: uploaded,
  });
});

export const uploadAdminImage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    throw new AppError(400, 'Archivo de imagen requerido (campo "file")', 'FILE_REQUIRED');
  }

  const folderInput = req.query.folder ?? req.body?.folder;
  const folder = adminFolderSchema.parse(folderInput);

  const uploaded = await uploadImageToCloudinary(req.file.buffer, `ecommerce/${folder}`);

  res.status(201).json({
    success: true,
    data: uploaded,
  });
});
