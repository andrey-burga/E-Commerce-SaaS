'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/api';
import { formatSelectedOptions } from '@/lib/businessPresets';
import { AdminOrderDetail } from '@/types/admin';
import { AdminAuditTimeline } from './AdminAuditTimeline';
import { AdminOrderActions } from './AdminOrderActions';

export function AdminOrderDetailView({ orderId }: { orderId: string }) {
  const { authFetch } = useAuth();
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await authFetch<AdminOrderDetail>(`/api/admin/orders/${orderId}`);
      setOrder(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la orden');
    } finally {
      setLoading(false);
    }
  }, [authFetch, orderId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (loading) {
    return <div className="h-72 animate-pulse rounded-lg bg-zinc-200" />;
  }

  if (error || !order) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error ?? 'Orden no encontrada'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/pedidos"
        className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a pedidos
      </Link>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-4">
              <div>
                <h1 className="font-display text-xl font-bold tabular-nums text-zinc-900">
                  Pedido #{order.orderNumber}
                </h1>
                <p className="text-xs text-zinc-500">
                  {new Date(order.createdAt).toLocaleString('es-CO')} · {order.paymentMethod}
                </p>
              </div>
              <div className="text-right text-xs font-semibold">
                <p className="text-zinc-900">Envío: {order.orderStatus}</p>
                <p className="text-accent">Pago: {order.paymentStatus}</p>
              </div>
            </div>

            {order.guestInfo && (
              <div className="grid gap-2 text-xs text-zinc-600 sm:grid-cols-2">
                <p><strong className="text-zinc-900">Cliente:</strong> {order.guestInfo.fullName}</p>
                <p><strong className="text-zinc-900">Correo:</strong> {order.guestInfo.email}</p>
                <p><strong className="text-zinc-900">Teléfono:</strong> {order.guestInfo.phone}</p>
                <p><strong className="text-zinc-900">Ciudad:</strong> {order.guestInfo.city}</p>
                <p className="sm:col-span-2"><strong className="text-zinc-900">Dirección:</strong> {order.guestInfo.address}</p>
                {order.guestInfo.notes && (
                  <p className="sm:col-span-2"><strong className="text-zinc-900">Notas:</strong> {order.guestInfo.notes}</p>
                )}
              </div>
            )}

            <ul className="divide-y divide-zinc-100 border-t border-zinc-100 pt-3 text-sm">
              {order.items.map((item) => {
                const optionsLabel = formatSelectedOptions(item.selectedOptions);
                return (
                  <li key={item.id} className="flex justify-between gap-4 py-2.5">
                    <div>
                      <p className="text-zinc-900">
                        {item.product.name} × <span className="tabular-nums">{item.quantity}</span>
                      </p>
                      {optionsLabel && (
                        <p className="mt-0.5 text-xs text-zinc-500">{optionsLabel}</p>
                      )}
                    </div>
                    <span className="font-mono font-medium tabular-nums">
                      {formatCurrency(Number(item.unitPrice) * item.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="space-y-1.5 border-t border-zinc-200 pt-3 text-sm">
              <div className="flex justify-between text-xs text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCurrency(order.subtotal)}</span>
              </div>
              {Number(order.discountAmount ?? 0) > 0 && (
                <div className="flex justify-between text-xs text-emerald-700">
                  <span>Descuento {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span className="font-mono tabular-nums">
                    -{formatCurrency(order.discountAmount ?? 0)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-xs text-zinc-600">
                <span>Envío</span>
                <span className="font-mono tabular-nums">{formatCurrency(order.shippingCost)}</span>
              </div>
              <div className="flex justify-between pt-1 font-bold text-zinc-900">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>

          <AdminOrderActions order={order} onUpdated={() => void loadDetail()} />
        </div>

        <div className="lg:col-span-5">
          <AdminAuditTimeline logs={order.auditLogs} />
        </div>
      </div>
    </div>
  );
}
