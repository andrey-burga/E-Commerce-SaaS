import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { resolveStore } from './middlewares/auth.middleware';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware';
import { adminOrderRouter } from './routes/adminOrder.routes';
import { authRouter } from './routes/auth.routes';
import { catalogRouter } from './routes/catalog.routes';
import { configRouter } from './routes/config.routes';
import { couponRouter } from './routes/coupon.routes';
import { orderRouter } from './routes/order.routes';
import { paymentRouter } from './routes/payment.routes';
import { shippingRouter } from './routes/shipping.routes';
import { superadminRouter } from './routes/superadmin.routes';
import { uploadRouter } from './routes/upload.routes';
import { ensureSeeded } from './utils/seed';

const app = express();

declare global {
  var __startupSeedPromise: Promise<{ seeded: boolean; demoSeeded?: boolean }> | undefined;
}

export function ensureStartupSeed(): Promise<{ seeded: boolean; demoSeeded?: boolean }> {
  if (!env.databaseUrl || process.env.NEXT_PHASE === 'phase-production-build') {
    return Promise.resolve({ seeded: false, demoSeeded: false });
  }
  if (!globalThis.__startupSeedPromise) {
    globalThis.__startupSeedPromise = ensureSeeded(prisma).catch((err) => {
      globalThis.__startupSeedPromise = undefined;
      console.warn('[Startup Seed] Error:', err instanceof Error ? err.message : err);
      return { seeded: false, demoSeeded: false };
    }) as Promise<{ seeded: boolean; demoSeeded?: boolean }>;
  }
  return globalThis.__startupSeedPromise;
}

void ensureStartupSeed();

const customDomainCache = new Map<string, { allowed: boolean; expiresAt: number }>();
const CUSTOM_DOMAIN_CACHE_TTL_MS = 60_000;

function matchOriginPattern(origin: string, pattern: string): boolean {
  const normalizedOrigin = origin.trim().replace(/\/+$/, '').toLowerCase();
  const normalizedPattern = pattern.trim().replace(/\/+$/, '').toLowerCase();
  if (!normalizedPattern) return false;
  if (normalizedPattern === '*') return true;
  if (normalizedOrigin === normalizedPattern) return true;
  if (!normalizedPattern.includes('*')) return false;

  const escaped = normalizedPattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '[^/]+');
  return new RegExp(`^${escaped}$`, 'i').test(normalizedOrigin);
}

async function isAllowedCustomDomain(origin: string): Promise<boolean> {
  let hostname: string;
  try {
    hostname = new URL(origin).hostname.trim().toLowerCase();
  } catch {
    return false;
  }

  if (!hostname || hostname === 'localhost' || hostname === '127.0.0.1') {
    return false;
  }

  const cached = customDomainCache.get(hostname);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.allowed;
  }

  try {
    const store = await prisma.store.findUnique({
      where: { customDomain: hostname },
      select: { isActive: true },
    });
    const allowed = Boolean(store?.isActive);
    customDomainCache.set(hostname, {
      allowed,
      expiresAt: Date.now() + CUSTOM_DOMAIN_CACHE_TTL_MS,
    });
    return allowed;
  } catch {
    return false;
  }
}

app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors(async (req, callback) => {
    const baseOptions: cors.CorsOptions = {
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-order-token', 'x-store-slug', 'x-store-id'],
    };

    const origin = req.headers.origin;
    if (!origin) {
      callback(null, { ...baseOptions, origin: true });
      return;
    }

    // Same-origin requests (including Next.js preview bridge forwarding host headers)
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const requestHostHeader = (req.headers['x-forwarded-host'] || req.headers.host || '')
        .toString()
        .split(',')[0]
        .trim()
        .toLowerCase();
      if (requestHostHeader && originHost === requestHostHeader) {
        callback(null, { ...baseOptions, origin: true });
        return;
      }
    } catch {
      // Continue with pattern checks
    }

    if (env.nodeEnv !== 'production' && !process.env.CORS_ORIGIN) {
      callback(null, { ...baseOptions, origin: true });
      return;
    }

    const configuredOrigins = [...env.corsOrigins];
    if (process.env.FRONTEND_PUBLIC_URL) {
      configuredOrigins.push(env.frontendPublicUrl);
    }

    if (configuredOrigins.some((pattern) => matchOriginPattern(origin, pattern))) {
      callback(null, { ...baseOptions, origin: true });
      return;
    }

    if (await isAllowedCustomDomain(origin)) {
      callback(null, { ...baseOptions, origin: true });
      return;
    }

    callback(null, { ...baseOptions, origin: false });
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await ensureStartupSeed();
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      success: true,
      status: 'ok',
      database: env.databaseUrl ? 'connected' : 'in-memory',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'error',
      database: 'disconnected',
      message: error instanceof Error ? error.message : 'Database check failed',
      timestamp: new Date().toISOString(),
    });
  }
});

app.use(
  '/api/auth',
  async (_req, _res, next) => {
    await ensureStartupSeed();
    next();
  },
  authRouter
);
app.use('/api/superadmin', superadminRouter);
app.use('/api/config', resolveStore, configRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/catalog', resolveStore, catalogRouter);
app.use('/api/shipping', resolveStore, shippingRouter);
app.use('/api/orders', resolveStore, orderRouter);
app.use('/api/payments', resolveStore, paymentRouter);
app.use('/api/admin/orders', adminOrderRouter);
app.use('/api/admin/coupons', couponRouter);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export { app };
