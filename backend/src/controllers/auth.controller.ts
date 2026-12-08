import crypto from 'crypto';
import { Role } from '@prisma/client';
import { Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { signAccessToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import { ensureSeededOnce } from '../utils/seed';

const DUMMY_PASSWORD_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6V6bX6V0q1m2p4N9mY1e5p0v5v5v5v5';

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido').max(255),
  password: z.string().min(8, 'Mínimo 8 caracteres').max(128),
  fullName: z.string().trim().min(2, 'Nombre requerido').max(120),
  phone: z.string().trim().min(5).max(30).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido').max(255),
  password: z.string().min(1, 'Contraseña requerida').max(128),
});

export const setupSuperadminSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido').max(255),
  password: z.string().min(10, 'Mínimo 10 caracteres para Superadmin').max(128),
  fullName: z.string().trim().min(2, 'Nombre requerido').max(120),
  phone: z.string().trim().min(5).max(30).optional(),
  setupSecret: z.string().min(1, 'SETUP_SECRET requerido'),
});

const safeUserSelect = {
  id: true,
  storeId: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  createdAt: true,
} as const;

function timingSafeSecretEquals(provided: string, expected: string): boolean {
  const providedHash = crypto.createHash('sha256').update(provided).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(providedHash, expectedHash);
}

export const registerCustomer = asyncHandler(async (req: any, res: Response) => {
  const { email, password, fullName, phone } = req.body as z.infer<typeof registerSchema>;
  const storeId = req.store?.id;

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, 'El correo electrónico ya está registrado', 'EMAIL_IN_USE');
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      storeId: storeId ?? null,
      email,
      passwordHash,
      fullName,
      phone: phone ?? null,
      role: Role.CUSTOMER,
    },
    select: safeUserSelect,
  });

  const token = signAccessToken({ sub: user.id, email: user.email, role: user.role, storeId: user.storeId });

  res.status(201).json({
    success: true,
    data: { user, token },
  });
});

export const loginUser = asyncHandler(async (req: Request, res: Response) => {
  if (env.databaseUrl) {
    await ensureSeededOnce(prisma);
  }
  const { email, password } = req.body as z.infer<typeof loginSchema>;

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      ...safeUserSelect,
      passwordHash: true,
    },
  });

  const isValid = user
    ? await verifyPassword(password, user.passwordHash)
    : await verifyPassword(password, DUMMY_PASSWORD_HASH).then(() => false);

  if (!user || !isValid) {
    throw new AppError(401, 'Credenciales inválidas', 'INVALID_CREDENTIALS');
  }

  const { passwordHash: _omitted, ...safeUser } = user;
  const token = signAccessToken({
    sub: safeUser.id,
    email: safeUser.email,
    role: safeUser.role,
    storeId: safeUser.storeId,
  });

  res.status(200).json({
    success: true,
    data: { user: safeUser, token },
  });
});

export const setupSuperadmin = asyncHandler(async (req: Request, res: Response) => {
  if (env.databaseUrl) {
    await ensureSeededOnce(prisma);
  }
  const existingSuperadminEarly = await prisma.user.findFirst({
    where: { role: Role.SUPERADMIN },
    select: { id: true },
  });

  if (existingSuperadminEarly) {
    throw new AppError(
      403,
      'Endpoint bloqueado: ya existe un Superadmin configurado en el sistema',
      'SUPERADMIN_ALREADY_EXISTS'
    );
  }

  const { email, password, fullName, phone, setupSecret } = req.body as z.infer<
    typeof setupSuperadminSchema
  >;

  if (!env.setupSecret) {
    throw new AppError(
      503,
      'SETUP_SECRET no está configurado en el servidor',
      'SETUP_NOT_CONFIGURED'
    );
  }

  if (!timingSafeSecretEquals(setupSecret, env.setupSecret)) {
    throw new AppError(403, 'Secreto de configuración inválido', 'INVALID_SETUP_SECRET');
  }

  const passwordHash = await hashPassword(password);

  const superadmin = await prisma.$transaction(async (tx) => {
    const existingSuperadmin = await tx.user.findFirst({
      where: { role: Role.SUPERADMIN },
      select: { id: true },
    });

    if (existingSuperadmin) {
      throw new AppError(409, 'El Superadmin ya fue configurado', 'SUPERADMIN_EXISTS');
    }

    const existingEmail = await tx.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingEmail) {
      throw new AppError(409, 'El correo electrónico ya está registrado', 'EMAIL_IN_USE');
    }

    return tx.user.create({
      data: {
        storeId: null,
        email,
        passwordHash,
        fullName,
        phone: phone ?? null,
        role: Role.SUPERADMIN,
      },
      select: safeUserSelect,
    });
  });

  const token = signAccessToken({
    sub: superadmin.id,
    email: superadmin.email,
    role: superadmin.role,
    storeId: superadmin.storeId,
  });

  res.status(201).json({
    success: true,
    data: { user: superadmin, token },
  });
});
