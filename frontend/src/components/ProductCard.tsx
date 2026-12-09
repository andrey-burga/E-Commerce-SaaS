'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check, Eye, ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { formatCurrency } from '@/lib/api';
import { useStoreHref } from '@/lib/store-url';
import { normalizeVariantList } from '@/lib/businessPresets';
import { Product } from '@/types/store';
import { ProductImage } from './ProductImage';
import { ProductQuickViewModal } from './ProductQuickViewModal';

const CARD_RADIUS_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-xl',
  pill: 'rounded-3xl',
};

const BTN_RADIUS_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { config } = useStore();
  const [justAdded, setJustAdded] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const productHref = useStoreHref(`/producto/${product.slug}`);

  const price = Number(product.price);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const hasDiscount = compareAt !== null && compareAt > price;
  const discountPct = hasDiscount ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const outOfStock = product.stock <= 0;
  const variants = normalizeVariantList(product.variants);
  const hasVariants = variants.length > 0;

  const cardRadius = CARD_RADIUS_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-xl';
  const btnRadius = BTN_RADIUS_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-lg';
  const cardStyle = config.cardStyle ?? 'elevated';

  const cardStyleClass =
    cardStyle === 'minimal'
      ? 'border border-zinc-200/80 bg-white hover:border-zinc-400'
      : cardStyle === 'editorial'
        ? 'border border-zinc-900/15 bg-white shadow-none hover:shadow-xl'
        : 'border border-zinc-200 bg-white shadow-xs hover:shadow-lg';

  function handleQuickAdd() {
    if (outOfStock || hasVariants) return;
    addItem(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  }

  return (
    <>
      <motion.article
        variants={{
          hidden: { opacity: 0, y: 18 },
          visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
        }}
        whileHover={{ y: -4 }}
        transition={{ duration: 0.2 }}
        className={`group flex flex-col overflow-hidden ${cardRadius} ${cardStyleClass} transition-shadow duration-300`}
      >
        <div
          className={`relative block ${cardStyle === 'editorial' ? 'aspect-[4/4]' : 'aspect-[4/3]'} w-full overflow-hidden bg-zinc-100`}
        >
          <Link href={productHref} className="block h-full w-full">
            <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-105">
              <ProductImage src={product.images[0]} alt={product.name} />
            </div>
          </Link>

          {(outOfStock || hasDiscount) && (
            <span
              className={`pointer-events-none absolute left-3 top-3 ${btnRadius} px-2.5 py-1 text-[11px] font-bold shadow-sm backdrop-blur-sm ${
                outOfStock ? 'bg-zinc-900/90 text-white' : 'bg-white/95 text-zinc-900'
              }`}
            >
              {outOfStock ? 'Agotado' : `-${discountPct}%`}
            </span>
          )}

          {/* Touch-friendly Eye Icon Trigger on Mobile / Tablet */}
          <button
            type="button"
            onClick={() => setQuickViewOpen(true)}
            aria-label={`Vista rápida de ${product.name}`}
            className="sm:hidden absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/80 bg-white/90 text-zinc-800 shadow-sm backdrop-blur-sm active:scale-95"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Desktop Hover Quick View Button */}
          <div className="absolute inset-x-3 bottom-3 hidden opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 sm:block">
            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              className={`inline-flex w-full items-center justify-center gap-1.5 ${btnRadius} bg-zinc-900/85 backdrop-blur-md px-3 py-2 text-xs font-semibold text-white shadow-lg hover:bg-zinc-950 transition-colors`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Vista rápida</span>
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {product.category.name}
            </p>
            <Link
              href={productHref}
              className="block font-display text-base font-semibold text-zinc-900 line-clamp-2 hover:text-accent transition-colors"
            >
              {product.name}
            </Link>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 pt-3 border-t border-zinc-100">
            <div className="flex items-baseline gap-2">
              <span className="text-[15px] font-bold tabular-nums text-zinc-900">
                {formatCurrency(price, config.currency)}
              </span>
              {hasDiscount && (
                <span className="text-xs tabular-nums text-zinc-400 line-through">
                  {formatCurrency(compareAt, config.currency)}
                </span>
              )}
            </div>

            {hasVariants && !outOfStock ? (
              <button
                type="button"
                onClick={() => setQuickViewOpen(true)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${btnRadius} px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90`}
                style={{ backgroundColor: config.primaryColor || '#0F172A' }}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Elegir</span>
              </button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                disabled={outOfStock}
                onClick={handleQuickAdd}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${btnRadius} px-3.5 py-2 text-xs font-semibold text-white transition-all disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500`}
                style={
                  outOfStock
                    ? undefined
                    : { backgroundColor: justAdded ? '#059669' : config.primaryColor || '#0F172A' }
                }
              >
                {justAdded ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Agregado</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>{outOfStock ? 'Sin stock' : 'Agregar'}</span>
                  </>
                )}
              </motion.button>
            )}
          </div>
        </div>
      </motion.article>

      <ProductQuickViewModal
        product={product}
        open={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
      />
    </>
  );
}
