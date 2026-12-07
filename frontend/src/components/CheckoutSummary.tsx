'use client';

import { formatCurrency } from '@/lib/api';
import { CartItem } from '@/context/CartContext';
import { ShippingZone } from '@/types/store';

interface CheckoutSummaryProps {
  items: CartItem[];
  subtotal: number;
  selectedZone: ShippingZone | null;
  submitting: boolean;
  error: string | null;
}

export function CheckoutSummary({
  items,
  subtotal,
  selectedZone,
  submitting,
  error,
}: CheckoutSummaryProps) {
  const shippingCost = selectedZone ? Number(selectedZone.cost) : 0;
  const total = subtotal + shippingCost;

  return (
    <aside className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-5 lg:sticky lg:top-24 space-y-5">
      <h2 className="font-display text-lg font-semibold text-zinc-900">Resumen del pedido</h2>
      <ul className="divide-y divide-zinc-100 text-sm">
        {items.map((item) => (
          <li key={item.productId} className="flex justify-between gap-3 py-2.5">
            <span className="text-zinc-700">
              {item.name} × <span className="tabular-nums">{item.quantity}</span>
            </span>
            <span className="font-medium tabular-nums text-zinc-900">
              {formatCurrency(item.price * item.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <div className="space-y-2 border-t border-zinc-200 pt-4 text-sm">
        <div className="flex justify-between text-zinc-600">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatCurrency(subtotal)}</span>
        </div>
        <div className="flex justify-between text-zinc-600">
          <span>Envío {selectedZone ? `(${selectedZone.estimatedDays})` : ''}</span>
          <span className="tabular-nums">{formatCurrency(shippingCost)}</span>
        </div>
        <div className="flex justify-between border-t border-zinc-200 pt-3 text-base font-bold text-zinc-900">
          <span>Total</span>
          <span className="tabular-nums">{formatCurrency(total)}</span>
        </div>
      </div>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>
      )}

      <button
        type="submit"
        disabled={submitting || !selectedZone}
        className="w-full rounded-md bg-accent px-5 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {submitting ? 'Confirmando pedido...' : 'Confirmar pedido'}
      </button>
    </aside>
  );
}
