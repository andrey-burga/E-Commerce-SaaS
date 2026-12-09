'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { apiFetch, formatCurrency } from '@/lib/api';
import {
  COLOR_SWATCH_MAP,
  isColorAttributeName,
  normalizeVariantList,
} from '@/lib/businessPresets';
import { useStoreHref } from '@/lib/store-url';
import { Product } from '@/types/store';
import { ProductImage } from './ProductImage';

export function ProductDetailView({ slug }: { slug: string }) {
  const { addItem } = useCart();
  const { config } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const homeHref = useStoreHref('/');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    apiFetch<Product>(`/api/catalog/products/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (!active) return;
        setProduct(data);
        setActiveImageIdx(0);
        setQuantity(1);
        setSelectedOptions({});
        setSelectionError(null);
        setFeedback(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Producto no encontrado');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const variants = useMemo(() => normalizeVariantList(product?.variants), [product?.variants]);

  const specEntries = useMemo(() => {
    if (!product?.specs || typeof product.specs !== 'object') return [];
    return Object.entries(product.specs).filter(([k, v]) => k.trim() && String(v).trim());
  }, [product?.specs]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[4/3] animate-pulse rounded-lg bg-zinc-200" />
          <div className="h-72 animate-pulse rounded-lg bg-zinc-200" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <p className="text-base font-medium text-zinc-700">{error ?? 'Producto no disponible'}</p>
        <Link
          href={homeHref}
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const price = Number(product.price);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const hasDiscount = compareAt !== null && compareAt > price;
  const outOfStock = product.stock <= 0;

  function handleOptionSelect(attrName: string, option: string) {
    setSelectedOptions((prev) => ({ ...prev, [attrName]: option }));
    setSelectionError(null);
    setFeedback(null);
  }

  function handleAddToCart() {
    if (!product || outOfStock) return;
    const missing = variants.filter((v) => !selectedOptions[v.name]);
    if (missing.length > 0) {
      setSelectionError(`Selecciona ${missing.map((m) => m.name).join(' y ')} para continuar.`);
      return;
    }

    const result = addItem(
      product,
      quantity,
      variants.length > 0 ? selectedOptions : undefined
    );
    setFeedback(
      result.capped
        ? `Se ajustó al stock máximo disponible (${product.stock}).`
        : 'Producto agregado a tu bolsa.'
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href={homeHref}
        className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Catálogo
      </Link>

      <div className="mt-6 grid items-start gap-10 lg:grid-cols-2">
        <div className="space-y-4 lg:sticky lg:top-24">
          <div className="aspect-[4/3] overflow-hidden rounded-lg border border-zinc-200 bg-white">
            <ProductImage src={product.images[activeImageIdx]} alt={product.name} />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[4/3] overflow-hidden rounded border transition-opacity ${
                    idx === activeImageIdx
                      ? 'border-accent ring-1 ring-accent'
                      : 'border-zinc-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductImage src={imgUrl} alt={`${product.name} ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-zinc-100 pb-5">
            <p className="text-xs font-medium text-zinc-500">{product.category.name}</p>
            <h1 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
              {product.name}
            </h1>
            <div className="flex items-baseline gap-3 pt-2">
              <span className="text-2xl font-bold tabular-nums text-zinc-900">
                {formatCurrency(price, config.currency)}
              </span>
              {hasDiscount && (
                <span className="text-sm tabular-nums text-zinc-400 line-through">
                  {formatCurrency(compareAt, config.currency)}
                </span>
              )}
            </div>
          </div>

          <div className="text-sm text-zinc-600 leading-relaxed whitespace-pre-line">
            {product.description}
          </div>

          {/* Interactive Variant Selectors */}
          {variants.length > 0 && (
            <div className="space-y-4 border-t border-zinc-100 pt-5">
              {variants.map((attr) => {
                const isColor = isColorAttributeName(attr.name);
                const activeVal = selectedOptions[attr.name];

                return (
                  <div key={attr.name} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-900">{attr.name}</span>
                      {activeVal ? (
                        <span className="font-medium text-zinc-600">{activeVal}</span>
                      ) : (
                        <span className="text-zinc-400">Elige una opción</span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {attr.options.map((opt) => {
                        const selected = activeVal === opt;
                        const swatchHex = isColor
                          ? COLOR_SWATCH_MAP[opt.trim().toLowerCase()]
                          : undefined;

                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleOptionSelect(attr.name, opt)}
                            className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                              selected
                                ? 'border-zinc-900 bg-zinc-900 text-white shadow-xs'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                            }`}
                          >
                            {swatchHex && (
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-zinc-300 shrink-0"
                                style={{ backgroundColor: swatchHex }}
                                aria-hidden="true"
                              />
                            )}
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-4 border-t border-zinc-100 pt-5">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Disponibilidad</span>
              <span className="font-semibold tabular-nums text-zinc-900">
                {outOfStock ? 'Agotado' : `${product.stock} unidades disponibles`}
              </span>
            </div>

            {selectionError && (
              <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                {selectionError}
              </p>
            )}

            {!outOfStock && (
              <div className="flex items-center gap-4">
                <div className="inline-flex items-center rounded-md border border-zinc-200">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Disminuir cantidad"
                    className="px-3 py-2.5 text-zinc-600 hover:bg-zinc-100"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    disabled={quantity >= product.stock}
                    aria-label="Aumentar cantidad"
                    className="px-3 py-2.5 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  Agregar al carrito
                </button>
              </div>
            )}

            {outOfStock && (
              <button
                type="button"
                disabled
                className="w-full cursor-not-allowed rounded-md bg-zinc-200 px-6 py-3 text-sm font-semibold text-zinc-500"
              >
                Producto agotado
              </button>
            )}

            {feedback && <p className="text-xs font-medium text-emerald-700">{feedback}</p>}
          </div>

          {/* Technical Specifications Table */}
          {specEntries.length > 0 && (
            <div className="border-t border-zinc-100 pt-5 space-y-3">
              <h2 className="text-xs font-semibold text-zinc-900">Especificaciones</h2>
              <div className="overflow-hidden rounded-md border border-zinc-200">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-zinc-100">
                    {specEntries.map(([key, val]) => (
                      <tr key={key}>
                        <th className="w-2/5 bg-zinc-50 px-3.5 py-2.5 font-medium text-zinc-600">
                          {key}
                        </th>
                        <td className="px-3.5 py-2.5 text-zinc-900">{String(val)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
