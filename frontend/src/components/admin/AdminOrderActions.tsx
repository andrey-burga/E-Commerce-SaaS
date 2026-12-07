'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AdminOrderDetail } from '@/types/admin';
import { OrderStatus } from '@/types/store';
import { AdminPaymentReviewCard } from './AdminPaymentReviewCard';

interface AdminOrderActionsProps {
  order: AdminOrderDetail;
  onUpdated: () => void;
}

const MUTABLE_STATUSES: Array<{ value: OrderStatus; label: string }> = [
  { value: 'PROCESSING', label: 'En preparación' },
  { value: 'SHIPPED', label: 'Enviado' },
  { value: 'DELIVERED', label: 'Entregado' },
  { value: 'CANCELLED', label: 'Cancelado' },
];

export function AdminOrderActions({ order, onUpdated }: AdminOrderActionsProps) {
  const { authFetch } = useAuth();
  const [nextStatus, setNextStatus] = useState<OrderStatus>(
    order.orderStatus === 'NEW' ? 'PROCESSING' : order.orderStatus
  );
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber ?? '');
  const [statusNotes, setStatusNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStatusSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (statusNotes.trim().length < 3) {
      setError('Debes ingresar una nota de auditoría (mín. 3 caracteres).');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await authFetch(`/api/admin/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          orderStatus: nextStatus,
          trackingNumber: trackingNumber.trim() ? trackingNumber.trim() : null,
          notes: statusNotes.trim(),
        }),
      });
      setStatusNotes('');
      onUpdated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al actualizar estado');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPaymentReviewCard order={order} onUpdated={onUpdated} />

      {order.orderStatus !== 'CANCELLED' && (
        <form
          onSubmit={handleStatusSubmit}
          className="rounded-lg border border-zinc-200 bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-zinc-900">
            Actualizar estado y guía de envío
          </h2>
          {error && (
            <p className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-700">Estado del pedido</label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                className="mt-1 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
              >
                {MUTABLE_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Número de guía (tracking)
              </label>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Ej: SERVI-9081234"
                className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700">
              Nota de auditoría (obligatoria)
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={statusNotes}
              onChange={(e) => setStatusNotes(e.target.value)}
              placeholder="Ej: Despachado con transportadora nacional"
              className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-primary px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            Guardar actualización
          </button>
        </form>
      )}
    </div>
  );
}
