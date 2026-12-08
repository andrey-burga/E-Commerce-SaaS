import { Role } from '@prisma/client';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './appError';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  storeId?: string | null;
}

export function signAccessToken(payload: JwtPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    issuer: 'ecommerce-saas-api',
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyAccessToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      issuer: 'ecommerce-saas-api',
    });

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.role !== 'string'
    ) {
      throw new AppError(401, 'Token inválido', 'INVALID_TOKEN');
    }

    return {
      sub: decoded.sub,
      email: decoded.email,
      role: decoded.role as Role,
      storeId: typeof (decoded as any).storeId === 'string' ? (decoded as any).storeId : null,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(401, 'Token inválido o expirado', 'UNAUTHORIZED');
  }
}
