'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { sanitizeHttpUrl } from '@/lib/api';
import { useStoreHref } from '@/lib/store-url';

const RADIUS_BTN_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

export function StoreHero() {
  const { config, storeSlug } = useStore();
  const heroBanner = sanitizeHttpUrl(config.heroBannerUrl);
  const btnRadius = RADIUS_BTN_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-lg';
  const productsHref = useStoreHref('/#productos');

  return (
    <section
      key={storeSlug}
      className="relative overflow-hidden text-white"
      style={{ backgroundColor: config.primaryColor || '#0F172A' }}
    >
      {heroBanner && (
        <motion.div
          initial={{ scale: 1.08, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `linear-gradient(120deg, rgba(15,23,42,0.88) 0%, rgba(15,23,42,0.65) 100%), url(${heroBanner})`,
          }}
        />
      )}

      {!heroBanner && (
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: config.accentColor || '#2563EB' }}
        />
      )}

      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.1 } },
          }}
          className="max-w-2xl space-y-5"
        >
          <motion.p
            variants={{
              hidden: { opacity: 0, y: 12 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
            }}
            className="text-xs font-semibold tracking-widest uppercase text-white/75"
          >
            Tienda oficial · {config.storeName}
          </motion.p>

          <motion.h1
            variants={{
              hidden: { opacity: 0, y: 18 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
            }}
            className="font-display text-3xl font-bold tracking-tight sm:text-5xl text-balance leading-tight"
          >
            {config.heroTitle || 'Productos seleccionados con envío nacional y pago seguro'}
          </motion.h1>

          <motion.p
            variants={{
              hidden: { opacity: 0, y: 16 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
            }}
            className="text-sm text-white/80 sm:text-base leading-relaxed"
          >
            {config.heroSubtitle || 'Explora nuestro catálogo disponible en tiempo real y realiza tu pedido en minutos.'}
          </motion.p>

          <motion.div
            variants={{
              hidden: { opacity: 0, y: 12 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
            }}
            className="pt-3 flex flex-wrap items-center gap-3"
          >
            <Link
              href={productsHref}
              className={`group inline-flex items-center gap-2 ${btnRadius} px-6 py-3 text-sm font-semibold text-white shadow-lg hover:opacity-95 transition-all active:scale-95`}
              style={{ backgroundColor: config.accentColor || '#2563EB' }}
            >
              <span>Ver Catálogo</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
