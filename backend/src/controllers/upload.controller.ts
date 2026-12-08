import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { getInMemoryUploadedFile, uploadImageToCloudinary } from '../utils/storage';

const adminFolderSchema = z.enum(['products', 'branding']).default('products');

function resolveRequestOrigin(req: AuthenticatedRequest): string | undefined {
  const forwardedHost = req.headers['x-forwarded-host'];
  const rawHost = typeof forwardedHost === 'string' ? forwardedHost.split(',')[0].trim() : req.get('host');
  if (!rawHost) return undefined;
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = typeof protoHeader === 'string' ? protoHeader.split(',')[0].trim() : req.protocol;
  return `${proto || 'http'}://${rawHost}`;
}

export const uploadProofImage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    throw new AppError(400, 'Archivo de imagen requerido (campo "file")', 'FILE_REQUIRED');
  }

  const uploaded = await uploadImageToCloudinary(
    req.file.buffer,
    'ecommerce/payment-proofs',
    resolveRequestOrigin(req)
  );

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

  const uploaded = await uploadImageToCloudinary(
    req.file.buffer,
    `ecommerce/${folder}`,
    resolveRequestOrigin(req)
  );

  res.status(201).json({
    success: true,
    data: uploaded,
  });
});

export const serveUploadedFile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id ?? '');
  const file = getInMemoryUploadedFile(id);
  if (!file) {
    throw new AppError(404, 'Archivo no encontrado', 'FILE_NOT_FOUND');
  }
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send(file.buffer);
});
