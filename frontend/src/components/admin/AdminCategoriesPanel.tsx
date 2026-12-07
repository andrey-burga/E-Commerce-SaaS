'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AdminCategory } from '@/types/admin';

interface AdminCategoriesPanelProps {
  categories: AdminCategory[];
  onChanged: () => void;
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminCategoriesPanel({ categories, onChanged }: AdminCategoriesPanelProps) {
  const { authFetch } = useAuth();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = { name: name.trim(), slug: slug.trim() || toSlug(name) };
      if (editingId) {
        await authFetch(`/api/catalog/categories/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await authFetch('/api/catalog/categories', {
          method: 'POST',
          body: JSON.stringify({ ...payload, isActive: true }),
        });
      }
      setName('');
      setSlug('');
      setEditingId(null);
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error guardando categoría');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(cat: AdminCategory) {
    setError(null);
    try {
      await authFetch(`/api/catalog/categories/${cat.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !cat.isActive }),
      });
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error actualizando categoría');
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await authFetch(`/api/catalog/categories/${id}`, { method: 'DELETE' });
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar categoría');
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-lg border border-zinc-200 bg-white p-5 sm:grid-cols-4 sm:items-end"
      >
        <div>
          <label className="block text-xs font-medium text-zinc-700">Nombre</label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!editingId) setSlug(toSlug(e.target.value));
            }}
            className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Slug</label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => setSlug(toSlug(e.target.value))}
            className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
          />
        </div>
        <div className="flex gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {editingId ? 'Actualizar categoría' : 'Crear categoría'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
                setSlug('');
              }}
              className="rounded-md border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>
      )}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
            <tr>
              <th className="px-4 py-3">Categoría</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Productos</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {categories.map((cat) => (
              <tr key={cat.id} className="hover:bg-zinc-50">
                <td className="px-4 py-3 font-medium text-zinc-900">{cat.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-500">{cat.slug}</td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums text-zinc-700">
                  {cat._count?.products ?? 0}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleActive(cat)}
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      cat.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-zinc-100 text-zinc-500'
                    }`}
                  >
                    {cat.isActive ? 'Activa' : 'Inactiva'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(cat.id);
                      setName(cat.name);
                      setSlug(cat.slug);
                    }}
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id)}
                    aria-label={`Eliminar ${cat.name}`}
                    className="inline-flex text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
