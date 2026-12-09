'use client';

import { useStore } from '@/context/StoreContext';
import { formatCurrency } from '@/lib/api';
import { formatSelectedOptions } from '@/lib/businessPresets';
import { OrderDetail } from '@/types/store';

const ORDER_STATUS_LABELS: Record<OrderDetail['orderStatus'], string> = {
  NEW: 'Nuevo',
  PROCESSING: 'En preparación',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

const PAYMENT_STATUS_LABELS: Record<OrderDetail['paymentStatus'], string> = {
  PENDING: 'Pago pendiente',
  PROOF_UPLOADED: 'Comprobante en revisión',
  APPROVED: 'Pago aprobado',
  REJECTED: 'Pago rechazado',
};

export function OrderSummaryCard({ order }: { order: OrderDetail }) {
  const { config } = useStore();
  const discountAmount = Number(order.discountAmount ?? 0);

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-4">
        <div>
          <p className="text-xs text-zinc-500">
            {new Date(order.createdAt).toLocaleString('es-CO')}
          </p>
          <h1 className="font-display text-2xl font-bold tabular-nums text-zinc-900">
            Pedido #{order.orderNumber}
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="text-zinc-700">{ORDER_STATUS_LABELS[order.orderStatus]}</span>
          <span aria-hidden="true" className="text-zinc-300">·</span>
          <span className="text-accent">{PAYMENT_STATUS_LABELS[order.paymentStatus]}</span>
        </div>
      </div>

      {order.trackingNumber && (
        <p className="mt-3 text-sm text-zinc-700">
          Guía de rastreo: <span className="font-mono font-semibold">{order.trackingNumber}</span>
        </p>
      )}

      <ul className="mt-4 divide-y divide-zinc-100 text-sm">
        {order.items.map((item) => {
          const optionsLabel = formatSelectedOptions(item.selectedOptions);
          return (
            <li key={item.id} className="flex justify-between py-2.5">
              <div>
                <span>
                  {item.product.name} × <span className="tabular-nums">{item.quantity}</span>
                </span>
                {optionsLabel && <p className="text-xs text-zinc-500 mt-0.5">{optionsLabel}</p>}
              </div>
              <span className="font-medium tabular-nums shrink-0">
                {formatCurrency(Number(item.unitPrice) * item.quantity, config.currency)}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 space-y-1 border-t border-zinc-200 pt-4 text-sm">
        <div className="flex justify-between text-zinc-600">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatCurrency(order.subtotal, config.currency)}</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-emerald-700 font-medium">
            <span>Descuento {order.couponCode ? `(${order.couponCode})` : ''}</span>
            <span className="tabular-nums">-{formatCurrency(discountAmount, config.currency)}</span>
          </div>
        )}
        <div className="flex justify-between text-zinc-600">
          <span>Envío</span>
          <span className="tabular-nums">{formatCurrency(order.shippingCost, config.currency)}</span>
        </div>
        <div className="flex justify-between pt-2 text-base font-bold text-zinc-900">
          <span>Total</span>
          <span className="tabular-nums">{formatCurrency(order.total, config.currency)}</span>
        </div>
      </div>
    </div>
  );
}
