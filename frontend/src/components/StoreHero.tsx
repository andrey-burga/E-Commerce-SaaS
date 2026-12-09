'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { sanitizeHttpUrl } from '@/lib/api';
import { getStoreBasePath } from '@/lib/store-url';
import { HomeSection } from '@/types/store';

const RADIUS_BTN_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

function resolveSectionHref(raw: string | undefined, basePath: string): string {
  const val = raw?.trim() || '#productos';
  if (val.startsWith('http://') || val.startsWith('https://')) return val;
  if (val.startsWith('#')) return basePath ? `${basePath}/${val}` : `/${val}`;
  const clean = val.startsWith('/') ? val : `/${val}`;
  return basePath ? `${basePath}${clean}` : clean;
}

export function StoreHero({ section }: { section?: HomeSection }) {
  const { config, storeSlug } = useStore();
  const basePath = getStoreBasePath();
  const btnRadius = RADIUS_BTN_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-lg';

  const variant = section?.settings.variant ?? 'centered-overlay';
  const badge =
    section?.settings.badge?.trim() || `Tienda oficial · ${config.storeName}`;
  const title =
    section?.settings.title?.trim() ||
    config.heroTitle ||
    'Productos seleccionados con envío nacional y pago seguro';
  const subtitle =
    section?.settings.subtitle?.trim() ||
    config.heroSubtitle ||
    'Explora nuestro catálogo disponible en tiempo real y realiza tu pedido en minutos.';
  const heroBanner = sanitizeHttpUrl(
    section?.settings.imageUrl ?? config.heroBannerUrl
  );

  const primaryLabel = section?.settings.primaryCtaLabel?.trim() || 'Ver Catálogo';
  const primaryHref = resolveSectionHref(section?.settings.primaryCtaHref, basePath);
  const secondaryLabel = section?.settings.secondaryCtaLabel?.trim() || '';
  const secondaryHref = resolveSectionHref(
    section?.settings.secondaryCtaHref ?? '#categorias',
    basePath
  );

  // VARIANT 1: SPLIT EDITORIAL (Asymmetric 2-column showcase with matched height)
  if (variant === 'split-editorial') {
    return (
      <section
        key={`${storeSlug}-split`}
        className="border-b border-zinc-200/80 bg-white overflow-hidden"
      >
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center px-4 py-14 sm:px-6 lg:py-20 lg:pr-12 space-y-5">
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="text-xs font-semibold uppercase tracking-widest text-zinc-500"
            >
              {badge}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="font-display font-bold tracking-tight text-zinc-950 text-balance leading-[1.08]"
              style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.4rem)' }}
            >
              {title}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="max-w-lg text-sm sm:text-base text-zinc-600 leading-relaxed"
            >
              {subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14 }}
              className="pt-2 flex flex-wrap items-center gap-3"
            >
              <Link
                href={primaryHref}
                className={`group inline-flex items-center gap-2 ${btnRadius} px-6 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-all active:scale-95`}
                style={{ backgroundColor: config.primaryColor || '#0F172A' }}
              >
                <span>{primaryLabel}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              {secondaryLabel && (
                <Link
                  href={secondaryHref}
                  className={`inline-flex items-center gap-2 ${btnRadius} border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 transition-colors`}
                >
                  <span>{secondaryLabel}</span>
                </Link>
              )}
            </motion.div>
          </div>

          <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-[460px] bg-zinc-100">
            {heroBanner ? (
              <img
                src={heroBanner}
                alt={title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full flex-col items-center justify-center p-10 text-white"
                style={{
                  background: `linear-gradient(135deg, ${config.primaryColor || '#0F172A'} 0%, ${config.secondaryColor || '#334155'} 100%)`,
                }}
              >
                <ShoppingBag className="h-12 w-12 text-white/75" />
                <p className="mt-3 font-display text-lg font-semibold text-white/90">
                  {config.storeName}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // VARIANT 2: MINIMAL BANNER (Architectural typography-first light surface)
  if (variant === 'minimal-banner') {
    return (
      <section
        key={`${storeSlug}-minimal`}
        className="border-b border-zinc-200/80 bg-white"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              {badge}
            </p>
            <h1
              className="font-display font-bold tracking-tight text-zinc-950 text-balance leading-[1.08]"
              style={{ fontSize: 'clamp(2.2rem, 4.5vw, 3.6rem)' }}
            >
              {title}
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-zinc-600 leading-relaxed">
              {subtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href={primaryHref}
                className={`group inline-flex items-center gap-2 ${btnRadius} px-6 py-3 text-sm font-semibold text-white hover:opacity-95 transition-all active:scale-95`}
                style={{ backgroundColor: config.accentColor || config.primaryColor || '#0F172A' }}
              >
                <span>{primaryLabel}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              {secondaryLabel && (
                <Link
                  href={secondaryHref}
                  className={`inline-flex items-center gap-2 ${btnRadius} border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 transition-colors`}
                >
                  <span>{secondaryLabel}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // VARIANT 3: CENTERED OVERLAY (Full-bleed visual hero with contrast scrim)
  return (
    <section
      key={`${storeSlug}-overlay`}
      className="relative overflow-hidden text-white"
      style={{ backgroundColor: config.primaryColor || '#0F172A' }}
    >
      {heroBanner && (
        <motion.div
          initial={{ scale: 1.06, opacity: 0.75 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `linear-gradient(120deg, rgba(15,23,42,0.86) 0%, rgba(15,23,42,0.58) 100%), url(${heroBanner})`,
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
            visible: { transition: { staggerChildren: 0.08 } },
          }}
          className="max-w-2xl space-y-5"
        >
          <motion.p
            variants={{
              hidden: { opacity: 0, y: 10 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
            }}
            className="text-xs font-semibold tracking-widest uppercase text-white/75"
          >
            {badge}
          </motion.p>

          <motion.h1
            variants={{
              hidden: { opacity: 0, y: 16 },
              visible: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
              },
            }}
            className="font-display font-bold tracking-tight text-balance leading-[1.08]"
            style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.6rem)' }}
          >
            {title}
          </motion.h1>

          <motion.p
            variants={{
              hidden: { opacity: 0, y: 14 },
              visible: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
              },
            }}
            className="text-sm text-white/85 sm:text-base leading-relaxed"
          >
            {subtitle}
          </motion.p>

          <motion.div
            variants={{
              hidden: { opacity: 0, y: 10 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
            }}
            className="pt-2 flex flex-wrap items-center gap-3"
          >
            <Link
              href={primaryHref}
              className={`group inline-flex items-center gap-2 ${btnRadius} px-6 py-3 text-sm font-semibold text-white shadow-lg hover:opacity-95 transition-all active:scale-95`}
              style={{ backgroundColor: config.accentColor || '#2563EB' }}
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>

            {secondaryLabel && (
              <Link
                href={secondaryHref}
                className={`inline-flex items-center gap-2 ${btnRadius} border border-white/30 bg-white/10 backdrop-blur-sm px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors`}
              >
                <span>{secondaryLabel}</span>
              </Link>
            )}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
