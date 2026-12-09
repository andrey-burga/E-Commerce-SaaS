'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Star } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiFetch, sanitizeHttpUrl } from '@/lib/api';
import { getStoreBasePath } from '@/lib/store-url';
import { getDefaultHomeSectionsClient } from '@/lib/themePresets';
import {
  Category,
  FaqItem,
  HomeSection,
  TestimonialItem,
  TrustBadgeItem,
} from '@/types/store';
import { TrustBadgeVector } from '@/components/admin/StorePageBuilderPanel';
import { StoreCatalog } from '@/components/StoreCatalog';
import { StoreHero } from '@/components/StoreHero';

const CARD_RADIUS_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-xl',
  pill: 'rounded-3xl',
};

const BTN_RADIUS_MAP: Record<string, string> = {
  sharp: 'rounded-none',
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

function resolveAnchorHref(raw: string | undefined, basePath: string): string {
  const val = raw?.trim() || '#productos';
  if (val.startsWith('http://') || val.startsWith('https://')) return val;
  if (val.startsWith('#')) return basePath ? `${basePath}/${val}` : `/${val}`;
  const clean = val.startsWith('/') ? val : `/${val}`;
  return basePath ? `${basePath}${clean}` : clean;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function PromoCountdown({ targetDate }: { targetDate: string }) {
  const [remaining, setRemaining] = useState<CountdownParts | null>(null);

  useEffect(() => {
    const endMs = new Date(`${targetDate.slice(0, 10)}T23:59:59`).getTime();
    if (!Number.isFinite(endMs)) {
      setRemaining(null);
      return;
    }

    function update() {
      const diff = endMs - Date.now();
      if (diff <= 0) {
        setRemaining(null);
        return;
      }
      setRemaining({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    }

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  if (!remaining) return null;

  return (
    <div className="flex flex-wrap items-center gap-2.5 pt-1">
      {[
        { label: 'Días', val: remaining.days },
        { label: 'Hrs', val: remaining.hours },
        { label: 'Min', val: remaining.minutes },
        { label: 'Seg', val: remaining.seconds },
      ].map((unit) => (
        <div
          key={unit.label}
          className="min-w-[54px] rounded-lg border border-white/25 bg-black/30 px-2.5 py-1.5 text-center backdrop-blur-sm"
        >
          <span className="block font-mono text-base font-bold tabular-nums text-white">
            {String(unit.val).padStart(2, '0')}
          </span>
          <span className="block text-[10px] uppercase tracking-wider text-white/75">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function StoreModularHome() {
  const { config, storeSlug } = useStore();
  const basePath = getStoreBasePath();

  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  useEffect(() => {
    setActiveCategory('');
    apiFetch<Category[]>('/api/catalog/categories', {
      headers: { 'x-store-slug': storeSlug },
    })
      .then(setCategories)
      .catch(() => setCategories([]));
  }, [storeSlug]);

  const resolvedSections: HomeSection[] =
    Array.isArray(config.homeSections) && config.homeSections.length > 0
      ? config.homeSections
      : getDefaultHomeSectionsClient({
          storeName: config.storeName,
          heroTitle: config.heroTitle,
          heroSubtitle: config.heroSubtitle,
          heroBannerUrl: config.heroBannerUrl,
          themePreset: config.themePreset,
        });

  const enabledSections = [...resolvedSections]
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  const cardRadius = CARD_RADIUS_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-xl';
  const btnRadius = BTN_RADIUS_MAP[config.borderRadius ?? 'rounded'] ?? 'rounded-lg';

  function handleCategoryCardClick(slug: string) {
    setActiveCategory(slug);
    const el = document.getElementById('productos');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <div>
      {enabledSections.map((section) => {
        if (section.type === 'hero') {
          return <StoreHero key={section.id} section={section} />;
        }

        if (section.type === 'trust_badges') {
          const items = ((section.settings.items as TrustBadgeItem[]) ?? []).slice(0, 4);
          if (items.length === 0) return null;

          return (
            <section
              key={section.id}
              className="border-y border-zinc-200/80 bg-white"
            >
              <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-start gap-3.5">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50"
                        style={{ color: config.primaryColor || '#0F172A' }}
                      >
                        <TrustBadgeVector icon={item.icon} className="h-4 w-4" />
                      </div>
                      <div className="space-y-0.5">
                        <h3 className="text-xs font-bold text-zinc-900">{item.title}</h3>
                        <p className="text-xs text-zinc-500 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.type === 'categories_grid') {
          if (categories.length === 0) return null;

          return (
            <section
              key={section.id}
              id="categorias"
              className="mx-auto max-w-6xl px-4 pt-12 pb-4 sm:px-6"
            >
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1">
                  <h2
                    className="font-display font-bold tracking-tight text-zinc-950"
                    style={{ fontSize: 'clamp(1.45rem, 2.4vw, 2rem)' }}
                  >
                    {section.settings.title || 'Explora por categoría'}
                  </h2>
                  {section.settings.subtitle && (
                    <p className="text-sm text-zinc-600">{section.settings.subtitle}</p>
                  )}
                </div>

                {activeCategory && (
                  <button
                    type="button"
                    onClick={() => handleCategoryCardClick('')}
                    className="text-xs font-semibold text-zinc-600 underline hover:text-zinc-950"
                  >
                    Ver todas las categorías
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {categories.map((cat) => {
                  const selected = activeCategory === cat.slug;
                  const count = cat._count?.products ?? 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategoryCardClick(selected ? '' : cat.slug)}
                      className={`group flex items-center justify-between gap-3 ${cardRadius} border p-4 text-left transition-all ${
                        selected
                          ? 'border-zinc-900 bg-zinc-900 text-white shadow-sm'
                          : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold">{cat.name}</p>
                        <p
                          className={`mt-0.5 text-xs tabular-nums ${
                            selected ? 'text-white/75' : 'text-zinc-500'
                          }`}
                        >
                          {count} {count === 1 ? 'producto' : 'productos'}
                        </p>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                          selected ? 'text-white' : 'text-zinc-400'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </section>
          );
        }

        if (section.type === 'featured_products') {
          return (
            <StoreCatalog
              key={section.id}
              title={section.settings.title}
              subtitle={section.settings.subtitle}
              columns={section.settings.columns ?? 3}
              externalCategory={activeCategory}
              onExternalCategoryChange={setActiveCategory}
            />
          );
        }

        if (section.type === 'promo_banner') {
          const promoImg = sanitizeHttpUrl(section.settings.imageUrl);
          const href = resolveAnchorHref(section.settings.buttonHref, basePath);

          return (
            <section key={section.id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
              <div
                className={`relative overflow-hidden ${cardRadius} px-6 py-12 text-white sm:px-12 sm:py-16`}
                style={{
                  backgroundColor: config.primaryColor || '#0F172A',
                  backgroundImage: promoImg
                    ? `linear-gradient(100deg, rgba(15,23,42,0.88) 0%, rgba(15,23,42,0.56) 100%), url(${promoImg})`
                    : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div className="relative max-w-xl space-y-4">
                  {section.settings.badge && (
                    <p className="text-xs font-semibold uppercase tracking-widest text-white/75">
                      {section.settings.badge}
                    </p>
                  )}
                  <h2
                    className="font-display font-bold tracking-tight text-balance leading-tight"
                    style={{ fontSize: 'clamp(1.6rem, 3vw, 2.4rem)' }}
                  >
                    {section.settings.title || 'Edición limitada disponible'}
                  </h2>
                  {section.settings.subtitle && (
                    <p className="text-sm text-white/85 leading-relaxed">
                      {section.settings.subtitle}
                    </p>
                  )}

                  {section.settings.countdownDate && (
                    <PromoCountdown targetDate={section.settings.countdownDate} />
                  )}

                  <div className="pt-2">
                    <Link
                      href={href}
                      className={`inline-flex items-center gap-2 ${btnRadius} px-6 py-3 text-xs font-semibold text-white shadow-md hover:opacity-95 transition-opacity`}
                      style={{ backgroundColor: config.accentColor || '#2563EB' }}
                    >
                      <span>{section.settings.buttonLabel || 'Explorar oferta'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          );
        }

        if (section.type === 'testimonials') {
          const items = (section.settings.items as TestimonialItem[]) ?? [];
          if (items.length === 0) return null;

          return (
            <section
              key={section.id}
              className="border-y border-zinc-200/80 bg-white/80 py-14"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
                <div className="space-y-1.5">
                  <h2
                    className="font-display font-bold tracking-tight text-zinc-950"
                    style={{ fontSize: 'clamp(1.45rem, 2.4vw, 2rem)' }}
                  >
                    {section.settings.title || 'Lo que dicen nuestros clientes'}
                  </h2>
                  {section.settings.subtitle && (
                    <p className="text-sm text-zinc-600">{section.settings.subtitle}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {items.map((rev) => (
                    <article
                      key={rev.id}
                      className={`flex flex-col justify-between ${cardRadius} border border-zinc-200 bg-white p-6 space-y-4`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: rev.rating ?? 5 }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </div>
                        <p className="text-sm text-zinc-700 leading-relaxed">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      </div>
                      <div className="border-t border-zinc-100 pt-3">
                        <p className="text-xs font-bold text-zinc-900">{rev.name}</p>
                        <p className="text-[11px] text-zinc-500">{rev.role}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.type === 'faq_store') {
          const items = (section.settings.items as FaqItem[]) ?? [];
          if (items.length === 0) return null;

          return (
            <section
              key={section.id}
              id="faq"
              className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-8"
            >
              <div className="space-y-1.5 text-center">
                <h2
                  className="font-display font-bold tracking-tight text-zinc-950"
                  style={{ fontSize: 'clamp(1.45rem, 2.4vw, 2rem)' }}
                >
                  {section.settings.title || 'Preguntas frecuentes'}
                </h2>
                {section.settings.subtitle && (
                  <p className="text-sm text-zinc-600">{section.settings.subtitle}</p>
                )}
              </div>

              <div className="space-y-3">
                {items.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className={`${cardRadius} border border-zinc-200 bg-white overflow-hidden`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-zinc-900 hover:bg-zinc-50/70 transition-colors"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="border-t border-zinc-100 px-5 py-4 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                              {faq.answer}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
