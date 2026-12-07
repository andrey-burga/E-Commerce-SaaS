'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/api';
import { AdminCategory, AdminProduct } from '@/types/admin';
import { AdminProductForm } from './AdminProductForm';

interface AdminProductsPanelProps {
  products: AdminProduct[];
  categories: AdminCategory[];
  onChanged: () => void;
}

export function AdminProductsPanel({
  products,
  categories,
  onChanged,
}: AdminProductsPanelProps) {
  const { authFetch } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(product: AdminProduct) {
    setError(null);
    try {
      await authFetch(`/api/catalog/products/${product.id}`, { method: 'DELETE' });
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el producto');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-xs text-zinc-500">
          Total: <span className="font-mono font-semibold tabular-nums">{products.length}</span> productos
        </p>
        <button
          type="button"
          disabled={categories.length === 0}
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nuevo producto</span>
        </button>
      </div>

      {categories.length === 0 && (
        <p className="rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          Crea al menos una categoría antes de agregar productos.
        </p>
      )}

      {showForm && (
        <AdminProductForm
          categories={categories}
          editingProduct={editing}
          onCancel={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSaved={() => {
            setShowForm(false);
            setEditing(null);
            onChanged();
          }}
        />
      )}

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>
      )}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
            <tr>
              <th className="px-4 py-3">Producto</th>
              <th className="px-4 py-3">Categoría</th>
              <th className="px-4 py-3 text-right">Precio</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {products.map((product) => (
              <tr key={product.id} className="hover:bg-zinc-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-zinc-900">{product.name}</p>
                  <p className="font-mono text-xs text-zinc-400">{product.slug}</p>
                </td>
                <td className="px-4 py-3 text-xs text-zinc-600">{product.category.name}</td>
                <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                  {formatCurrency(product.price)}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                  {product.stock}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      product.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-zinc-100 text-zinc-500'
                    }`}
                  >
                    {product.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(product);
                      setShowForm(true);
                    }}
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(product)}
                    aria-label={`Eliminar ${product.name}`}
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
