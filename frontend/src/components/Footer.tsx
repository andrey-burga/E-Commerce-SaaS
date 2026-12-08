'use client';

import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { MessageCircle, Instagram, Mail } from 'lucide-react';

export function Footer() {
  const { config } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1">
            <span className="font-display text-base font-bold text-zinc-900">{config.storeName}</span>
            <p className="text-xs text-zinc-500 max-w-sm">
              {config.footerText || 'Plataforma de comercio electrónico segura y confiable con pagos y envíos optimizados.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-zinc-600">
            {config.whatsappNumber && (
              <a
                href={`https://wa.me/${config.whatsappNumber.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 px-3 py-1.5 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Soporte</span>
              </a>
            )}

            {config.instagramUrl && (
              <a
                href={config.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-full bg-pink-50 text-pink-700 px-3 py-1.5 border border-pink-200 hover:bg-pink-100 transition-colors"
              >
                <Instagram className="h-4 w-4" />
                <span>Instagram</span>
              </a>
            )}

            {config.contactEmail && (
              <a
                href={`mailto:${config.contactEmail}`}
                className="flex items-center gap-1.5 rounded-full bg-zinc-100 text-zinc-700 px-3 py-1.5 hover:bg-zinc-200 transition-colors"
              >
                <Mail className="h-4 w-4" />
                <span>{config.contactEmail}</span>
              </a>
            )}
          </div>
        </div>

        <div className="border-t border-zinc-100 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-zinc-500 gap-4">
          <p>© {year} {config.storeName}. Todos los derechos reservados.</p>
          <div className="flex items-center gap-6">
            <Link href="/" className="hover:text-primary transition-colors">
              Catálogo
            </Link>
            <Link href="/checkout" className="hover:text-primary transition-colors">
              Checkout
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
