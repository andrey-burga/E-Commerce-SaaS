'use client';

import Link from 'next/link';
import { useStore } from '@/context/StoreContext';

export function StoreHero() {
  const { config } = useStore();

  return (
    <section className="bg-primary text-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-2xl space-y-5">
          <p className="text-xs font-medium tracking-wide text-white/75">
            Colección oficial · {config.storeName}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl text-balance">
            Productos seleccionados con envío nacional y pago seguro
          </h1>
          <p className="text-sm text-white/80 sm:text-base leading-relaxed">
            Explora nuestro catálogo disponible en tiempo real y realiza tu pedido en minutos.
          </p>
          <div className="pt-2">
            <Link
              href="#productos"
              className="inline-block rounded-md bg-accent px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
            >
              Ver catálogo
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
