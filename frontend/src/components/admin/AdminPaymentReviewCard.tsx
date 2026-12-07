'use client';

import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { sanitizeHttpUrl } from '@/lib/api';
import { AdminOrderDetail } from '@/types/admin';

interface AdminPaymentReviewCardProps {
  order: AdminOrderDetail;
  onUpdated: () => void;
}

export function AdminPaymentReviewCard({ order, onUpdated }: AdminPaymentReviewCardProps) {
  const { authFetch } = useAuth();
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (order.paymentMethod !== 'TRANSFER') return null;

  const safeProofUrl = sanitizeHttpUrl(order.paymentProofUrl);
  const canReview =
    order.orderStatus !== 'CANCELLED' && order.paymentStatus !== 'APPROVED';

  async function handleDecision(decision: 'APPROVED' | 'REJECTED') {
    if (notes.trim().length < 3) {
      setError('Debes ingresar una nota de auditoría (mín. 3 caracteres).');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await authFetch(`/api/admin/orders/${order.id}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, notes: notes.trim() }),
      });
      setNotes('');
      onUpdated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al procesar pago');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-zinc-900">
          Comprobante de transferencia
        </h2>
        {safeProofUrl && (
          <a
            href={safeProofUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
          >
            <span>Abrir imagen</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      {safeProofUrl ? (
        <div className="overflow-hidden rounded border border-zinc-200 bg-zinc-50">
          <img
            src={safeProofUrl}
            alt={`Comprobante pedido #${order.orderNumber}`}
            referrerPolicy="no-referrer"
            className="max-h-96 w-full object-contain"
          />
        </div>
      ) : (
        <p className="text-xs text-zinc-500">El comprador aún no ha adjuntado un comprobante.</p>
      )}

      {error && <p className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      {canReview && (
        <div className="space-y-3 border-t border-zinc-100 pt-4">
          <label className="block text-xs font-medium text-zinc-700">
            Nota de verificación (obligatoria)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej: Transferencia verificada en extracto bancario"
            className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDecision('APPROVED')}
              className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Aprobar pago
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDecision('REJECTED')}
              className="rounded-md bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              Rechazar pago
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
