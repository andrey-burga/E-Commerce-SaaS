'use client';

import { ChevronDown, ShoppingBag, Star } from 'lucide-react';
import { sanitizeHttpUrl } from '@/lib/api';
import { resolveFontCssFamily } from '@/lib/themePresets';
import {
  FaqItem,
  HomeSection,
  TestimonialItem,
  TrustBadgeItem,
} from '@/types/store';
import { TrustBadgeVector } from './StorePageBuilderPanel';

interface StoreLivePreviewProps {
  storeName: string;
  logoUrl: string | null;
  heroBannerUrl: string | null;
  announcementText: string | null;
  announcementBgColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: string;
  cardStyle: 'minimal' | 'elevated' | 'editorial';
  borderRadius: 'sharp' | 'rounded' | 'pill';
  currency: string;
  homeSections: HomeSection[];
  previewMode: 'desktop' | 'mobile';
}

export function StoreLivePreview({
  storeName,
  logoUrl,
  heroBannerUrl,
  announcementText,
  announcementBgColor,
  primaryColor,
  accentColor,
  backgroundColor,
  fontFamily,
  cardStyle,
  borderRadius,
  currency,
  homeSections,
  previewMode,
}: StoreLivePreviewProps) {
  const logo = sanitizeHttpUrl(logoUrl);
  const fonts = resolveFontCssFamily(fontFamily);

  const cardRadClass =
    borderRadius === 'sharp'
      ? 'rounded-none'
      : borderRadius === 'pill'
        ? 'rounded-2xl'
        : 'rounded-lg';

  const btnRadClass =
    borderRadius === 'sharp'
      ? 'rounded-none'
      : borderRadius === 'pill'
        ? 'rounded-full'
        : 'rounded-md';

  const cardStyleClass =
    cardStyle === 'minimal'
      ? 'border border-zinc-200/80 shadow-none'
      : cardStyle === 'editorial'
        ? 'border border-zinc-900/15 shadow-sm'
        : 'border border-zinc-200 shadow-md';

  const enabledSections = [...homeSections]
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  return (
    <div
      className="flex flex-col overflow-hidden text-zinc-900"
      style={{
        backgroundColor: backgroundColor || '#FAFAF9',
        fontFamily: fonts.body,
      }}
    >
      {announcementText?.trim() && (
        <div
          className="px-3 py-1 text-center text-[9px] font-medium text-white"
          style={{ backgroundColor: announcementBgColor || primaryColor }}
        >
          {announcementText}
        </div>
      )}

      {/* Mini Store Navbar */}
      <div className="flex items-center justify-between border-b border-zinc-200/80 bg-white/90 px-3.5 py-2 backdrop-blur">
        <div className="flex items-center gap-1.5 min-w-0">
          {logo ? (
            <img src={logo} alt={storeName} className="h-5 w-5 rounded object-contain" />
          ) : (
            <div
              className="flex h-5 w-5 items-center justify-center rounded text-[9px] font-bold text-white"
              style={{ backgroundColor: primaryColor }}
            >
              {storeName.charAt(0)}
            </div>
          )}
          <span
            className="truncate text-[11px] font-bold"
            style={{ color: primaryColor, fontFamily: fonts.display }}
          >
            {storeName}
          </span>
        </div>
        <div
          className={`${btnRadClass} px-2 py-1 text-[9px] font-semibold text-white shrink-0`}
          style={{ backgroundColor: primaryColor }}
        >
          Bolsa (2)
        </div>
      </div>

      {/* Modular Enabled Sections */}
      <div className="divide-y divide-zinc-200/50">
        {enabledSections.map((sec) => {
          if (sec.type === 'hero') {
            const heroImg = sanitizeHttpUrl(sec.settings.imageUrl ?? heroBannerUrl);
            const variant = sec.settings.variant ?? 'centered-overlay';

            if (variant === 'split-editorial' && previewMode === 'desktop') {
              return (
                <div key={sec.id} className="grid grid-cols-12 bg-white">
                  <div className="col-span-7 p-4 flex flex-col justify-center space-y-2">
                    {sec.settings.badge && (
                      <p className="text-[8px] font-semibold uppercase tracking-widest text-zinc-400">
                        {sec.settings.badge}
                      </p>
                    )}
                    <h4
                      className="text-sm font-bold leading-snug text-zinc-900"
                      style={{ fontFamily: fonts.display }}
                    >
                      {sec.settings.title || 'Colección de Autor'}
                    </h4>
                    <p className="text-[9px] text-zinc-600 line-clamp-2">
                      {sec.settings.subtitle}
                    </p>
                    <div className="pt-1 flex gap-1.5">
                      <span
                        className={`${btnRadClass} px-2.5 py-1 text-[9px] font-semibold text-white`}
                        style={{ backgroundColor: primaryColor }}
                      >
                        {sec.settings.primaryCtaLabel || 'Explorar'}
                      </span>
                    </div>
                  </div>
                  <div
                    className="col-span-5 min-h-[110px] bg-zinc-100 bg-cover bg-center flex items-center justify-center text-zinc-300"
                    style={heroImg ? { backgroundImage: `url(${heroImg})` } : undefined}
                  >
                    {!heroImg && <ShoppingBag className="h-6 w-6" />}
                  </div>
                </div>
              );
            }

            if (variant === 'minimal-banner') {
              return (
                <div key={sec.id} className="bg-white px-4 py-5 border-b border-zinc-200">
                  {sec.settings.badge && (
                    <p className="text-[8px] font-semibold uppercase tracking-widest text-zinc-400">
                      {sec.settings.badge}
                    </p>
                  )}
                  <h4
                    className="mt-1 text-sm font-bold leading-snug text-zinc-900"
                    style={{ fontFamily: fonts.display }}
                  >
                    {sec.settings.title}
                  </h4>
                  <p className="mt-1 text-[9px] text-zinc-600 line-clamp-2">
                    {sec.settings.subtitle}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span
                      className={`${btnRadClass} px-2.5 py-1 text-[9px] font-semibold text-white`}
                      style={{ backgroundColor: accentColor }}
                    >
                      {sec.settings.primaryCtaLabel || 'Explorar'}
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={sec.id}
                className="relative px-4 py-6 text-white"
                style={{
                  backgroundColor: primaryColor,
                  backgroundImage: heroImg
                    ? `linear-gradient(120deg, rgba(15,23,42,0.82), rgba(15,23,42,0.55)), url(${heroImg})`
                    : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                {sec.settings.badge && (
                  <p className="text-[8px] font-semibold uppercase tracking-widest text-white/75">
                    {sec.settings.badge}
                  </p>
                )}
                <h4
                  className="mt-1 text-sm font-bold leading-snug"
                  style={{ fontFamily: fonts.display }}
                >
                  {sec.settings.title}
                </h4>
                <p className="mt-1 text-[9px] text-white/80 line-clamp-2">
                  {sec.settings.subtitle}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <span
                    className={`${btnRadClass} px-2.5 py-1 text-[9px] font-semibold text-white`}
                    style={{ backgroundColor: accentColor }}
                  >
                    {sec.settings.primaryCtaLabel || 'Ver catálogo'}
                  </span>
                </div>
              </div>
            );
          }

          if (sec.type === 'trust_badges') {
            const items = ((sec.settings.items as TrustBadgeItem[]) ?? []).slice(0, 4);
            return (
              <div
                key={sec.id}
                className={`grid gap-2 px-3.5 py-3 bg-white ${
                  previewMode === 'desktop' ? 'grid-cols-4' : 'grid-cols-2'
                }`}
              >
                {items.map((tb) => (
                  <div key={tb.id} className="space-y-0.5">
                    <TrustBadgeVector icon={tb.icon} className="h-3.5 w-3.5 text-zinc-700" />
                    <p className="text-[9px] font-semibold text-zinc-900 truncate">{tb.title}</p>
                    <p className="text-[8px] text-zinc-500 line-clamp-1">{tb.description}</p>
                  </div>
                ))}
              </div>
            );
          }

          if (sec.type === 'categories_grid') {
            return (
              <div key={sec.id} className="px-3.5 py-3.5 space-y-2">
                <p
                  className="text-[11px] font-bold text-zinc-900"
                  style={{ fontFamily: fonts.display }}
                >
                  {sec.settings.title || 'Explora por categoría'}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {['Destacados', 'Novedades', 'Esenciales'].map((cat) => (
                    <div
                      key={cat}
                      className={`${cardRadClass} border border-zinc-200 bg-white px-2 py-2 text-center`}
                    >
                      <p className="text-[9px] font-semibold text-zinc-900 truncate">{cat}</p>
                      <p className="text-[8px] font-mono text-zinc-400">12 uds</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          if (sec.type === 'featured_products') {
            const cols =
              previewMode === 'mobile'
                ? 'grid-cols-1'
                : sec.settings.columns === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-3';
            const sampleCount = previewMode === 'mobile' ? 1 : sec.settings.columns === 2 ? 2 : 3;
            return (
              <div key={sec.id} className="px-3.5 py-4 space-y-2">
                <p
                  className="text-[11px] font-bold text-zinc-900"
                  style={{ fontFamily: fonts.display }}
                >
                  {sec.settings.title || 'Colección destacada'}
                </p>
                <div className={`grid gap-2.5 ${cols}`}>
                  {[
                    { name: 'Edición Signature', cat: 'Colección', price: '$149.000' },
                    { name: 'Esencial Pro', cat: 'Destacado', price: '$219.000' },
                    { name: 'Serie Studio', cat: 'Lanzamiento', price: '$189.000' },
                  ]
                    .slice(0, sampleCount)
                    .map((item, idx) => (
                      <div key={idx} className={`bg-white overflow-hidden ${cardRadClass} ${cardStyleClass}`}>
                        <div
                          className={`${
                            cardStyle === 'editorial' ? 'aspect-square' : 'aspect-[4/3]'
                          } bg-zinc-100 flex items-center justify-center text-zinc-300`}
                        >
                          <ShoppingBag className="h-5 w-5" />
                        </div>
                        <div className="p-2 space-y-1">
                          <p className="text-[8px] uppercase text-zinc-400">{item.cat}</p>
                          <p className="text-[10px] font-bold text-zinc-900 truncate">{item.name}</p>
                          <p className="text-[9px] font-mono font-semibold text-zinc-900">
                            {item.price} {currency}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            );
          }

          if (sec.type === 'promo_banner') {
            const promoImg = sanitizeHttpUrl(sec.settings.imageUrl);
            return (
              <div
                key={sec.id}
                className="px-4 py-4 text-white"
                style={{
                  backgroundColor: primaryColor,
                  backgroundImage: promoImg
                    ? `linear-gradient(90deg, rgba(0,0,0,0.75), rgba(0,0,0,0.45)), url(${promoImg})`
                    : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                {sec.settings.badge && (
                  <p className="text-[8px] uppercase tracking-wider text-white/75">
                    {sec.settings.badge}
                  </p>
                )}
                <p className="text-xs font-bold" style={{ fontFamily: fonts.display }}>
                  {sec.settings.title}
                </p>
                <span
                  className={`mt-2 inline-block ${btnRadClass} px-2.5 py-1 text-[8px] font-semibold text-white`}
                  style={{ backgroundColor: accentColor }}
                >
                  {sec.settings.buttonLabel || 'Ver oferta'}
                </span>
              </div>
            );
          }

          if (sec.type === 'testimonials') {
            const items = ((sec.settings.items as TestimonialItem[]) ?? []).slice(0, 2);
            return (
              <div key={sec.id} className="px-3.5 py-3.5 bg-white space-y-2">
                <p
                  className="text-[11px] font-bold text-zinc-900"
                  style={{ fontFamily: fonts.display }}
                >
                  {sec.settings.title || 'Reseñas'}
                </p>
                <div className={`grid gap-2 ${previewMode === 'desktop' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {items.map((rev) => (
                    <div key={rev.id} className={`${cardRadClass} border border-zinc-200 p-2 space-y-1`}>
                      <div className="flex gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating ?? 5 }).map((_, i) => (
                          <Star key={i} className="h-2.5 w-2.5 fill-current" />
                        ))}
                      </div>
                      <p className="text-[9px] text-zinc-600 line-clamp-2">&ldquo;{rev.comment}&rdquo;</p>
                      <p className="text-[8px] font-semibold text-zinc-900">{rev.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          if (sec.type === 'faq_store') {
            const items = ((sec.settings.items as FaqItem[]) ?? []).slice(0, 2);
            return (
              <div key={sec.id} className="px-3.5 py-3.5 space-y-1.5">
                <p
                  className="text-[11px] font-bold text-zinc-900"
                  style={{ fontFamily: fonts.display }}
                >
                  {sec.settings.title || 'Preguntas frecuentes'}
                </p>
                {items.map((faq) => (
                  <div
                    key={faq.id}
                    className="flex items-center justify-between rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-[9px] font-medium text-zinc-800"
                  >
                    <span className="truncate">{faq.question}</span>
                    <ChevronDown className="h-3 w-3 text-zinc-400 shrink-0" />
                  </div>
                ))}
              </div>
            );
          }

          return null;
        })}
      </div>

      {/* Mini Footer */}
      <div className="border-t border-zinc-200 bg-white px-3.5 py-2.5 text-[8px] text-zinc-500 flex items-center justify-between">
        <span className="font-semibold text-zinc-800">{storeName}</span>
        <span>Transferencia · Mercado Pago</span>
      </div>
    </div>
  );
}
