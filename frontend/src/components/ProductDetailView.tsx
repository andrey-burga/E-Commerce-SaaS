'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Landmark,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { apiFetch, formatCurrency, sanitizeHttpUrl } from '@/lib/api';
import {
  COLOR_SWATCH_MAP,
  isColorAttributeName,
  normalizeVariantList,
} from '@/lib/businessPresets';
import { useStoreHref } from '@/lib/store-url';
import { Product } from '@/types/store';
import { ProductCard } from './ProductCard';
import { ProductImage } from './ProductImage';

interface PaginatedProducts {
  items: Product[];
}

const BTN_RADIUS_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

export function ProductDetailView({ slug }: { slug: string }) {
  const { addItem } = useCart();
  const { config, storeSlug, setActiveProductName } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Interactive hover/touch zoom state
  const [isZoomActive, setIsZoomActive] = useState(false);
  const [isTouchZoomed, setIsTouchZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const galleryRef = useRef<HTMLDivElement | null>(null);

  const homeHref = useStoreHref('/');
  const btnRadius = BTN_RADIUS_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-lg';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setRelatedProducts([]);

    apiFetch<Product>(`/api/catalog/products/${encodeURIComponent(slug)}`, {
      headers: { 'x-store-slug': storeSlug },
    })
      .then((data) => {
        if (!active) return;
        setProduct(data);
        setActiveProductName(data.name);
        setActiveImageIdx(0);
        setQuantity(1);
        setSelectedOptions({});
        setSelectionError(null);
        setFeedback(null);
        setIsZoomActive(false);
        setIsTouchZoomed(false);

        // Fetch related products from same category + fallback from store
        const catSlug = data.category?.slug ?? '';
        const query = catSlug
          ? `/api/catalog/products?category=${encodeURIComponent(catSlug)}&limit=6`
          : `/api/catalog/products?limit=6`;

        apiFetch<PaginatedProducts>(query, {
          headers: { 'x-store-slug': storeSlug },
        })
          .then(async (catRes) => {
            if (!active) return;
            const filtered = (catRes.items ?? []).filter((p) => p.id !== data.id);
            if (filtered.length >= 4 || !catSlug) {
              setRelatedProducts(filtered.slice(0, 4));
              return;
            }
            // Top up with general store products if category has fewer than 4
            try {
              const allRes = await apiFetch<PaginatedProducts>('/api/catalog/products?limit=6', {
                headers: { 'x-store-slug': storeSlug },
              });
              if (!active) return;
              const seen = new Set<string>([data.id, ...filtered.map((p) => p.id)]);
              const combined = [...filtered];
              for (const item of allRes.items ?? []) {
                if (!seen.has(item.id)) {
                  seen.add(item.id);
                  combined.push(item);
                }
                if (combined.length >= 4) break;
              }
              setRelatedProducts(combined.slice(0, 4));
            } catch {
              setRelatedProducts(filtered.slice(0, 4));
            }
          })
          .catch(() => {
            if (active) setRelatedProducts([]);
          });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setActiveProductName(null);
        setError(err instanceof Error ? err.message : 'Producto no encontrado');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      setActiveProductName(null);
    };
  }, [slug, storeSlug, setActiveProductName]);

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
          <div className="h-80 animate-pulse rounded-lg bg-zinc-200" />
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
  const discountPct = hasDiscount ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  const freeThreshold = Number(config.freeShippingThreshold ?? 0);
  const activeSafeUrl = sanitizeHttpUrl(product.images[activeImageIdx]);
  const zoomed = isZoomActive || isTouchZoomed;

  function updateZoomCoordinates(clientX: number, clientY: number) {
    const rect = galleryRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  }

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

  function handlePrevImage() {
    if (!product || product.images.length <= 1) return;
    setActiveImageIdx((idx) => (idx - 1 + product.images.length) % product.images.length);
  }

  function handleNextImage() {
    if (!product || product.images.length <= 1) return;
    setActiveImageIdx((idx) => (idx + 1) % product.images.length);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-16">
      <div>
        <Link
          href={homeHref}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al catálogo
        </Link>

        <div className="mt-6 grid items-start gap-10 lg:grid-cols-2">
          {/* Interactive Gallery with Hover Lens & Touch Zoom */}
          <div className="space-y-4 lg:sticky lg:top-24">
            <div
              ref={galleryRef}
              onMouseEnter={() => activeSafeUrl && setIsZoomActive(true)}
              onMouseLeave={() => setIsZoomActive(false)}
              onMouseMove={(e) => {
                if (activeSafeUrl) updateZoomCoordinates(e.clientX, e.clientY);
              }}
              onTouchMove={(e) => {
                if (isTouchZoomed && e.touches[0]) {
                  updateZoomCoordinates(e.touches[0].clientX, e.touches[0].clientY);
                }
              }}
              className={`relative aspect-[4/3] overflow-hidden rounded-xl border border-zinc-200 bg-white select-none ${
                activeSafeUrl ? (zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in') : ''
              }`}
            >
              <div
                className="h-full w-full transition-transform duration-200 ease-out"
                style={{
                  transform: zoomed && activeSafeUrl ? 'scale(1.75)' : 'scale(1)',
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                }}
              >
                <ProductImage src={product.images[activeImageIdx]} alt={product.name} />
              </div>

              {(outOfStock || hasDiscount) && (
                <span
                  className={`pointer-events-none absolute left-3 top-3 ${btnRadius} px-2.5 py-1 text-xs font-bold shadow-xs ${
                    outOfStock
                      ? 'bg-zinc-900 text-white'
                      : 'border border-zinc-200 bg-white/95 text-zinc-900'
                  }`}
                >
                  {outOfStock ? 'Agotado' : `-${discountPct}%`}
                </span>
              )}

              {activeSafeUrl && (
                <button
                  type="button"
                  onClick={() => setIsTouchZoomed((z) => !z)}
                  aria-label={isTouchZoomed ? 'Alejar imagen' : 'Hacer zoom a la imagen'}
                  className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 shadow-xs backdrop-blur-sm hover:bg-white"
                >
                  {zoomed ? (
                    <>
                      <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Zoom activo</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Lupa</span>
                    </>
                  )}
                </button>
              )}

              {product.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Imagen anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 bg-white/90 text-zinc-700 shadow-xs hover:bg-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Imagen siguiente"
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 bg-white/90 text-zinc-700 shadow-xs hover:bg-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {product.images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveImageIdx(idx);
                      setIsTouchZoomed(false);
                    }}
                    className={`aspect-[4/3] overflow-hidden rounded-lg border transition-all ${
                      idx === activeImageIdx
                        ? 'border-zinc-900 ring-1 ring-zinc-900 opacity-100'
                        : 'border-zinc-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ProductImage src={imgUrl} alt={`${product.name} ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Info & Conversion Panel */}
          <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8 space-y-6">
            <div className="space-y-2 border-b border-zinc-100 pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {product.category.name}
                </p>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    outOfStock
                      ? 'text-red-600'
                      : lowStock
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {outOfStock
                    ? 'Sin stock'
                    : lowStock
                      ? `Últimas ${product.stock} unidades`
                      : `En stock · ${product.stock} disponibles`}
                </span>
              </div>

              <h1 className="font-display text-2xl font-bold text-zinc-950 sm:text-3xl leading-tight">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-3 pt-2">
                <span className="text-2xl font-bold tabular-nums text-zinc-950">
                  {formatCurrency(price, config.currency)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-sm tabular-nums text-zinc-400 line-through">
                      {formatCurrency(compareAt, config.currency)}
                    </span>
                    <span className="text-xs font-bold tabular-nums text-emerald-700">
                      -{discountPct}% descuento
                    </span>
                  </>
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
              {selectionError && (
                <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                  {selectionError}
                </p>
              )}

              {!outOfStock && (
                <div className="flex items-center gap-4">
                  <div className="inline-flex items-center rounded-lg border border-zinc-200">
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
                    className={`flex-1 inline-flex items-center justify-center gap-2 ${btnRadius} px-6 py-3 text-sm font-semibold text-white hover:opacity-95 transition-opacity`}
                    style={{
                      backgroundColor: config.accentColor || config.primaryColor || '#0F172A',
                    }}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span>Agregar al carrito</span>
                  </button>
                </div>
              )}

              {outOfStock && (
                <button
                  type="button"
                  disabled
                  className={`w-full cursor-not-allowed ${btnRadius} bg-zinc-200 px-6 py-3 text-sm font-semibold text-zinc-500`}
                >
                  Producto agotado
                </button>
              )}

              {feedback && <p className="text-xs font-medium text-emerald-700">{feedback}</p>}
            </div>

            {/* Store Payment & Shipping Trust Box */}
            <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 space-y-2.5">
              <p className="text-xs font-semibold text-zinc-900">
                Medios de pago y envío en {config.storeName}
              </p>
              <div className="space-y-1.5 text-xs text-zinc-600">
                {config.activePaymentMethods.includes('MERCADOPAGO') && (
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-3.5 w-3.5 shrink-0 text-zinc-700" aria-hidden="true" />
                    <span>
                      Mercado Pago · Tarjetas de crédito, débito y cuotas (desde{' '}
                      <strong className="font-mono tabular-nums text-zinc-900">
                        {formatCurrency(Math.ceil(price / 3), config.currency)}
                      </strong>
                      /mes en 3 cuotas)
                    </span>
                  </div>
                )}
                {config.activePaymentMethods.includes('TRANSFER') && (
                  <div className="flex items-center gap-2">
                    <Landmark className="h-3.5 w-3.5 shrink-0 text-zinc-700" aria-hidden="true" />
                    <span>Transferencia bancaria directa con validación de comprobante</span>
                  </div>
                )}
                {freeThreshold > 0 && (
                  <div className="flex items-center gap-2">
                    <Truck className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                    <span>
                      Envío gratis en pedidos desde{' '}
                      <strong className="font-mono tabular-nums text-zinc-900">
                        {formatCurrency(freeThreshold, config.currency)}
                      </strong>
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-zinc-700" aria-hidden="true" />
                  <span>Compra protegida y seguimiento de pedido en línea</span>
                </div>
              </div>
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

      {/* Related Products Section ("También te puede interesar") */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-zinc-200 pt-12 space-y-6">
          <div className="space-y-1">
            <h2
              className="font-display font-bold tracking-tight text-zinc-950"
              style={{ fontSize: 'clamp(1.35rem, 2.2vw, 1.85rem)' }}
            >
              También te puede interesar
            </h2>
            <p className="text-sm text-zinc-600">
              Selección relacionada disponible en {config.storeName}.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
