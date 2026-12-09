'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { apiFetch, formatCurrency, sanitizeHttpUrl } from '@/lib/api';
import { getStoreBasePath, useStoreHref } from '@/lib/store-url';
import { Product } from '@/types/store';
import { ProductImage } from './ProductImage';

const BTN_RADIUS_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

interface SearchResponse {
  items: Product[];
}

export function Navbar() {
  const { config, storeSlug } = useStore();
  const { itemCount, openCart } = useCart();
  const logoUrl = sanitizeHttpUrl(config.logoUrl);
  const btnRadius = BTN_RADIUS_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-lg';

  const homeHref = useStoreHref('/');
  const productsHref = useStoreHref('/#productos');
  const categoriesHref = useStoreHref('/#categorias');
  const faqHref = useStoreHref('/#faq');
  const checkoutHref = useStoreHref('/checkout');
  const basePath = getStoreBasePath();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 12);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [searchOpen]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!searchOpen || trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    let active = true;
    setSearching(true);
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ search: trimmed, limit: '5', page: '1' });
      apiFetch<SearchResponse>(`/api/catalog/products?${params.toString()}`, {
        headers: { 'x-store-slug': storeSlug },
      })
        .then((res) => {
          if (active) setResults(res.items ?? []);
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, searchOpen, storeSlug]);

  const buildProductHref = (slug: string) =>
    basePath ? `${basePath}/producto/${slug}` : `/producto/${slug}`;

  return (
    <>
      <header
        className={`sticky top-0 z-30 border-b transition-all duration-200 ${
          scrolled
            ? 'border-zinc-200/90 bg-white/85 backdrop-blur-md shadow-xs'
            : 'border-zinc-200/70 bg-white/95 backdrop-blur-sm'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              className="md:hidden rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100"
            >
              <Menu className="h-5 w-5" />
            </button>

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
          </div>

          {/* Zone 2: Concise Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600">
            <Link
              href={productsHref}
              className="whitespace-nowrap shrink-0 hover:text-zinc-950 transition-colors"
            >
              Catálogo
            </Link>
            <Link
              href={categoriesHref}
              className="whitespace-nowrap shrink-0 hover:text-zinc-950 transition-colors"
            >
              Categorías
            </Link>
            <Link
              href={faqHref}
              className="whitespace-nowrap shrink-0 hover:text-zinc-950 transition-colors"
            >
              Preguntas
            </Link>
            <Link
              href={checkoutHref}
              className="whitespace-nowrap shrink-0 hover:text-zinc-950 transition-colors"
            >
              Checkout
            </Link>
          </nav>

          {/* Zone 3: Predictive Search + Cart */}
          <div className="relative flex items-center gap-2.5 shrink-0" ref={searchContainerRef}>
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Buscar productos en la tienda"
              className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${btnRadius} border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 transition-colors`}
            >
              <Search className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span className="hidden sm:inline">Buscar</span>
            </button>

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
                initial={{ scale: 1.25 }}
                animate={{ scale: 1 }}
                className="font-mono tabular-nums"
              >
                ({itemCount})
              </motion.span>
            </motion.button>

            {/* Predictive Search Popover */}
            <AnimatePresence>
              {searchOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 top-full mt-2.5 w-[min(92vw,380px)] rounded-xl border border-zinc-200 bg-white p-3 shadow-2xl z-40"
                >
                  <div className="relative flex items-center">
                    <Search className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-400" />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Buscar por nombre o categoría..."
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Limpiar búsqueda"
                        className="absolute right-2.5 text-zinc-400 hover:text-zinc-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {query.trim().length >= 2 && (
                    <div className="mt-2.5 max-h-80 overflow-y-auto divide-y divide-zinc-100">
                      {searching ? (
                        <p className="py-5 text-center text-xs text-zinc-500">
                          Buscando productos...
                        </p>
                      ) : results.length === 0 ? (
                        <p className="py-5 text-center text-xs text-zinc-500">
                          Sin resultados para &ldquo;{query.trim()}&rdquo;.
                        </p>
                      ) : (
                        results.map((item) => (
                          <Link
                            key={item.id}
                            href={buildProductHref(item.slug)}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center gap-3 py-2.5 px-1.5 rounded-lg hover:bg-zinc-50 transition-colors"
                          >
                            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-md border border-zinc-200 bg-zinc-100">
                              <ProductImage src={item.images[0]} alt={item.name} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-zinc-900">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-zinc-500">{item.category?.name}</p>
                            </div>
                            <span className="text-xs font-bold tabular-nums text-zinc-900 shrink-0">
                              {formatCurrency(Number(item.price), config.currency)}
                            </span>
                          </Link>
                        ))
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] md:hidden"
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-72 flex-col bg-white p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
                <span
                  className="font-display text-base font-bold"
                  style={{ color: config.primaryColor || '#0F172A' }}
                >
                  {config.storeName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Cerrar menú"
                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="mt-5 flex flex-col space-y-1 text-sm font-medium text-zinc-700">
                {[
                  { label: 'Inicio', href: homeHref },
                  { label: 'Catálogo', href: productsHref },
                  { label: 'Categorías', href: categoriesHref },
                  { label: 'Preguntas frecuentes', href: faqHref },
                  { label: 'Finalizar compra', href: checkoutHref },
                ].map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-zinc-50 hover:text-zinc-950 transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
                  </Link>
                ))}
              </nav>

              <div className="mt-auto border-t border-zinc-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCart();
                  }}
                  className={`w-full ${btnRadius} py-2.5 text-xs font-semibold text-white`}
                  style={{ backgroundColor: config.primaryColor || '#0F172A' }}
                >
                  Ver bolsa ({itemCount})
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
