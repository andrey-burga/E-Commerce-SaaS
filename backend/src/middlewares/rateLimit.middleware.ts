import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';
import { extractClientIp } from '../utils/auditLogger';

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, RateLimitBucket>();

  return (req: Request, _res: Response, next: NextFunction): void => {
    const now = Date.now();
    const key = `${extractClientIp(req) ?? 'unknown'}:${req.baseUrl}${req.path}`;
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      if (buckets.size > 10000) {
        for (const [bucketKey, bucket] of buckets.entries()) {
          if (bucket.resetAt <= now) {
            buckets.delete(bucketKey);
          }
        }
      }
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      next(new AppError(429, 'Demasiadas solicitudes, intenta más tarde', 'RATE_LIMITED'));
      return;
    }

    existing.count += 1;
    next();
  };
}
