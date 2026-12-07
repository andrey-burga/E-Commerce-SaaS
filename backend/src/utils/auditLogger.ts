import { Prisma } from '@prisma/client';
import { Request } from 'express';
import { prisma } from '../config/prisma';

export interface OrderAuditInput {
  orderId: string;
  changedByUserId?: string | null;
  previousStatus: string;
  newStatus: string;
  notes?: string;
  ipAddress?: string | null;
}

export function extractClientIp(req: Request): string | null {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip ?? null;
}

export async function recordOrderAuditLog(
  input: OrderAuditInput,
  tx: Prisma.TransactionClient = prisma
): Promise<void> {
  await tx.orderAuditLog.create({
    data: {
      orderId: input.orderId,
      changedByUserId: input.changedByUserId ?? null,
      previousStatus: input.previousStatus,
      newStatus: input.newStatus,
      notes: input.notes ?? null,
      ipAddress: input.ipAddress ?? null,
    },
  });
}
