import { Role, Store } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { verifyAccessToken } from '../utils/jwt';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  storeId: string | null;
}

export interface StoreRequest extends Request {
  store?: Store;
  user?: AuthenticatedUser;
  targetStoreId?: string | null;
}

export interface AuthenticatedRequest extends StoreRequest {}

export const resolveStore = asyncHandler(
  async (req: StoreRequest, _res: Response, next: NextFunction) => {
    const storeSlugHeader = req.headers['x-store-slug'];
    const storeQuery = req.query.store;
    const explicitQuerySlug = typeof storeQuery === 'string' ? storeQuery.trim().toLowerCase() : undefined;
    const rawSlug =
      typeof storeSlugHeader === 'string'
        ? storeSlugHeader
        : typeof storeQuery === 'string'
          ? storeQuery
          : undefined;
    const storeSlug = rawSlug?.trim().toLowerCase();

    const hostname = (req.hostname || '').trim().toLowerCase();
    let originHost = '';
    if (typeof req.headers.origin === 'string') {
      try {
        originHost = new URL(req.headers.origin).hostname.trim().toLowerCase();
      } catch {
        originHost = '';
      }
    }

    const candidateDomains = [originHost, hostname].filter(
      (host) => host && host !== 'localhost' && !host.startsWith('127.0.0.1')
    );

    let store: Store | null = null;

    const hasExplicitCustomSlug =
      Boolean(explicitQuerySlug && explicitQuerySlug !== 'undefined' && explicitQuerySlug !== 'null') ||
      Boolean(storeSlug && storeSlug !== 'undefined' && storeSlug !== 'null' && storeSlug !== 'default');

    if (hasExplicitCustomSlug && storeSlug) {
      store = await prisma.store.findUnique({
        where: { slug: storeSlug },
      });
    }

    if (!store && !explicitQuerySlug) {
      for (const domain of candidateDomains) {
        store = await prisma.store.findUnique({
          where: { customDomain: domain },
        });
        if (store) break;
      }
    }

    if (!store && storeSlug && storeSlug !== 'undefined' && storeSlug !== 'null') {
      store = await prisma.store.findUnique({
        where: { slug: storeSlug },
      });
    }

    if (!store) {
      store = await prisma.store.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
      });
    }

    if (!store) {
      throw new AppError(503, 'No hay tiendas activas configuradas', 'STORE_NOT_FOUND');
    }

    if (!store.isActive) {
      throw new AppError(403, 'Esta tienda se encuentra temporalmente suspendida', 'STORE_SUSPENDED');
    }

    req.store = store;
    next();
  }
);

export const verifyToken = asyncHandler(
  async (req: StoreRequest, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Token de autenticación requerido', 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'Token de autenticación vacío', 'UNAUTHORIZED');
    }

    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        storeId: true,
      },
    });

    if (!user) {
      throw new AppError(401, 'Usuario no autorizado o inexistente', 'UNAUTHORIZED');
    }

    req.user = user;
    next();
  }
);

export const optionalVerifyToken = asyncHandler(
  async (req: StoreRequest, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      next();
      return;
    }

    try {
      const payload = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, fullName: true, role: true, storeId: true },
      });
      if (user) {
        req.user = user;
      }
    } catch {
      // Ignore invalid optional tokens
    }

    next();
  }
);

export function requireRole(allowedRoles: Role[]) {
  return (req: StoreRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Autenticación requerida', 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(403, 'No tienes permisos para realizar esta acción', 'FORBIDDEN'));
      return;
    }

    // Enforce store isolation for ADMIN
    if (req.user.role === Role.ADMIN) {
      const targetStoreId = req.headers['x-store-id'] || req.store?.id;
      if (targetStoreId && targetStoreId !== req.user.storeId) {
        next(new AppError(403, 'No tienes acceso a esta tienda', 'STORE_ACCESS_DENIED'));
        return;
      }
      req.targetStoreId = req.user.storeId;
    } else if (req.user.role === Role.SUPERADMIN) {
      const targetStoreId = req.headers['x-store-id'];
      req.targetStoreId = typeof targetStoreId === 'string' ? targetStoreId : req.store?.id ?? null;
    }

    next();
  };
}

export const requireSuperAdmin = asyncHandler(
  async (req: StoreRequest, _res: Response, next: NextFunction) => {
    if (!req.user || req.user.role !== Role.SUPERADMIN) {
      throw new AppError(403, 'Acceso exclusivo para Superadministradores', 'SUPERADMIN_REQUIRED');
    }
    const targetStoreId = req.headers['x-store-id'];
    req.targetStoreId = typeof targetStoreId === 'string' ? targetStoreId : null;
    next();
  }
);
