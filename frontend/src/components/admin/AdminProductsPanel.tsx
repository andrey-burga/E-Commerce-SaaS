'use client';

import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/api';
import { normalizeVariantList } from '@/lib/businessPresets';
import { AdminCategory, AdminProduct, AdminStoreConfig } from '@/types/admin';
import { AdminProductForm } from './AdminProductForm';

interface AdminProductsPanelProps {
  products: AdminProduct[];
  categories: AdminCategory[];
  storeConfig: AdminStoreConfig | null;
  onChanged: () => void;
}

export function AdminProductsPanel({
  products,
  categories,
  storeConfig,
  onChanged,
}: AdminProductsPanelProps) {
  const { authFetch } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [stockDraft, setStockDraft] = useState('');
  const [savingStockId, setSavingStockId] = useState<string | null>(null);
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

  async function handleSaveStock(productId: string) {
    const parsed = Number(stockDraft);
    if (!Number.isInteger(parsed) || parsed < 0) {
      setError('El stock debe ser un número entero igual o mayor a 0');
      return;
    }
    setError(null);
    setSavingStockId(productId);
    try {
      await authFetch(`/api/catalog/products/${productId}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock: parsed }),
      });
      setEditingStockId(null);
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el stock');
    } finally {
      setSavingStockId(null);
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
          storeConfig={storeConfig}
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
              <th className="px-4 py-3 text-right">Stock rápido</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {products.map((product) => {
              const productVariants = normalizeVariantList(product.variants);
              const isEditingStock = editingStockId === product.id;

              return (
                <tr key={product.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900">{product.name}</p>
                    <p className="font-mono text-xs text-zinc-400">
                      {product.slug}
                      {productVariants.length > 0 && (
                        <span className="ml-2 font-sans text-zinc-500">
                          · {productVariants.map((v) => `${v.name} (${v.options.length})`).join(', ')}
                        </span>
                      )}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-600">{product.category.name}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                    {formatCurrency(product.price)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {isEditingStock ? (
                      <div className="inline-flex items-center justify-end gap-1">
                        <input
                          type="number"
                          min="0"
                          max="100000"
                          aria-label={`Stock de ${product.name}`}
                          value={stockDraft}
                          onChange={(e) => setStockDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleSaveStock(product.id);
                            } else if (e.key === 'Escape') {
                              setEditingStockId(null);
                            }
                          }}
                          className="w-16 rounded border border-zinc-300 px-2 py-1 text-right font-mono text-xs tabular-nums focus:border-accent focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          disabled={savingStockId === product.id}
                          onClick={() => void handleSaveStock(product.id)}
                          aria-label="Guardar stock"
                          className="rounded p-1 text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingStockId(null)}
                          aria-label="Cancelar edición de stock"
                          className="rounded p-1 text-zinc-400 hover:bg-zinc-100"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStockId(product.id);
                          setStockDraft(String(product.stock));
                        }}
                        title="Clic para editar stock rápido"
                        className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums hover:bg-zinc-100 ${
                          product.stock === 0
                            ? 'text-red-600'
                            : product.stock <= 5
                              ? 'text-amber-700'
                              : 'text-zinc-800'
                        }`}
                      >
                        <span>{product.stock}</span>
                        <Pencil className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    <span className={product.isActive ? 'text-emerald-700' : 'text-zinc-400'}>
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
                      onClick={() => void handleDelete(product)}
                      aria-label={`Eliminar ${product.name}`}
                      className="inline-flex text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
