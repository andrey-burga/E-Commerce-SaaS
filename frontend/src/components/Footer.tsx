'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CreditCard, Instagram, Landmark, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiFetch, formatCurrency, sanitizeHttpUrl } from '@/lib/api';
import { useStoreHref } from '@/lib/store-url';
import { Category } from '@/types/store';

export function Footer() {
  const { config, storeSlug } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const year = new Date().getFullYear();

  const homeHref = useStoreHref('/');
  const productsHref = useStoreHref('/#productos');
  const faqHref = useStoreHref('/#faq');
  const checkoutHref = useStoreHref('/checkout');
  const logoUrl = sanitizeHttpUrl(config.logoUrl);
  const safeInstagram = sanitizeHttpUrl(config.instagramUrl);

  useEffect(() => {
    apiFetch<Category[]>('/api/catalog/categories', {
      headers: { 'x-store-slug': storeSlug },
    })
      .then((cats) => setCategories(cats.slice(0, 6)))
      .catch(() => setCategories([]));
  }, [storeSlug]);

  const threshold = Number(config.freeShippingThreshold ?? 0);

  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand Identity */}
          <div className="space-y-3">
            <Link
              href={homeHref}
              className="inline-flex items-center gap-2 font-display text-base font-bold text-zinc-900"
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={config.storeName}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded object-contain"
                />
              ) : (
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold text-white"
                  style={{ backgroundColor: config.primaryColor || '#0F172A' }}
                >
                  {config.storeName.charAt(0)}
                </span>
              )}
              <span>{config.storeName}</span>
            </Link>
            <p className="text-xs text-zinc-500 leading-relaxed max-w-xs">
              {config.footerText ||
                'Tienda oficial con envíos nacionales y respaldo directo en cada compra.'}
            </p>
            {threshold > 0 && (
              <p className="text-xs font-medium text-zinc-700">
                Envío gratis en pedidos desde{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {formatCurrency(threshold, config.currency)}
                </span>
              </p>
            )}
          </div>

          {/* Column 2: Categories & Navigation */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
              Catálogo
            </h3>
            <ul className="space-y-2 text-xs text-zinc-600">
              <li>
                <Link href={productsHref} className="hover:text-zinc-950 transition-colors">
                  Todos los productos
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link href={productsHref} className="hover:text-zinc-950 transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={faqHref} className="hover:text-zinc-950 transition-colors">
                  Preguntas frecuentes
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Direct Contact */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
              Atención al cliente
            </h3>
            <ul className="space-y-2.5 text-xs text-zinc-600">
              {config.whatsappNumber && (
                <li>
                  <a
                    href={`https://wa.me/${config.whatsappNumber.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-zinc-950 transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-zinc-500" />
                    <span>WhatsApp directo</span>
                  </a>
                </li>
              )}
              {safeInstagram && (
                <li>
                  <a
                    href={safeInstagram}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-zinc-950 transition-colors"
                  >
                    <Instagram className="h-3.5 w-3.5 text-zinc-500" />
                    <span>Instagram oficial</span>
                  </a>
                </li>
              )}
              {config.contactEmail && (
                <li>
                  <a
                    href={`mailto:${config.contactEmail}`}
                    className="inline-flex items-center gap-2 hover:text-zinc-950 transition-colors"
                  >
                    <Mail className="h-3.5 w-3.5 text-zinc-500" />
                    <span className="truncate">{config.contactEmail}</span>
                  </a>
                </li>
              )}
              {!config.whatsappNumber && !safeInstagram && !config.contactEmail && (
                <li className="text-zinc-400">Soporte en línea durante tu compra.</li>
              )}
            </ul>
          </div>

          {/* Column 4: Payment Methods */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
              Pagos aceptados
            </h3>
            <div className="space-y-2 text-xs text-zinc-600">
              {config.activePaymentMethods.includes('MERCADOPAGO') && (
                <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2">
                  <CreditCard className="h-4 w-4 text-zinc-700 shrink-0" />
                  <span className="font-medium text-zinc-800">Mercado Pago</span>
                </div>
              )}
              {config.activePaymentMethods.includes('TRANSFER') && (
                <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2">
                  <Landmark className="h-4 w-4 text-zinc-700 shrink-0" />
                  <span className="font-medium text-zinc-800">Transferencia Bancaria</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 pt-1 text-[11px] text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                <span>Checkout verificado</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-100 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-zinc-500 gap-4">
          <p>
            © {year} {config.storeName}. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-6">
            <Link href={productsHref} className="hover:text-zinc-900 transition-colors">
              Catálogo
            </Link>
            <Link href={checkoutHref} className="hover:text-zinc-900 transition-colors">
              Checkout
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
