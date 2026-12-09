'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { sanitizeHttpUrl } from '@/lib/api';
import { useStoreHref } from '@/lib/store-url';

const BTN_RADIUS_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

export function Navbar() {
  const { config } = useStore();
  const { itemCount, openCart } = useCart();
  const logoUrl = sanitizeHttpUrl(config.logoUrl);
  const btnRadius = BTN_RADIUS_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-lg';

  const homeHref = useStoreHref('/');
  const catalogHref = useStoreHref('/');
  const collectionHref = useStoreHref('/#productos');
  const checkoutHref = useStoreHref('/checkout');

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <Link
          href={homeHref}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight"
          style={{ color: config.primaryColor || '#0F172A' }}
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={config.storeName}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded object-contain"
            />
          ) : (
            <div
              className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold text-white"
              style={{ backgroundColor: config.primaryColor || '#0F172A' }}
            >
              {config.storeName.charAt(0)}
            </div>
          )}
          <span>{config.storeName}</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
          <Link
            href={catalogHref}
            className="whitespace-nowrap shrink-0 hover:text-zinc-950 transition-colors"
          >
            Catálogo
          </Link>
          <Link
            href={collectionHref}
            className="whitespace-nowrap shrink-0 hover:text-zinc-950 transition-colors"
          >
            Colección
          </Link>
          <Link
            href={checkoutHref}
            className="whitespace-nowrap shrink-0 hover:text-zinc-950 transition-colors"
          >
            Finalizar compra
          </Link>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={openCart}
            aria-label="Abrir bolsa de compras"
            className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${btnRadius} px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity`}
            style={{ backgroundColor: config.primaryColor || '#0F172A' }}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Bolsa</span>
            <motion.span
              key={itemCount}
              initial={{ scale: 1.3 }}
              animate={{ scale: 1 }}
              className="font-mono tabular-nums"
            >
              ({itemCount})
            </motion.span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
