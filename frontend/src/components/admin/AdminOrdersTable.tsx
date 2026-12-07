'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/api';
import { AdminOrderSummary } from '@/types/admin';
import { OrderStatus, PaymentStatus } from '@/types/store';
import { AdminOrdersFilterBar, ORDER_STATUS_LABEL } from './AdminOrdersFilterBar';

interface OrdersResponse {
  items: AdminOrderSummary[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

const PAYMENT_STATUS_STYLE: Record<PaymentStatus, { label: string; className: string }> = {
  PROOF_UPLOADED: { label: 'Por verificar', className: 'text-amber-700 bg-amber-50' },
  PENDING: { label: 'Pendiente', className: 'text-zinc-700 bg-zinc-100' },
  APPROVED: { label: 'Aprobado', className: 'text-emerald-700 bg-emerald-50' },
  REJECTED: { label: 'Rechazado', className: 'text-red-700 bg-red-50' },
};

export function AdminOrdersTable() {
  const { authFetch } = useAuth();
  const [orders, setOrders] = useState<AdminOrderSummary[]>([]);
  const [paymentStatus, setPaymentStatus] = useState<'' | PaymentStatus>('');
  const [orderStatus, setOrderStatus] = useState<'' | OrderStatus>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (paymentStatus) params.set('paymentStatus', paymentStatus);
      if (orderStatus) params.set('orderStatus', orderStatus);
      if (search.trim()) params.set('search', search.trim());

      const data = await authFetch<OrdersResponse>(`/api/admin/orders?${params.toString()}`);
      setOrders(data.items);
      setTotalPages(data.pagination.totalPages);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las órdenes');
    } finally {
      setLoading(false);
    }
  }, [authFetch, page, paymentStatus, orderStatus, search]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-5">
      <AdminOrdersFilterBar
        paymentStatus={paymentStatus}
        onPaymentStatusChange={(val) => {
          setPaymentStatus(val);
          setPage(1);
        }}
        orderStatus={orderStatus}
        onOrderStatusChange={(val) => {
          setOrderStatus(val);
          setPage(1);
        }}
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
      />

      {error && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
            <tr>
              <th className="px-4 py-3">Pedido</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Pago</th>
              <th className="px-4 py-3">Envío</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx}>
                  <td colSpan={6} className="px-4 py-3">
                    <div className="h-5 animate-pulse rounded bg-zinc-100" />
                  </td>
                </tr>
              ))
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-xs text-zinc-500">
                  No hay pedidos que coincidan con los filtros actuales.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const payBadge = PAYMENT_STATUS_STYLE[order.paymentStatus];
                const customerName =
                  order.guestInfo?.fullName ?? order.customer?.fullName ?? 'Invitado';
                return (
                  <tr key={order.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-zinc-900">
                      #{order.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900">{customerName}</p>
                      <p className="text-xs text-zinc-500">
                        {new Date(order.createdAt).toLocaleDateString('es-CO')}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${payBadge.className}`}
                      >
                        {payBadge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-700">
                      {ORDER_STATUS_LABEL[order.orderStatus]}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-zinc-900">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/pedidos/${order.id}`}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        Gestionar
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded border border-zinc-200 bg-white px-3 py-1.5 font-medium disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="tabular-nums text-zinc-600">
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded border border-zinc-200 bg-white px-3 py-1.5 font-medium disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
}
