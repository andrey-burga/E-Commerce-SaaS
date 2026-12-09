'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, PartyPopper, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { formatCurrency } from '@/lib/api';
import { formatSelectedOptions } from '@/lib/businessPresets';
import { getStoreBasePath, useStoreHref } from '@/lib/store-url';
import { ProductImage } from './ProductImage';

const BTN_RADIUS_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

export function CartDrawer() {
  const { items, subtotal, isCartOpen, closeCart, updateQuantity, removeItem } = useCart();
  const { config } = useStore();
  const btnRadius = BTN_RADIUS_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-lg';
  const checkoutHref = useStoreHref('/checkout');
  const basePath = getStoreBasePath();

  const buildProductHref = (slug: string) =>
    basePath ? `${basePath}/producto/${slug}` : `/producto/${slug}`;

  const threshold = Number(config.freeShippingThreshold ?? 0);
  const hasThreshold = threshold > 0;
  const remainingForFreeShipping = hasThreshold ? Math.max(0, threshold - subtotal) : 0;
  const shippingProgress = hasThreshold
    ? Math.min(100, Math.round((subtotal / threshold) * 100))
    : 0;

  return (
    <AnimatePresence>
      {isCartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={closeCart}
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Bolsa de compras"
          >
            <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-primary" />
                <h2 className="font-display text-lg font-semibold text-zinc-900">Tu bolsa</h2>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Cerrar bolsa"
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Free Shipping Progress Bar at Top of CartDrawer */}
            {hasThreshold && (
              <div className="border-b border-zinc-200 bg-zinc-50/80 px-6 py-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs text-zinc-700">
                  {remainingForFreeShipping > 0 ? (
                    <>
                      <Truck className="h-4 w-4 shrink-0 text-zinc-600" aria-hidden="true" />
                      <span>
                        Agrega{' '}
                        <strong className="font-mono tabular-nums text-zinc-950">
                          {formatCurrency(remainingForFreeShipping, config.currency)}
                        </strong>{' '}
                        más para desbloquear <strong className="text-zinc-950">Envío Gratis</strong>
                      </span>
                    </>
                  ) : (
                    <>
                      <PartyPopper
                        className="h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span className="font-medium text-emerald-800">
                        ¡Felicidades! Tu pedido tiene <strong>Envío Gratis</strong>
                      </span>
                    </>
                  )}
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${shippingProgress}%` }}
                    transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor:
                        remainingForFreeShipping === 0
                          ? '#059669'
                          : config.accentColor || config.primaryColor || '#2563EB',
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {items.length === 0 ? (
                <div className="py-20 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <p className="text-sm text-zinc-500">
                    Tu bolsa está vacía. Explora el catálogo para agregar productos.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-200">
                  <AnimatePresence initial={false}>
                    {items.map((item) => {
                      const optionsLabel = formatSelectedOptions(item.selectedOptions);
                      return (
                        <motion.li
                          key={item.lineId}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 40 }}
                          transition={{ duration: 0.2 }}
                          className="flex gap-4 py-4"
                        >
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50">
                            <ProductImage src={item.image} alt={item.name} />
                          </div>
                          <div className="flex flex-1 flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <Link
                                  href={buildProductHref(item.slug)}
                                  onClick={closeCart}
                                  className="text-sm font-semibold text-zinc-900 hover:underline"
                                >
                                  {item.name}
                                </Link>
                                {optionsLabel && (
                                  <p className="mt-0.5 text-xs text-zinc-500">{optionsLabel}</p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItem(item.lineId)}
                                aria-label={`Quitar ${item.name}`}
                                className="text-zinc-400 hover:text-red-600 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="flex items-center justify-between pt-2">
                              <div className="inline-flex items-center rounded-md border border-zinc-200">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.lineId, item.quantity - 1)}
                                  aria-label="Disminuir cantidad"
                                  className="px-2.5 py-1 text-zinc-600 hover:bg-zinc-100"
                                >
                                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <span className="px-3 text-xs font-medium tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.lineId, item.quantity + 1)}
                                  disabled={item.quantity >= item.stock}
                                  aria-label="Aumentar cantidad"
                                  className="px-2.5 py-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40"
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                              <span className="text-sm font-semibold tabular-nums text-zinc-900">
                                {formatCurrency(item.price * item.quantity, config.currency)}
                              </span>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-zinc-200 bg-zinc-50/50 px-6 py-5 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-600">Subtotal estimado</span>
                  <span className="text-base font-bold tabular-nums text-zinc-900">
                    {formatCurrency(subtotal, config.currency)}
                  </span>
                </div>
                <Link
                  href={checkoutHref}
                  onClick={closeCart}
                  className={`block w-full ${btnRadius} px-4 py-3 text-center text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity`}
                  style={{ backgroundColor: config.accentColor || '#2563EB' }}
                >
                  Continuar al checkout
                </Link>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
