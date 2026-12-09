'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Product } from '@/types/store';

export interface CartItem {
  lineId: string;
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string | null;
  stock: number;
  quantity: number;
  selectedOptions?: Record<string, string>;
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    product: Product,
    quantity?: number,
    selectedOptions?: Record<string, string>
  ) => { added: number; capped: boolean };
  updateQuantity: (lineId: string, quantity: number) => void;
  removeItem: (lineId: string) => void;
  clearCart: () => void;
}

const CART_STORAGE_KEY = 'storefront_cart_v1';
const CartContext = createContext<CartContextValue | null>(null);

export function buildCartLineId(
  productId: string,
  selectedOptions?: Record<string, string>
): string {
  if (!selectedOptions) return productId;
  const entries = Object.entries(selectedOptions)
    .filter(([, val]) => Boolean(val))
    .sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0) return productId;
  return `${productId}::${JSON.stringify(Object.fromEntries(entries))}`;
}

function cleanSelectedOptions(
  selectedOptions?: Record<string, string>
): Record<string, string> | undefined {
  if (!selectedOptions) return undefined;
  const entries = Object.entries(selectedOptions).filter(([, val]) => Boolean(val));
  if (entries.length === 0) return undefined;
  return Object.fromEntries(entries);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) {
          setItems(
            parsed
              .filter(
                (item) =>
                  item &&
                  typeof item.productId === 'string' &&
                  item.quantity > 0 &&
                  item.stock > 0
              )
              .map((item) => ({
                ...item,
                lineId: item.lineId || buildCartLineId(item.productId, item.selectedOptions),
              }))
          );
        }
      }
    } catch {
      setItems([]);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [items, hydrated]);

  const addItem = useCallback(
    (product: Product, quantity = 1, selectedOptions?: Record<string, string>) => {
      const unitPrice = Number(product.price);
      const cleanedOptions = cleanSelectedOptions(selectedOptions);
      const lineId = buildCartLineId(product.id, cleanedOptions);
      let added = 0;
      let capped = false;

      setItems((prev) => {
        const totalInCartForProduct = prev
          .filter((item) => item.productId === product.id)
          .reduce((acc, item) => acc + item.quantity, 0);
        const existing = prev.find((item) => item.lineId === lineId);
        const currentLineQty = existing?.quantity ?? 0;
        const remainingStock = Math.max(0, product.stock - (totalInCartForProduct - currentLineQty));
        const nextLineQty = Math.min(remainingStock, currentLineQty + Math.max(1, quantity));

        added = Math.max(0, nextLineQty - currentLineQty);
        capped = currentLineQty + quantity > remainingStock;

        if (nextLineQty <= 0) return prev;
        if (existing) {
          return prev.map((item) =>
            item.lineId === lineId
              ? { ...item, price: unitPrice, stock: product.stock, quantity: nextLineQty }
              : item
          );
        }

        return [
          ...prev,
          {
            lineId,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: unitPrice,
            image: product.images[0] ?? null,
            stock: product.stock,
            quantity: nextLineQty,
            ...(cleanedOptions ? { selectedOptions: cleanedOptions } : {}),
          },
        ];
      });

      setIsCartOpen(true);
      return { added, capped };
    },
    []
  );

  const updateQuantity = useCallback((lineId: string, quantity: number) => {
    setItems((prev) => {
      const target = prev.find((item) => item.lineId === lineId || item.productId === lineId);
      if (!target) return prev;
      const otherLinesQty = prev
        .filter((item) => item.productId === target.productId && item.lineId !== target.lineId)
        .reduce((acc, item) => acc + item.quantity, 0);
      const maxForThisLine = Math.max(0, target.stock - otherLinesQty);

      return prev
        .map((item) => {
          if (item.lineId !== target.lineId) return item;
          const clamped = Math.min(maxForThisLine, Math.max(0, Math.floor(quantity)));
          return { ...item, quantity: clamped };
        })
        .filter((item) => item.quantity > 0);
    });
  }, []);

  const removeItem = useCallback((lineId: string) => {
    setItems((prev) => prev.filter((item) => item.lineId !== lineId && item.productId !== lineId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const subtotal = useMemo(
    () => items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [items]
  );

  const itemCount = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        isCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
