'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiFetch } from '@/lib/api';
import { Category, Product } from '@/types/store';
import { ProductCard } from './ProductCard';

interface PaginatedProducts {
  items: Product[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

interface StoreCatalogProps {
  title?: string;
  subtitle?: string;
  columns?: number;
  externalCategory?: string;
  onExternalCategoryChange?: (slug: string) => void;
}

export function StoreCatalog({
  title,
  subtitle,
  columns = 3,
  externalCategory,
  onExternalCategoryChange,
}: StoreCatalogProps) {
  const { storeSlug } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [internalCategory, setInternalCategory] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedCategory =
    externalCategory !== undefined ? externalCategory : internalCategory;

  function handleSelectCategory(slug: string) {
    if (onExternalCategoryChange) {
      onExternalCategoryChange(slug);
    } else {
      setInternalCategory(slug);
    }
    setPage(1);
  }

  useEffect(() => {
    setInternalCategory('');
    setPage(1);
  }, [storeSlug]);

  useEffect(() => {
    if (externalCategory !== undefined) {
      setPage(1);
    }
  }, [externalCategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    apiFetch<Category[]>('/api/catalog/categories', {
      headers: { 'x-store-slug': storeSlug },
    })
      .then(setCategories)
      .catch(() => setCategories([]));
  }, [storeSlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const limit = columns === 4 ? '12' : columns === 2 ? '8' : '9';
    const params = new URLSearchParams({
      page: String(page),
      limit,
      sort,
    });
    if (selectedCategory) params.set('category', selectedCategory);
    if (debouncedSearch) params.set('search', debouncedSearch);

    apiFetch<PaginatedProducts>(`/api/catalog/products?${params.toString()}`, {
      headers: { 'x-store-slug': storeSlug },
    })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setTotalPages(res.pagination.totalPages);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, debouncedSearch, sort, page, storeSlug, columns]);

  const gridColsClass =
    columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : columns === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section id="productos" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      {(title || subtitle) && (
        <div className="mb-6 space-y-1.5">
          {title && (
            <h2
              className="font-display font-bold tracking-tight text-zinc-950"
              style={{ fontSize: 'clamp(1.5rem, 2.5vw, 2.1rem)' }}
            >
              {title}
            </h2>
          )}
          {subtitle && <p className="text-sm text-zinc-600">{subtitle}</p>}
        </div>
      )}

      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar productos..."
            aria-label="Buscar productos"
            className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => handleSelectCategory('')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === ''
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Todos
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.slug)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat.slug
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as 'newest' | 'price_asc' | 'price_desc');
              setPage(1);
            }}
            aria-label="Ordenar productos"
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 focus:border-accent focus:outline-none"
          >
            <option value="newest">Más recientes</option>
            <option value="price_asc">Menor precio</option>
            <option value="price_desc">Mayor precio</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-8 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className={`mt-8 grid gap-6 ${gridColsClass}`}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-xl border border-zinc-200 bg-zinc-100"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-12 rounded-xl border border-zinc-200 bg-white py-16 text-center text-sm text-zinc-500">
          No encontramos productos que coincidan con tu búsqueda.
        </div>
      ) : (
        <>
          <motion.div
            key={`${storeSlug}-${selectedCategory}-${page}-${sort}-${columns}`}
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.05 } },
            }}
            className={`mt-8 grid gap-6 ${gridColsClass}`}
          >
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </motion.div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="text-xs font-medium tabular-nums text-zinc-600">
                Página {page} de {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
