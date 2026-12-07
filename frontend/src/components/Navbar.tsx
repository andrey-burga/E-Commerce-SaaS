'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { sanitizeHttpUrl } from '@/lib/api';

export function Navbar() {
  const { config } = useStore();
  const { itemCount, openCart } = useCart();
  const logoUrl = sanitizeHttpUrl(config.logoUrl);

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight text-primary"
        >
          {logoUrl && (
            <img
              src={logoUrl}
              alt={config.storeName}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded object-contain"
            />
          )}
          <span>{config.storeName}</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
          <Link
            href="/"
            className="whitespace-nowrap shrink-0 hover:text-primary hover:underline underline-offset-4 transition-colors"
          >
            Catálogo
          </Link>
          <Link
            href="/#productos"
            className="whitespace-nowrap shrink-0 hover:text-primary hover:underline underline-offset-4 transition-colors"
          >
            Colección
          </Link>
          <Link
            href="/checkout"
            className="whitespace-nowrap shrink-0 hover:text-primary hover:underline underline-offset-4 transition-colors"
          >
            Finalizar compra
          </Link>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openCart}
            aria-label="Abrir bolsa de compras"
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Bolsa</span>
            <span className="font-mono tabular-nums">({itemCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
