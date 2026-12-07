'use client';

import { useCallback, useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { apiFetch, sanitizeHttpUrl } from '@/lib/api';
import { getOrderAccessToken, saveOrderAccessToken } from '@/lib/orderTokens';
import { OrderDetail } from '@/types/store';
import { OrderSummaryCard } from './OrderSummaryCard';
import { TransferProofUploader } from './TransferProofUploader';

export function OrderTrackingView({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [manualToken, setManualToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [payingMp, setPayingMp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(
    async (tokenToUse: string | null) => {
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch<OrderDetail>(`/api/orders/${orderId}`, {
          headers: tokenToUse ? { 'x-order-token': tokenToUse } : {},
        });
        setOrder(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'No se pudo cargar la orden');
      } finally {
        setLoading(false);
      }
    },
    [orderId]
  );

  useEffect(() => {
    const stored = getOrderAccessToken(orderId);
    setAccessToken(stored);
    void loadOrder(stored);
  }, [orderId, loadOrder]);

  async function handleMercadoPagoPay() {
    setPayingMp(true);
    setError(null);
    try {
      const pref = await apiFetch<{ initPoint: string }>('/api/payments/mercadopago/preference', {
        method: 'POST',
        headers: accessToken ? { 'x-order-token': accessToken } : {},
        body: JSON.stringify({
          orderId,
          ...(accessToken ? { orderAccessToken: accessToken } : {}),
        }),
      });
      const safeUrl = sanitizeHttpUrl(pref.initPoint);
      if (!safeUrl) throw new Error('URL de pago inválida');
      window.location.assign(safeUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar Mercado Pago');
      setPayingMp(false);
    }
  }

  function handleUnlockWithToken(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = manualToken.trim();
    if (!cleaned) return;
    saveOrderAccessToken(orderId, cleaned);
    setAccessToken(cleaned);
    void loadOrder(cleaned);
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-lg bg-zinc-200" />;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md rounded-lg border border-zinc-200 bg-white p-6 space-y-4">
        <h1 className="font-display text-lg font-semibold text-zinc-900">Acceso al pedido</h1>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <form onSubmit={handleUnlockWithToken} className="space-y-3">
          <input
            type="text"
            required
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="Ingresa tu token de acceso del pedido"
            className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            className="w-full rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-white"
          >
            Consultar pedido
          </button>
        </form>
      </div>
    );
  }

  const canPayMp =
    order.paymentMethod === 'MERCADOPAGO' &&
    order.paymentStatus === 'PENDING' &&
    order.orderStatus !== 'CANCELLED';

  const canUploadProof =
    order.paymentMethod === 'TRANSFER' &&
    (order.paymentStatus === 'PENDING' || order.paymentStatus === 'REJECTED') &&
    order.orderStatus !== 'CANCELLED';

  return (
    <div className="space-y-8">
      <OrderSummaryCard order={order} />

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>
      )}

      {canPayMp && (
        <div className="rounded-lg border border-zinc-200 bg-white p-6">
          <h2 className="font-display text-base font-semibold text-zinc-900">Completar pago</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Serás redirigido a la pasarela segura de Mercado Pago.
          </p>
          <button
            type="button"
            disabled={payingMp}
            onClick={handleMercadoPagoPay}
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            <span>{payingMp ? 'Conectando...' : 'Pagar con Mercado Pago'}</span>
          </button>
        </div>
      )}

      {canUploadProof && (
        <TransferProofUploader
          orderId={order.id}
          orderAccessToken={accessToken}
          onSuccess={() => void loadOrder(accessToken)}
        />
      )}

      <div className="rounded-lg border border-zinc-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-zinc-900">Historial del pedido</h2>
        <ol className="mt-4 space-y-4">
          {order.auditLogs.map((entry) => (
            <li key={entry.id} className="border-b border-zinc-100 pb-3 last:border-b-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-zinc-900">{entry.newStatus}</span>
                <span className="tabular-nums text-zinc-500">
                  {new Date(entry.createdAt).toLocaleString('es-CO')}
                </span>
              </div>
              {entry.notes && <p className="mt-1 text-xs text-zinc-600">{entry.notes}</p>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
