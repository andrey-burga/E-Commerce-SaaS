import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../middlewares/auth.middleware';
import { AppError } from './appError';

export function generateOrderAccessToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return {
    rawToken,
    tokenHash: hashOrderAccessToken(rawToken),
  };
}

export function hashOrderAccessToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function verifyOrderOwnership(
  order: { customerId: string | null; orderAccessTokenHash: string | null },
  user?: AuthenticatedUser,
  providedOrderToken?: string
): void {
  if (user && order.customerId && order.customerId === user.id) {
    return;
  }

  if (providedOrderToken && order.orderAccessTokenHash) {
    const providedHash = Buffer.from(hashOrderAccessToken(providedOrderToken), 'hex');
    const storedHash = Buffer.from(order.orderAccessTokenHash, 'hex');
    if (
      providedHash.length === storedHash.length &&
      crypto.timingSafeEqual(providedHash, storedHash)
    ) {
      return;
    }
  }

  throw new AppError(403, 'No tienes autorización para acceder a esta orden', 'ORDER_ACCESS_DENIED');
}

export async function restoreOrderStock(
  tx: Prisma.TransactionClient,
  items: Array<{ productId: string; quantity: number }>
): Promise<void> {
  const sortedItems = [...items].sort((a, b) => a.productId.localeCompare(b.productId));
  for (const item of sortedItems) {
    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
  }
}
