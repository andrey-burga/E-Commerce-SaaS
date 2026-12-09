'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Power, Ticket, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/api';
import { AdminCoupon } from '@/types/admin';
import { DiscountType } from '@/types/store';

export default function AdminCouponsPage() {
  const { authFetch } = useAuth();
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('PERCENTAGE');
  const [value, setValue] = useState('15');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await authFetch<AdminCoupon[]>('/api/admin/coupons');
      setCoupons(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los cupones');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  function resetForm() {
    setCode('');
    setDiscountType('PERCENTAGE');
    setValue('15');
    setMinOrderAmount('');
    setMaxUses('');
    setExpiresAt('');
    setIsActive(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await authFetch('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          value: Number(value),
          minOrderAmount: minOrderAmount.trim() ? Number(minOrderAmount) : null,
          maxUses: maxUses.trim() ? Number(maxUses) : null,
          expiresAt: expiresAt.trim() ? expiresAt.trim() : null,
          isActive,
        }),
      });
      resetForm();
      setShowForm(false);
      await loadCoupons();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el cupón');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(coupon: AdminCoupon) {
    setTogglingId(coupon.id);
    setError(null);
    try {
      await authFetch(`/api/admin/coupons/${coupon.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      await loadCoupons();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el cupón');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(coupon: AdminCoupon) {
    setError(null);
    try {
      await authFetch(`/api/admin/coupons/${coupon.id}`, { method: 'DELETE' });
      await loadCoupons();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el cupón');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-zinc-900">Cupones de descuento</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Crea códigos promocionales porcentuales o de valor fijo exclusivos para tu tienda.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{showForm ? 'Cerrar formulario' : 'Nuevo cupón'}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5"
        >
          <h2 className="font-display text-base font-semibold text-zinc-900">
            Crear nuevo cupón
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700">Código promocional</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={32}
                placeholder="EJ: VERANO15"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs uppercase focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">Tipo de descuento</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                className="mt-1 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none"
              >
                <option value="PERCENTAGE">Porcentaje (%)</option>
                <option value="FIXED">Valor fijo ($)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                {discountType === 'PERCENTAGE' ? 'Porcentaje (%)' : 'Monto de descuento'}
              </label>
              <input
                type="number"
                required
                min="1"
                max={discountType === 'PERCENTAGE' ? '100' : undefined}
                step="0.01"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Compra mínima (opcional)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Sin mínimo"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Límite de usos (opcional)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="Ilimitado"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Fecha de expiración (opcional)
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-100 pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <span>Cupón activo inmediatamente</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-md border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-accent px-5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {saving ? 'Creando...' : 'Crear cupón'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
            <tr>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Descuento</th>
              <th className="px-4 py-3">Mínimo</th>
              <th className="px-4 py-3">Usos</th>
              <th className="px-4 py-3">Vence</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx}>
                  <td colSpan={7} className="px-4 py-3">
                    <div className="h-5 animate-pulse rounded bg-zinc-100" />
                  </td>
                </tr>
              ))
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <Ticket className="mx-auto h-6 w-6 text-zinc-300" aria-hidden="true" />
                  <p className="mt-2 text-xs text-zinc-500">
                    Aún no tienes cupones creados en esta tienda.
                  </p>
                </td>
              </tr>
            ) : (
              coupons.map((coupon) => {
                const isExpired =
                  coupon.expiresAt !== null && new Date(coupon.expiresAt).getTime() < Date.now();
                const isExhausted =
                  coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses;

                return (
                  <tr key={coupon.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-zinc-900">
                      {coupon.code}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-zinc-800">
                      {coupon.discountType === 'PERCENTAGE'
                        ? `${Number(coupon.value)}%`
                        : formatCurrency(coupon.value)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-zinc-600">
                      {coupon.minOrderAmount ? formatCurrency(coupon.minOrderAmount) : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-zinc-700">
                      {coupon.usedCount} / {coupon.maxUses ?? '∞'}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {coupon.expiresAt ? (
                        <span className={isExpired ? 'text-red-600 font-medium' : ''}>
                          {new Date(coupon.expiresAt).toLocaleDateString('es-CO')}
                          {isExpired ? ' (Expirado)' : ''}
                        </span>
                      ) : (
                        'Sin vencimiento'
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {!coupon.isActive ? (
                        <span className="text-zinc-400">Inactivo</span>
                      ) : isExpired ? (
                        <span className="text-red-600">Expirado</span>
                      ) : isExhausted ? (
                        <span className="text-amber-700">Agotado</span>
                      ) : (
                        <span className="text-emerald-700">Activo</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          disabled={togglingId === coupon.id}
                          onClick={() => void handleToggleActive(coupon)}
                          title={coupon.isActive ? 'Desactivar cupón' : 'Activar cupón'}
                          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 disabled:opacity-40"
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{coupon.isActive ? 'Pausar' : 'Activar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(coupon)}
                          aria-label={`Eliminar cupón ${coupon.code}`}
                          className="text-zinc-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
