import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { env } from '../config/env';
import { AppError } from './appError';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface UploadedImageResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  bytes: number;
  format: string;
}

export const uploadSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError(400, 'Solo se permiten imágenes JPG, PNG o WEBP', 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
}).single('file');

export function validateImageMagicBytes(buffer: Buffer): void {
  if (buffer.length < 12) {
    throw new AppError(400, 'Archivo de imagen inválido o corrupto', 'INVALID_IMAGE_FILE');
  }

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isJpeg && !isPng && !isWebp) {
    throw new AppError(400, 'El contenido del archivo no corresponde a JPG, PNG o WEBP', 'INVALID_IMAGE_BYTES');
  }
}

const inMemoryFiles = new Map<string, { buffer: Buffer; mimeType: string; format: string }>();

export function getInMemoryUploadedFile(
  id: string
): { buffer: Buffer; mimeType: string; format: string } | null {
  return inMemoryFiles.get(id) ?? null;
}

function detectImageFormat(buffer: Buffer): { mimeType: string; format: string } {
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', format: 'jpg' };
  }
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { mimeType: 'image/png', format: 'png' };
  }
  return { mimeType: 'image/webp', format: 'webp' };
}

function hasCloudinaryConfig(): boolean {
  return Boolean(env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret);
}

function ensureCloudinaryConfigured(): void {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  });
}

export async function uploadImageToCloudinary(
  buffer: Buffer,
  folder: string,
  publicOrigin?: string
): Promise<UploadedImageResult> {
  validateImageMagicBytes(buffer);

  if (!hasCloudinaryConfig()) {
    const id = crypto.randomUUID();
    const { mimeType, format } = detectImageFormat(buffer);
    inMemoryFiles.set(id, { buffer, mimeType, format });
    const base = (publicOrigin || env.backendPublicUrl).replace(/\/+$/, '');
    return {
      url: `${base}/api/upload/files/${id}`,
      publicId: id,
      width: 800,
      height: 600,
      bytes: buffer.length,
      format,
    };
  }

  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      },
      (error, result) => {
        if (error || !result) {
          reject(new AppError(502, 'Error al subir la imagen a Cloudinary', 'CLOUDINARY_UPLOAD_ERROR'));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
          format: result.format,
        });
      }
    );

    stream.end(buffer);
  });
}
