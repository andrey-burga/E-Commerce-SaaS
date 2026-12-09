'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Copy,
  DollarSign,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  Mail,
  Palette,
  Plus,
  Search,
  Shield,
  ShoppingBag,
  Store as StoreIcon,
  Trash2,
  TrendingUp,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, sanitizeHttpUrl, setActiveStoreId } from '@/lib/api';
import { BUSINESS_PRESETS } from '@/lib/businessPresets';
import { BusinessType } from '@/types/store';

interface DailyPoint {
  date: string;
  label: string;
  revenue: number;
  orders: number;
  byStore: Record<string, { revenue: number; orders: number }>;
}

interface StoreComparisonItem {
  storeId: string;
  storeName: string;
  slug: string;
  revenue: number;
  orders: number;
  avgTicket: number;
  primaryColor: string;
  accentColor: string;
}

interface SuperadminStats {
  totalStores: number;
  activeStores: number;
  suspendedStores: number;
  totalOrders: number;
  totalRevenue: number;
  totalUsers: number;
  totalAdmins: number;
  averageOrderValue: number;
  conversionRate: number;
  revenueByStore: Record<string, number>;
  dailySeries: DailyPoint[];
  storeComparison: StoreComparisonItem[];
}

interface StoreItem {
  id: string;
  name: string;
  slug: string;
  customDomain: string | null;
  isActive: boolean;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  currency: string;
  stats: {
    products: number;
    orders: number;
    admins: number;
    revenue: number;
  };
}

function GlassTooltip({
  active,
  payload,
  label,
  metric,
}: {
  active?: boolean;
  payload?: Array<{ value?: number; name?: string; payload?: Record<string, unknown> }>;
  label?: string;
  metric?: 'revenue' | 'orders' | 'comparison';
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-zinc-700/60 bg-zinc-900/95 px-3.5 py-2.5 text-xs text-white shadow-2xl backdrop-blur-md">
      <p className="mb-1.5 font-semibold text-zinc-300">{label}</p>
      {payload.map((entry, idx) => {
        const val = Number(entry.value ?? 0);
        const formatted =
          metric === 'orders'
            ? `${val} órdenes`
            : `$${val.toLocaleString('es-CO')}`;
        return (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="text-zinc-400">{entry.name || 'Valor'}:</span>
            <span className="font-mono font-bold text-white tabular-nums">{formatted}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function SuperadminPage() {
  const router = useRouter();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SuperadminStats | null>(null);
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [selectedChartStore, setSelectedChartStore] = useState<string>('all');
  const [chartMetric, setChartMetric] = useState<'revenue' | 'orders'>('revenue');
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // New store form state
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [newCurrency, setNewCurrency] = useState('COP');
  const [newBusinessType, setNewBusinessType] = useState<BusinessType>('general');
  const [newPrimaryColor, setNewPrimaryColor] = useState('#0F172A');
  const [newSecondaryColor, setNewSecondaryColor] = useState('#334155');
  const [newAccentColor, setNewAccentColor] = useState('#2563EB');
  const [newLogoUrl, setNewLogoUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('Password123!');
  const [newAdminFullName, setNewAdminFullName] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  }, []);

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [statsRes, storesRes] = await Promise.all([
        apiFetch<SuperadminStats>('/api/superadmin/stats', { headers: { Authorization: `Bearer ${token}` } }),
        apiFetch<StoreItem[]>('/api/superadmin/stores', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setStats(statsRes);
      setStores(storesRes);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos de superadmin');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token || !user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'SUPERADMIN') {
      router.replace('/admin');
      return;
    }
    loadData();
  }, [token, user, router, loadData]);

  function handleNameChange(val: string) {
    setNewName(val);
    const generated = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setNewSlug(generated);
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'branding');
      const res = await apiFetch<{ url: string }>('/api/upload/admin?folder=branding', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (res?.url) {
        setNewLogoUrl(res.url);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error al subir logo');
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleCreateStore(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setCreating(true);
    setError(null);
    try {
      await apiFetch('/api/superadmin/stores', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: newName,
          slug: newSlug,
          customDomain: newDomain || null,
          currency: newCurrency,
          businessType: newBusinessType,
          primaryColor: newPrimaryColor,
          secondaryColor: newSecondaryColor,
          accentColor: newAccentColor,
          logoUrl: newLogoUrl || null,
          adminEmail: newAdminEmail || undefined,
          adminPassword: newAdminPassword || undefined,
          adminFullName: newAdminFullName || undefined,
        }),
      });
      setIsCreateOpen(false);
      setNewName('');
      setNewSlug('');
      setNewDomain('');
      setNewLogoUrl('');
      setNewAdminEmail('');
      setNewAdminPassword('Password123!');
      setNewAdminFullName('');
      await loadData();
      showToast('Tienda creada exitosamente');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al crear la tienda');
    } finally {
      setCreating(false);
    }
  }

  async function handleCloneStore(store: StoreItem) {
    if (!token) return;
    setCloningId(store.id);
    try {
      const cloned = await apiFetch<{ name: string; slug: string }>(`/api/superadmin/stores/${store.id}/clone`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      });
      await loadData();
      showToast(`Tienda duplicada: ${cloned.name} (/${cloned.slug})`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error al duplicar tienda');
    } finally {
      setCloningId(null);
    }
  }

  async function toggleStoreStatus(store: StoreItem) {
    if (!token) return;
    try {
      await apiFetch(`/api/superadmin/stores/${store.id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: !store.isActive }),
      });
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error al actualizar estado de la tienda');
    }
  }

  async function handleDeleteStore(store: StoreItem) {
    if (!confirm(`¿Estás seguro de eliminar la tienda "${store.name}" y todos sus datos?`)) return;
    if (!token) return;
    try {
      await apiFetch(`/api/superadmin/stores/${store.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      await loadData();
      showToast(`Tienda "${store.name}" eliminada`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error al eliminar tienda');
    }
  }

  function handleManageOperation(storeId: string) {
    setActiveStoreId(storeId);
    router.push('/admin');
  }

  const chartData = useMemo(() => {
    if (!stats?.dailySeries) return [];
    return stats.dailySeries.map((day) => {
      if (selectedChartStore === 'all') {
        return {
          label: day.label,
          revenue: day.revenue,
          orders: day.orders,
        };
      }
      const storeStats = day.byStore[selectedChartStore];
      return {
        label: day.label,
        revenue: storeStats?.revenue ?? 0,
        orders: storeStats?.orders ?? 0,
      };
    });
  }, [stats, selectedChartStore]);

  const filteredStores = stores.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.customDomain && s.customDomain.toLowerCase().includes(searchQuery.toLowerCase()));
    if (statusFilter === 'active') return matchesSearch && s.isActive;
    if (statusFilter === 'suspended') return matchesSearch && !s.isActive;
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-zinc-500 text-sm">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <span>Cargando Panel Superadmin Maestro...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-900 pb-20">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 px-6 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/20">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-zinc-900">
                Superadmin Maestro
              </h1>
              <p className="text-xs text-zinc-500">
                Centro de control multi-tenant · Analítica y White-Label
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden sm:flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Tienda Principal</span>
            </Link>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Crear Nueva Tienda</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-20 right-6 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* KPI Cards with Staggered Entrance & Animated Counters */}
        {stats && (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.08 } },
            }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 16 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
              }}
              className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-[11px] font-semibold uppercase tracking-wider">Ingresos Globales</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 font-display text-3xl font-bold tracking-tight text-zinc-900">
                <AnimatedCounter value={stats.totalRevenue} prefix="$" />
              </div>
              <p className="mt-1.5 text-xs text-emerald-600 font-medium">
                Ticket promedio: ${stats.averageOrderValue.toLocaleString('es-CO')}
              </p>
            </motion.div>

            <motion.div
              variants={{
                hidden: { opacity: 0, y: 16 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
              }}
              className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-[11px] font-semibold uppercase tracking-wider">Tiendas Activas</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <StoreIcon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold tracking-tight text-zinc-900">
                  <AnimatedCounter value={stats.activeStores} />
                </span>
                <span className="text-xs font-medium text-zinc-400">/ {stats.totalStores} totales</span>
              </div>
              <p className="mt-1.5 text-xs text-zinc-500">
                {stats.suspendedStores} suspendidas · {stats.totalAdmins} admins activos
              </p>
            </motion.div>

            <motion.div
              variants={{
                hidden: { opacity: 0, y: 16 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
              }}
              className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-[11px] font-semibold uppercase tracking-wider">Órdenes Globales</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <ShoppingBag className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 font-display text-3xl font-bold tracking-tight text-zinc-900">
                <AnimatedCounter value={stats.totalOrders} />
              </div>
              <p className="mt-1.5 text-xs text-blue-600 font-medium">
                Transacciones multi-tienda últimos 14 días
              </p>
            </motion.div>

            <motion.div
              variants={{
                hidden: { opacity: 0, y: 16 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
              }}
              className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-[11px] font-semibold uppercase tracking-wider">Conversión Pagos</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 font-display text-3xl font-bold tracking-tight text-zinc-900">
                <AnimatedCounter value={stats.conversionRate} decimals={1} suffix="%" />
              </div>
              <p className="mt-1.5 text-xs text-violet-600 font-medium">
                Órdenes aprobadas sobre total creado
              </p>
            </motion.div>
          </motion.div>
        )}

        {/* Interactive Recharts Analytics Section */}
        {stats && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Main 14-day AreaChart */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="lg:col-span-8 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-zinc-900">
                    Evolución de Ventas y Órdenes (14 días)
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Métricas en tiempo real filtrables por tienda
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filtrar gráfico por tienda"
                    value={selectedChartStore}
                    onChange={(e) => setSelectedChartStore(e.target.value)}
                    className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="all">Todas las tiendas</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <div className="relative flex items-center rounded-lg bg-zinc-100 p-0.5 text-xs font-medium">
                    {(['revenue', 'orders'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setChartMetric(m)}
                        className={`relative z-10 px-3 py-1 rounded-md transition-colors ${
                          chartMetric === m ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'
                        }`}
                      >
                        {chartMetric === m && (
                          <motion.span
                            layoutId="chart-metric-pill"
                            transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                            className="absolute inset-0 -z-10 rounded-md bg-white shadow-xs"
                          />
                        )}
                        {m === 'revenue' ? 'Ingresos' : 'Órdenes'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="saasRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E4E7" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#71717A', fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#71717A', fontSize: 11 }}
                      tickFormatter={(v) =>
                        chartMetric === 'revenue'
                          ? `$${Math.round(Number(v) / 1000)}k`
                          : String(v)
                      }
                    />
                    <Tooltip content={<GlassTooltip metric={chartMetric} />} />
                    <Area
                      type="monotone"
                      dataKey={chartMetric}
                      name={chartMetric === 'revenue' ? 'Ingresos' : 'Órdenes'}
                      stroke="#4F46E5"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#saasRevenueGrad)"
                      activeDot={{ r: 5, fill: '#4F46E5', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Store Comparison BarChart */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22 }}
              className="lg:col-span-4 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs space-y-5"
            >
              <div>
                <h2 className="font-display text-base font-bold text-zinc-900">
                  Comparativa por Tienda
                </h2>
                <p className="text-xs text-zinc-500">
                  Ingresos acumulados y ticket promedio
                </p>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.storeComparison}
                    margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E4E7" />
                    <XAxis
                      dataKey="slug"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#71717A', fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#71717A', fontSize: 11 }}
                      tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
                    />
                    <Tooltip content={<GlassTooltip metric="comparison" />} />
                    <Bar dataKey="revenue" name="Ingresos" radius={[8, 8, 0, 0]}>
                      {stats.storeComparison.map((entry) => (
                        <Cell key={entry.storeId} fill={entry.accentColor || '#4F46E5'} />
                      ))}
                    </Bar>
                    <Bar dataKey="avgTicket" name="Ticket Prom." fill="#0F172A" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>
        )}

        {/* Stores Table */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.28 }}
          className="rounded-2xl border border-zinc-200/80 bg-white shadow-xs overflow-hidden"
        >
          <div className="border-b border-zinc-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-zinc-900">
                Tiendas del SaaS ({stores.length})
              </h2>
              <p className="text-xs text-zinc-500">
                Personaliza, duplica plantillas o opera cada tienda al instante
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Buscar tienda o slug..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-white pl-9 pr-4 py-1.5 text-xs focus:border-indigo-600 focus:outline-none w-56"
                />
              </div>

              <div className="relative flex items-center gap-1 bg-zinc-100 p-0.5 rounded-lg text-xs font-medium">
                {(['all', 'active', 'suspended'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`relative z-10 px-3 py-1 rounded-md transition-colors ${
                      statusFilter === status ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'
                    }`}
                  >
                    {statusFilter === status && (
                      <motion.span
                        layoutId="store-filter-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="absolute inset-0 -z-10 rounded-md bg-white shadow-xs"
                      />
                    )}
                    {status === 'all' ? 'Todas' : status === 'active' ? 'Activas' : 'Suspendidas'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                  <th className="px-6 py-3">Tienda / Slug</th>
                  <th className="px-6 py-3">Estado</th>
                  <th className="px-6 py-3">Métricas</th>
                  <th className="px-6 py-3">Ingresos</th>
                  <th className="px-6 py-3 text-right">Acciones Directas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 text-xs">
                {filteredStores.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-zinc-500">
                      No se encontraron tiendas con los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  filteredStores.map((store) => {
                    const logo = sanitizeHttpUrl(store.logoUrl);
                    return (
                      <tr key={store.id} className="hover:bg-zinc-50/60 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            {logo ? (
                              <img
                                src={logo}
                                alt={store.name}
                                className="h-10 w-10 rounded-xl object-contain border border-zinc-200 bg-white p-1"
                              />
                            ) : (
                              <div
                                className="h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-xs"
                                style={{ backgroundColor: store.primaryColor }}
                              >
                                {store.name.charAt(0)}
                              </div>
                            )}
                            <div>
                              <div className="font-display font-bold text-zinc-900 text-sm">{store.name}</div>
                              <div className="text-zinc-500 flex items-center gap-2">
                                <span>
                                  slug: <strong className="text-zinc-700">{store.slug}</strong>
                                </span>
                                {store.customDomain && <span>• {store.customDomain}</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => toggleStoreStatus(store)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              store.isActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                            }`}
                            title="Haz clic para cambiar estado"
                          >
                            {store.isActive ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Activa</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3 w-3" />
                                <span>Suspendida</span>
                              </>
                            )}
                          </button>
                        </td>

                        <td className="px-6 py-4 text-zinc-600">
                          <div className="flex items-center gap-3 tabular-nums">
                            <span>{store.stats.products} prod.</span>
                            <span>•</span>
                            <span>{store.stats.orders} órd.</span>
                            <span>•</span>
                            <span>{store.stats.admins} adm.</span>
                          </div>
                        </td>

                        <td className="px-6 py-4 font-semibold tabular-nums text-zinc-900">
                          ${store.stats.revenue.toLocaleString('es-CO')} {store.currency}
                        </td>

                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/superadmin/tiendas/${store.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                              title="Personalizar Identidad White-Label"
                            >
                              <Palette className="h-3.5 w-3.5" />
                              <span>Personalizar</span>
                            </Link>

                            <button
                              type="button"
                              disabled={cloningId === store.id}
                              onClick={() => handleCloneStore(store)}
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50 transition-colors disabled:opacity-50"
                              title="Duplicar identidad visual, categorías y zonas de envío"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>{cloningId === store.id ? 'Clonando...' : 'Duplicar'}</span>
                            </button>

                            <a
                              href={store.customDomain ? `https://${store.customDomain}` : `/t/${store.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1.5 font-medium text-zinc-700 hover:bg-zinc-200 transition-colors"
                              title="Ver tienda en vivo"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>Ver</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => handleManageOperation(store.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1.5 font-medium text-white hover:bg-zinc-800 transition-colors"
                              title="Gestionar operaciones (pedidos, catálogo)"
                            >
                              <LayoutDashboard className="h-3.5 w-3.5" />
                              <span>Operar</span>
                            </button>

                            {stores.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteStore(store)}
                                className="p-1.5 text-zinc-400 hover:text-red-600 transition-colors"
                                title="Eliminar tienda"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </main>

      {/* Modal: Create New Store with Framer Motion */}
      <AnimatePresence>
        {isCreateOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCreateOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-6 my-8"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
                <div className="flex items-center gap-2">
                  <StoreIcon className="h-5 w-5 text-indigo-600" />
                  <h3 className="font-display text-lg font-bold text-zinc-900">Crear Nueva Tienda (Tenant)</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleCreateStore} className="space-y-6">
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">1. Información Comercial</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Nombre de la Tienda *</label>
                      <input
                        type="text"
                        required
                        placeholder="ej. Bottega Modas"
                        value={newName}
                        onChange={(e) => handleNameChange(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Slug URL (Único) *</label>
                      <input
                        type="text"
                        required
                        placeholder="ej. bottega-modas"
                        value={newSlug}
                        onChange={(e) => setNewSlug(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Dominio Personalizado (Opcional)</label>
                      <input
                        type="text"
                        placeholder="ej. tienda.com"
                        value={newDomain}
                        onChange={(e) => setNewDomain(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Moneda</label>
                      <select
                        value={newCurrency}
                        onChange={(e) => setNewCurrency(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none bg-white"
                      >
                        <option value="COP">COP ($)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="MXN">MXN ($)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-zinc-700">Rubro del Negocio (Atributos Sugeridos)</label>
                      <select
                        value={newBusinessType}
                        onChange={(e) => setNewBusinessType(e.target.value as BusinessType)}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none bg-white"
                      >
                        {BUSINESS_PRESETS.map((preset) => (
                          <option key={preset.id} value={preset.id}>
                            {preset.label} — {preset.description}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">2. Identidad Visual White-Label</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Color Primario</label>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={newPrimaryColor}
                          onChange={(e) => setNewPrimaryColor(e.target.value)}
                          className="h-9 w-12 rounded border border-zinc-200 cursor-pointer p-0.5"
                        />
                        <input
                          type="text"
                          value={newPrimaryColor}
                          onChange={(e) => setNewPrimaryColor(e.target.value)}
                          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Color Secundario</label>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={newSecondaryColor}
                          onChange={(e) => setNewSecondaryColor(e.target.value)}
                          className="h-9 w-12 rounded border border-zinc-200 cursor-pointer p-0.5"
                        />
                        <input
                          type="text"
                          value={newSecondaryColor}
                          onChange={(e) => setNewSecondaryColor(e.target.value)}
                          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Color de Acento</label>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={newAccentColor}
                          onChange={(e) => setNewAccentColor(e.target.value)}
                          className="h-9 w-12 rounded border border-zinc-200 cursor-pointer p-0.5"
                        />
                        <input
                          type="text"
                          value={newAccentColor}
                          onChange={(e) => setNewAccentColor(e.target.value)}
                          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs uppercase"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700">Logotipo de la Tienda</label>
                    <div className="mt-1 flex items-center gap-3">
                      {newLogoUrl ? (
                        <img src={newLogoUrl} alt="Logo preview" className="h-10 w-10 rounded object-contain border border-zinc-200 bg-white p-1" />
                      ) : (
                        <div className="h-10 w-10 rounded border border-dashed border-zinc-300 flex items-center justify-center text-zinc-400">
                          <ImageIcon className="h-5 w-5" />
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        disabled={uploadingLogo}
                        className="text-xs text-zinc-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">3. Administrador Inicial de la Tienda</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Nombre del Admin</label>
                      <div className="mt-1 relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                        <input
                          type="text"
                          placeholder="ej. Carlos Pérez"
                          value={newAdminFullName}
                          onChange={(e) => setNewAdminFullName(e.target.value)}
                          className="w-full rounded-lg border border-zinc-200 pl-9 pr-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Correo del Admin</label>
                      <div className="mt-1 relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                        <input
                          type="email"
                          placeholder="ej. admin@tienda.com"
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          className="w-full rounded-lg border border-zinc-200 pl-9 pr-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-zinc-700">Contraseña Inicial</label>
                      <div className="mt-1 relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                        <input
                          type="text"
                          value={newAdminPassword}
                          onChange={(e) => setNewAdminPassword(e.target.value)}
                          className="w-full rounded-lg border border-zinc-200 pl-9 pr-3 py-2 text-xs focus:border-indigo-600 focus:outline-none font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="rounded-lg border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="rounded-lg bg-indigo-600 px-6 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
                  >
                    {creating ? 'Creando tienda...' : 'Crear Tienda'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
