'use client';

import { Tag, X } from 'lucide-react';
import { CartItem } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { formatCurrency } from '@/lib/api';
import { formatSelectedOptions } from '@/lib/businessPresets';
import { DiscountType, ShippingZone } from '@/types/store';

export interface AppliedCouponInfo {
  code: string;
  discountType: DiscountType;
  value: number;
  discountAmount: number;
}

interface CheckoutSummaryProps {
  items: CartItem[];
  subtotal: number;
  selectedZone: ShippingZone | null;
  submitting: boolean;
  error: string | null;
  couponInput: string;
  onCouponInputChange: (val: string) => void;
  appliedCoupon: AppliedCouponInfo | null;
  couponError: string | null;
  validatingCoupon: boolean;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
}

export function CheckoutSummary({
  items,
  subtotal,
  selectedZone,
  submitting,
  error,
  couponInput,
  onCouponInputChange,
  appliedCoupon,
  couponError,
  validatingCoupon,
  onApplyCoupon,
  onRemoveCoupon,
}: CheckoutSummaryProps) {
  const { config } = useStore();
  const discountAmount = appliedCoupon ? Math.min(subtotal, appliedCoupon.discountAmount) : 0;
  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const freeThreshold = Number(config.freeShippingThreshold ?? 0);
  const qualifiesFreeShipping = freeThreshold > 0 && netSubtotal >= freeThreshold;
  const shippingCost = qualifiesFreeShipping
    ? 0
    : selectedZone
      ? Number(selectedZone.cost)
      : 0;
  const total = netSubtotal + shippingCost;

  return (
    <aside className="rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-5 lg:sticky lg:top-24 space-y-5">
      <h2 className="font-display text-lg font-semibold text-zinc-900">Resumen del pedido</h2>
      <ul className="divide-y divide-zinc-100 text-sm">
        {items.map((item) => {
          const optionsLabel = formatSelectedOptions(item.selectedOptions);
          return (
            <li key={item.lineId} className="flex justify-between gap-3 py-2.5">
              <div>
                <span className="text-zinc-700">
                  {item.name} × <span className="tabular-nums">{item.quantity}</span>
                </span>
                {optionsLabel && (
                  <p className="text-xs text-zinc-500 mt-0.5">{optionsLabel}</p>
                )}
              </div>
              <span className="font-medium tabular-nums text-zinc-900 shrink-0">
                {formatCurrency(item.price * item.quantity, config.currency)}
              </span>
            </li>
          );
        })}
      </ul>

      {/* Coupon Input */}
      <div className="border-t border-zinc-200 pt-4 space-y-2">
        <label className="block text-xs font-medium text-zinc-700">Cupón de descuento</label>
        {appliedCoupon ? (
          <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-800">
              <Tag className="h-3.5 w-3.5" />
              <span>{appliedCoupon.code}</span>
              <span className="font-normal text-emerald-700">
                (
                {appliedCoupon.discountType === 'PERCENTAGE'
                  ? `-${appliedCoupon.value}%`
                  : `-${formatCurrency(appliedCoupon.value, config.currency)}`}
                )
              </span>
            </div>
            <button
              type="button"
              onClick={onRemoveCoupon}
              aria-label="Quitar cupón"
              className="text-emerald-700 hover:text-emerald-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => onCouponInputChange(e.target.value.toUpperCase())}
              placeholder="Ej. BIENVENIDO10"
              className="flex-1 rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs uppercase focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              disabled={validatingCoupon || !couponInput.trim()}
              onClick={onApplyCoupon}
              className="rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 disabled:opacity-40 whitespace-nowrap"
            >
              {validatingCoupon ? 'Validando...' : 'Aplicar'}
            </button>
          </div>
        )}
        {couponError && <p className="text-xs text-red-600">{couponError}</p>}
      </div>

      <div className="space-y-2 border-t border-zinc-200 pt-4 text-sm">
        <div className="flex justify-between text-zinc-600">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatCurrency(subtotal, config.currency)}</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-emerald-700 font-medium">
            <span>Descuento ({appliedCoupon?.code})</span>
            <span className="tabular-nums">
              -{formatCurrency(discountAmount, config.currency)}
            </span>
          </div>
        )}
        <div className="flex justify-between text-zinc-600">
          <span>Envío {selectedZone ? `(${selectedZone.estimatedDays})` : ''}</span>
          {qualifiesFreeShipping ? (
            <span className="font-semibold text-emerald-700">Gratis</span>
          ) : (
            <span className="tabular-nums">{formatCurrency(shippingCost, config.currency)}</span>
          )}
        </div>
        <div className="flex justify-between border-t border-zinc-200 pt-3 text-base font-bold text-zinc-900">
          <span>Total</span>
          <span className="tabular-nums">{formatCurrency(total, config.currency)}</span>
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
