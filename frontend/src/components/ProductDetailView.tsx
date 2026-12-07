'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { apiFetch, formatCurrency } from '@/lib/api';
import { Product } from '@/types/store';
import { ProductImage } from './ProductImage';

export function ProductDetailView({ slug }: { slug: string }) {
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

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
        <Link href="/" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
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

  function handleAddToCart() {
    if (!product || outOfStock) return;
    const result = addItem(product, quantity);
    setFeedback(
      result.capped
        ? `Se ajustó al stock máximo disponible (${product.stock}).`
        : 'Producto agregado a tu bolsa.'
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link href="/" className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-primary">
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
                {formatCurrency(price)}
              </span>
              {hasDiscount && (
                <span className="text-sm tabular-nums text-zinc-400 line-through">
                  {formatCurrency(compareAt)}
                </span>
              )}
            </div>
          </div>

          <div className="text-sm text-zinc-600 leading-relaxed whitespace-pre-line">
            {product.description}
          </div>

          <div className="space-y-4 border-t border-zinc-100 pt-5">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Disponibilidad</span>
              <span className="font-semibold tabular-nums text-zinc-900">
                {outOfStock ? 'Agotado' : `${product.stock} unidades disponibles`}
              </span>
            </div>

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

            {feedback && <p className="text-xs font-medium text-secondary">{feedback}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
