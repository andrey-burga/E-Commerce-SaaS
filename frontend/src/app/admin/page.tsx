'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  DollarSign,
  Package,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/api';
import { AdminStoreStats } from '@/types/admin';
import { OrderStatus, PaymentStatus } from '@/types/store';

const PAYMENT_LABEL: Record<PaymentStatus, { text: string; tone: string }> = {
  PROOF_UPLOADED: { text: 'Por verificar', tone: 'text-amber-700' },
  PENDING: { text: 'Pendiente pago', tone: 'text-zinc-600' },
  APPROVED: { text: 'Pago aprobado', tone: 'text-emerald-700' },
  REJECTED: { text: 'Pago rechazado', tone: 'text-red-700' },
};

const ORDER_LABEL: Record<OrderStatus, string> = {
  NEW: 'Nuevo',
  PROCESSING: 'Preparando',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

function StoreChartTooltip({
  active,
  payload,
  label,
  metric,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
  metric: 'revenue' | 'orders';
}) {
  if (!active || !payload || payload.length === 0) return null;
  const val = Number(payload[0]?.value ?? 0);
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white shadow-lg">
      <p className="font-medium text-zinc-400">{label}</p>
      <p className="mt-0.5 font-mono font-semibold tabular-nums text-white">
        {metric === 'revenue' ? formatCurrency(val) : `${val} pedidos`}
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState<AdminStoreStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');
  const [restockingId, setRestockingId] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await authFetch<AdminStoreStats>('/api/admin/orders/stats');
      setStats(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las métricas');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  async function handleQuickRestock(productId: string, nextStock: number) {
    setRestockingId(productId);
    try {
      await authFetch(`/api/catalog/products/${productId}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock: nextStock }),
      });
      await loadStats();
    } catch {
      // Keep dashboard interactive without crashing
    } finally {
      setRestockingId(null);
    }
  }

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded bg-zinc-200" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg border border-zinc-200 bg-white" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-lg border border-zinc-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-900">
            Resumen Operativo
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {stats?.store?.name
              ? `Rendimiento en tiempo real de ${stats.store.name}`
              : 'Métricas comerciales y estado operativo de tu tienda'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadStats()}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Actualizar</span>
          </button>
          <Link
            href="/admin/pedidos"
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <span>Gestionar pedidos</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      {stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Ventas del Mes (30d)</span>
                <DollarSign className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
                {formatCurrency(stats.monthlyRevenue)}
              </p>
              <p className="mt-1 text-xs text-zinc-500 tabular-nums">
                {stats.monthlyOrdersCount} pedidos aprobados
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Pedidos Pendientes</span>
                <Clock className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
                {stats.pendingOrdersCount}
              </p>
              <p className="mt-1 text-xs text-zinc-500 tabular-nums">
                {stats.pendingPaymentCount} por pago · {stats.pendingShipmentCount} por despacho
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Ticket Promedio</span>
                <Receipt className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
                {formatCurrency(stats.averageOrderValue)}
              </p>
              <p className="mt-1 text-xs text-zinc-500 tabular-nums">
                Sobre {stats.totalOrdersCount} pedidos totales
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
                <span>Productos Bajo Stock</span>
                <AlertTriangle
                  className={`h-4 w-4 ${stats.lowStockCount > 0 ? 'text-amber-600' : 'text-zinc-400'}`}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-zinc-900">
                {stats.lowStockCount}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Con 5 o menos unidades disponibles
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-zinc-900">
                  Tendencia de los últimos 14 días
                </h2>
                <p className="text-xs text-zinc-500">
                  {metric === 'revenue'
                    ? 'Ingresos de pagos aprobados por día'
                    : 'Volumen diario de pedidos creados'}
                </p>
              </div>
              <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setMetric('revenue')}
                  className={`rounded px-3 py-1 font-medium transition-colors ${
                    metric === 'revenue'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  Ingresos
                </button>
                <button
                  type="button"
                  onClick={() => setMetric('orders')}
                  className={`rounded px-3 py-1 font-medium transition-colors ${
                    metric === 'orders'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  Pedidos
                </button>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.dailySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="storeRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F172A" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#0F172A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#71717A' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#71717A' }}
                    axisLine={false}
                    tickLine={false}
                    width={metric === 'revenue' ? 72 : 34}
                    tickFormatter={(v: number) =>
                      metric === 'revenue'
                        ? `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`
                        : String(v)
                    }
                  />
                  <Tooltip content={<StoreChartTooltip metric={metric} />} />
                  <Area
                    type="monotone"
                    dataKey={metric}
                    stroke="#0F172A"
                    strokeWidth={2}
                    fill="url(#storeRevenueGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-zinc-200 bg-white p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-zinc-900">
                    Pedidos que requieren atención
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Comprobantes por verificar o despachos pendientes
                  </p>
                </div>
                <Link
                  href="/admin/pedidos"
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  Ver todos
                </Link>
              </div>

              {stats.attentionOrders.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">
                  No hay pedidos pendientes de atención inmediata.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {stats.attentionOrders.map((order) => {
                    const customer =
                      order.guestInfo?.fullName ?? order.customer?.fullName ?? 'Cliente invitado';
                    const payMeta = PAYMENT_LABEL[order.paymentStatus];
                    return (
                      <div
                        key={order.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold tabular-nums text-zinc-900">
                              #{order.orderNumber}
                            </span>
                            <span className="text-zinc-300">·</span>
                            <span className="truncate font-medium text-zinc-800">{customer}</span>
                          </div>
                          <p className="mt-0.5 text-zinc-500">
                            <span className={`font-semibold ${payMeta.tone}`}>{payMeta.text}</span>
                            <span className="mx-1.5 text-zinc-300">·</span>
                            <span>{ORDER_LABEL[order.orderStatus]}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="font-mono font-semibold tabular-nums text-zinc-900">
                            {formatCurrency(order.total)}
                          </span>
                          <Link
                            href={`/admin/pedidos/${order.id}`}
                            className="font-semibold text-accent hover:underline"
                          >
                            Gestionar
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-lg border border-zinc-200 bg-white p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-zinc-900">
                    Alertas de inventario
                  </h2>
                  <p className="text-xs text-zinc-500">Productos activos con stock ≤ 5 uds</p>
                </div>
                <Link
                  href="/admin/productos"
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  Ir al catálogo
                </Link>
              </div>

              {stats.lowStockProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Package className="h-6 w-6 text-zinc-300" aria-hidden="true" />
                  <p className="mt-2 text-xs text-zinc-500">
                    Todo tu inventario activo tiene stock saludable.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {stats.lowStockProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-900">{prod.name}</p>
                        <p className="mt-0.5 font-mono text-zinc-500 tabular-nums">
                          {formatCurrency(prod.price)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            prod.stock === 0 ? 'text-red-600' : 'text-amber-700'
                          }`}
                        >
                          {prod.stock} uds
                        </span>
                        <button
                          type="button"
                          disabled={restockingId === prod.id}
                          onClick={() => void handleQuickRestock(prod.id, prod.stock + 10)}
                          className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
                        >
                          {restockingId === prod.id ? '...' : '+10'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
