'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { formatCurrency } from '@/lib/api';
import { Product } from '@/types/store';
import { ProductImage } from './ProductImage';

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const price = Number(product.price);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const hasDiscount = compareAt !== null && compareAt > price;
  const discountPct = hasDiscount ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm">
      <Link
        href={`/producto/${product.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-zinc-100"
      >
        <ProductImage src={product.images[0]} alt={product.name} />
        {(outOfStock || hasDiscount) && (
          <span className="absolute left-3 top-3 bg-white/95 px-2.5 py-1 text-xs font-semibold text-zinc-900 shadow-sm">
            {outOfStock ? 'Agotado' : `-${discountPct}%`}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-zinc-500">{product.category.name}</p>
          <Link
            href={`/producto/${product.slug}`}
            className="block font-display text-base font-semibold text-zinc-900 line-clamp-2 hover:text-accent transition-colors"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 pt-3 border-t border-zinc-100">
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-bold tabular-nums text-zinc-900">
              {formatCurrency(price)}
            </span>
            {hasDiscount && (
              <span className="text-xs tabular-nums text-zinc-400 line-through">
                {formatCurrency(compareAt)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addItem(product, 1)}
            className="whitespace-nowrap shrink-0 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
          >
            {outOfStock ? 'Sin stock' : 'Agregar'}
          </button>
        </div>
      </div>
    </article>
  );
}
