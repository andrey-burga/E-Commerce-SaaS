'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminCategoriesPanel } from '@/components/admin/AdminCategoriesPanel';
import { AdminProductsPanel } from '@/components/admin/AdminProductsPanel';
import { useAuth } from '@/context/AuthContext';
import { AdminCategory, AdminProduct, AdminStoreConfig } from '@/types/admin';

export default function AdminCatalogPage() {
  const { authFetch } = useAuth();
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [storeConfig, setStoreConfig] = useState<AdminStoreConfig | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, prods, cfg] = await Promise.all([
        authFetch<AdminCategory[]>('/api/catalog/admin/categories'),
        authFetch<AdminProduct[]>('/api/catalog/admin/products'),
        authFetch<AdminStoreConfig>('/api/config/admin').catch(() => null),
      ]);
      setCategories(cats);
      setProducts(prods);
      setStoreConfig(cfg);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-zinc-900">Catálogo</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Administra categorías, variantes, fichas técnicas e inventario rápido.
          </p>
        </div>

        <div className="inline-flex rounded-md bg-zinc-200/70 p-1">
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`rounded px-4 py-1.5 text-xs font-semibold ${
              tab === 'products' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
            }`}
          >
            Productos
          </button>
          <button
            type="button"
            onClick={() => setTab('categories')}
            className={`rounded px-4 py-1.5 text-xs font-semibold ${
              tab === 'categories' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
            }`}
          >
            Categorías
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-lg bg-zinc-200" />
      ) : tab === 'products' ? (
        <AdminProductsPanel
          products={products}
          categories={categories}
          storeConfig={storeConfig}
          onChanged={() => void loadCatalog()}
        />
      ) : (
        <AdminCategoriesPanel
          categories={categories}
          onChanged={() => void loadCatalog()}
        />
      )}
    </div>
  );
}
