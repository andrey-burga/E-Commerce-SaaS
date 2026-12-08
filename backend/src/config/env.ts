import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  JWT_SECRET: z.string().min(32).optional(),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  DATABASE_URL: z.string().min(1).optional(),
  DIRECT_URL: z.string().min(1).optional(),
  SETUP_SECRET: z.string().min(16).optional(),
  BACKEND_PUBLIC_URL: z.string().url().default('http://localhost:4000'),
  FRONTEND_PUBLIC_URL: z.string().url().default('http://localhost:3000'),
  CLOUDINARY_CLOUD_NAME: z.string().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().min(1).optional(),
  MERCADOPAGO_WEBHOOK_SECRET: z.string().min(1).optional(),
  DISABLE_DEMO_SEED: z.string().optional(),
  INITIAL_SUPERADMIN_EMAIL: z.string().optional(),
  INITIAL_SUPERADMIN_PASSWORD: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production' && !data.JWT_SECRET) {
  if (data.DATABASE_URL && process.env.NEXT_PHASE !== 'phase-production-build') {
    console.error('JWT_SECRET must be set (min 32 chars) in production');
    process.exit(1);
  } else {
    console.warn('[AI Studio] JWT_SECRET not set in production preview — using ephemeral runtime secret');
  }
}

const runtimeJwtSecret = data.JWT_SECRET ?? crypto.randomBytes(32).toString('hex');

export const env = {
  port: data.PORT,
  nodeEnv: data.NODE_ENV,
  corsOrigins: data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwtSecret: runtimeJwtSecret,
  jwtExpiresIn: data.JWT_EXPIRES_IN,
  databaseUrl: data.DATABASE_URL,
  directUrl: data.DIRECT_URL,
  setupSecret: data.SETUP_SECRET,
  backendPublicUrl: data.BACKEND_PUBLIC_URL.replace(/\/+$/, ''),
  frontendPublicUrl: data.FRONTEND_PUBLIC_URL.replace(/\/+$/, ''),
  cloudinaryCloudName: data.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: data.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: data.CLOUDINARY_API_SECRET,
  mercadopagoWebhookSecret: data.MERCADOPAGO_WEBHOOK_SECRET,
  disableDemoSeed: data.DISABLE_DEMO_SEED === 'true',
} as const;
