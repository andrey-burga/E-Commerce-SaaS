'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { formatCurrency } from '@/lib/api';
import {
  COLOR_SWATCH_MAP,
  isColorAttributeName,
  normalizeVariantList,
} from '@/lib/businessPresets';
import { useStoreHref } from '@/lib/store-url';
import { Product } from '@/types/store';
import { ProductImage } from './ProductImage';

interface ProductQuickViewModalProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}

const BTN_RADIUS_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

export function ProductQuickViewModal({
  product,
  open,
  onClose,
}: ProductQuickViewModalProps) {
  const { addItem } = useCart();
  const { config } = useStore();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [addedSuccess, setAddedSuccess] = useState(false);

  const productHref = useStoreHref(product ? `/producto/${product.slug}` : '/');
  const btnRadius = BTN_RADIUS_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-lg';

  useEffect(() => {
    if (open && product) {
      setActiveImageIdx(0);
      setQuantity(1);
      setSelectedOptions({});
      setSelectionError(null);
      setAddedSuccess(false);
    }
  }, [open, product]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const variants = useMemo(
    () => normalizeVariantList(product?.variants),
    [product?.variants]
  );

  const specEntries = useMemo(() => {
    if (!product?.specs || typeof product.specs !== 'object') return [];
    return Object.entries(product.specs)
      .filter(([k, v]) => k.trim() && String(v).trim())
      .slice(0, 4);
  }, [product?.specs]);

  if (!product) return null;

  const price = Number(product.price);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const hasDiscount = compareAt !== null && compareAt > price;
  const discountPct = hasDiscount ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const outOfStock = product.stock <= 0;

  function handleOptionSelect(attrName: string, option: string) {
    setSelectedOptions((prev) => ({ ...prev, [attrName]: option }));
    setSelectionError(null);
  }

  function handleAddToCart() {
    if (!product || outOfStock) return;
    const missing = variants.filter((v) => !selectedOptions[v.name]);
    if (missing.length > 0) {
      setSelectionError(
        `Selecciona ${missing.map((m) => m.name).join(' y ')} para continuar.`
      );
      return;
    }

    addItem(
      product,
      quantity,
      variants.length > 0 ? selectedOptions : undefined
    );
    setAddedSuccess(true);
    setTimeout(() => {
      onClose();
    }, 180);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Vista rápida: ${product.name}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista rápida"
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 bg-white/90 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left Gallery */}
              <div className="md:col-span-6 bg-zinc-50 p-5 flex flex-col gap-3 border-b md:border-b-0 md:border-r border-zinc-100">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-zinc-200 bg-white">
                  <ProductImage
                    src={product.images[activeImageIdx]}
                    alt={product.name}
                  />
                  {(outOfStock || hasDiscount) && (
                    <span
                      className={`absolute left-3 top-3 ${btnRadius} px-2.5 py-1 text-[11px] font-bold shadow-xs ${
                        outOfStock
                          ? 'bg-zinc-900 text-white'
                          : 'bg-white/95 text-zinc-900 border border-zinc-200'
                      }`}
                    >
                      {outOfStock ? 'Agotado' : `-${discountPct}%`}
                    </span>
                  )}
                </div>

                {product.images.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {product.images.slice(0, 4).map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        className={`aspect-[4/3] overflow-hidden rounded-lg border transition-all ${
                          idx === activeImageIdx
                            ? 'border-zinc-900 ring-1 ring-zinc-900'
                            : 'border-zinc-200 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <ProductImage
                          src={imgUrl}
                          alt={`${product.name} miniatura ${idx + 1}`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Details & Actions */}
              <div className="md:col-span-6 p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="space-y-1 pr-8">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      {product.category?.name}
                    </p>
                    <h2 className="font-display text-xl font-bold text-zinc-950 leading-snug">
                      {product.name}
                    </h2>
                    <div className="flex flex-wrap items-baseline gap-2.5 pt-1">
                      <span className="text-xl font-bold tabular-nums text-zinc-950">
                        {formatCurrency(price, config.currency)}
                      </span>
                      {hasDiscount && (
                        <>
                          <span className="text-xs tabular-nums text-zinc-400 line-through">
                            {formatCurrency(compareAt, config.currency)}
                          </span>
                          <span className="text-xs font-bold tabular-nums text-emerald-700">
                            Ahorra {discountPct}%
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {product.description && (
                    <p className="text-xs text-zinc-600 leading-relaxed line-clamp-3">
                      {product.description}
                    </p>
                  )}

                  {/* Dynamic Variant Selectors */}
                  {variants.length > 0 && (
                    <div className="space-y-3 border-t border-zinc-100 pt-3">
                      {variants.map((attr) => {
                        const isColor = isColorAttributeName(attr.name);
                        const activeVal = selectedOptions[attr.name];

                        return (
                          <div key={attr.name} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-zinc-900">
                                {attr.name}
                              </span>
                              <span className="text-zinc-500">
                                {activeVal ?? 'Selecciona'}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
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
                                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-all ${
                                      selected
                                        ? 'border-zinc-900 bg-zinc-900 text-white'
                                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                                    }`}
                                  >
                                    {swatchHex && (
                                      <span
                                        className="h-3 w-3 rounded-full border border-zinc-300 shrink-0"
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

                  {/* Summarized Specs */}
                  {specEntries.length > 0 && (
                    <div className="border-t border-zinc-100 pt-3">
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                        Especificaciones clave
                      </p>
                      <div className="overflow-hidden rounded-lg border border-zinc-200">
                        <table className="w-full text-left text-[11px]">
                          <tbody className="divide-y divide-zinc-100">
                            {specEntries.map(([k, v]) => (
                              <tr key={k}>
                                <th className="w-2/5 bg-zinc-50 px-2.5 py-1.5 font-medium text-zinc-600">
                                  {k}
                                </th>
                                <td className="px-2.5 py-1.5 text-zinc-900">
                                  {String(v)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quantity + Add Action */}
                <div className="space-y-3 border-t border-zinc-100 pt-4">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Stock disponible</span>
                    <span className="font-semibold tabular-nums text-zinc-900">
                      {outOfStock ? 'Agotado' : `${product.stock} unidades`}
                    </span>
                  </div>

                  {selectionError && (
                    <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                      {selectionError}
                    </p>
                  )}

                  {!outOfStock ? (
                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center rounded-lg border border-zinc-200">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          aria-label="Disminuir cantidad"
                          className="px-2.5 py-2 text-zinc-600 hover:bg-zinc-100"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(product.stock, q + 1))
                          }
                          disabled={quantity >= product.stock}
                          aria-label="Aumentar cantidad"
                          className="px-2.5 py-2 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className={`flex-1 inline-flex items-center justify-center gap-2 ${btnRadius} px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-95`}
                        style={{
                          backgroundColor: addedSuccess
                            ? '#059669'
                            : config.accentColor || config.primaryColor || '#0F172A',
                        }}
                      >
                        {addedSuccess ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>Agregado</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="h-4 w-4" />
                            <span>Agregar al carrito</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className={`w-full cursor-not-allowed ${btnRadius} bg-zinc-200 px-4 py-2.5 text-xs font-semibold text-zinc-500`}
                    >
                      Sin stock disponible
                    </button>
                  )}

                  <Link
                    href={productHref}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 hover:text-zinc-950 transition-colors"
                  >
                    <span>Ver página completa del producto</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
