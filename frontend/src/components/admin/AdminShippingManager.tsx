'use client';

import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AdminShippingZone } from '@/types/admin';
import { AdminShippingCreateForm } from './AdminShippingCreateForm';

interface RowDraft {
  cost: string;
  estimatedDays: string;
  isActive: boolean;
}

export function AdminShippingManager() {
  const { authFetch } = useAuth();
  const [zones, setZones] = useState<AdminShippingZone[]>([]);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadZones = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await authFetch<AdminShippingZone[]>('/api/shipping/admin/zones');
      setZones(data);
      const nextDrafts: Record<string, RowDraft> = {};
      for (const z of data) {
        nextDrafts[z.id] = {
          cost: String(z.cost),
          estimatedDays: z.estimatedDays,
          isActive: z.isActive,
        };
      }
      setDrafts(nextDrafts);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las zonas');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadZones();
  }, [loadZones]);

  async function handleUpdate(id: string) {
    const draft = drafts[id];
    if (!draft) return;
    setSavingId(id);
    setError(null);
    try {
      await authFetch(`/api/shipping/zones/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          cost: Number(draft.cost),
          estimatedDays: draft.estimatedDays.trim(),
          isActive: draft.isActive,
        }),
      });
      await loadZones();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la zona');
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(id: string) {
    setSavingId(id);
    setError(null);
    try {
      await authFetch(`/api/shipping/zones/${id}`, { method: 'DELETE' });
      await loadZones();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la zona');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <AdminShippingCreateForm onCreated={() => void loadZones()} onError={setError} />

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>
      )}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
            <tr>
              <th className="px-4 py-3">Departamento / Ciudad</th>
              <th className="px-4 py-3">Costo</th>
              <th className="px-4 py-3">Tiempo estimado</th>
              <th className="px-4 py-3">Activa</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-zinc-500">
                  Cargando zonas...
                </td>
              </tr>
            ) : (
              zones.map((zone) => {
                const draft = drafts[zone.id] ?? {
                  cost: String(zone.cost),
                  estimatedDays: zone.estimatedDays,
                  isActive: zone.isActive,
                };
                return (
                  <tr key={zone.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 text-xs font-medium text-zinc-900">
                      {zone.department} · {zone.city}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft.cost}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [zone.id]: { ...draft, cost: e.target.value },
                          }))
                        }
                        className="w-28 rounded border border-zinc-200 px-2 py-1 font-mono text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={draft.estimatedDays}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [zone.id]: { ...draft, estimatedDays: e.target.value },
                          }))
                        }
                        className="w-40 rounded border border-zinc-200 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={draft.isActive}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [zone.id]: { ...draft, isActive: e.target.checked },
                          }))
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-right space-x-3">
                      <button
                        type="button"
                        disabled={savingId === zone.id}
                        onClick={() => handleUpdate(zone.id)}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        disabled={savingId === zone.id}
                        onClick={() => handleDelete(zone.id)}
                        aria-label={`Eliminar ${zone.city}`}
                        className="inline-flex text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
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
