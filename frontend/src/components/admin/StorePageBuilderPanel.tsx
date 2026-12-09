'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  ChevronDown,
  ChevronRight,
  Clock,
  Headphones,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import { sanitizeHttpUrl } from '@/lib/api';
import {
  getDefaultHomeSectionsClient,
  SECTION_TYPE_LABELS,
  THEME_AESTHETIC_PRESETS,
} from '@/lib/themePresets';
import {
  FaqItem,
  HeroVariant,
  HomeSection,
  TestimonialItem,
  ThemePresetId,
  TrustBadgeItem,
} from '@/types/store';

export interface PageBuilderDesignState {
  storeName: string;
  themePreset: ThemePresetId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  announcementBgColor: string;
  fontFamily: string;
  cardStyle: 'minimal' | 'elevated' | 'editorial';
  borderRadius: 'sharp' | 'rounded' | 'pill';
  freeShippingThreshold: number | null;
  heroTitle: string | null;
  heroSubtitle: string | null;
  heroBannerUrl: string | null;
  homeSections: HomeSection[];
}

interface StorePageBuilderPanelProps {
  value: PageBuilderDesignState;
  onChange: (patch: Partial<PageBuilderDesignState>) => void;
  onUploadImage: (file: File) => Promise<string | null>;
}

const HERO_VARIANTS: Array<{ id: HeroVariant; label: string; desc: string }> = [
  {
    id: 'centered-overlay',
    label: 'Centrado Overlay',
    desc: 'Imagen panorámica con velo oscuro y foco central.',
  },
  {
    id: 'split-editorial',
    label: 'Split Editorial',
    desc: 'Columna tipográfica izquierda + fotografía derecha.',
  },
  {
    id: 'minimal-banner',
    label: 'Banner Minimal',
    desc: 'Superficie arquitectónica clara y limpia.',
  },
];

export function StorePageBuilderPanel({
  value,
  onChange,
  onUploadImage,
}: StorePageBuilderPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(
    value.homeSections[0]?.id ?? null
  );
  const [uploadingSectionId, setUploadingSectionId] = useState<string | null>(null);

  const sortedSections = [...value.homeSections].sort((a, b) => a.order - b.order);

  function applyThemePreset(presetId: ThemePresetId) {
    const preset = THEME_AESTHETIC_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    const updatedSections = sortedSections.map((sec) =>
      sec.type === 'hero'
        ? { ...sec, settings: { ...sec.settings, variant: preset.heroVariant } }
        : sec
    );

    onChange({
      themePreset: preset.id,
      primaryColor: preset.primaryColor,
      secondaryColor: preset.secondaryColor,
      accentColor: preset.accentColor,
      backgroundColor: preset.backgroundColor,
      announcementBgColor: preset.announcementBgColor,
      fontFamily: preset.displayFont,
      cardStyle: preset.cardStyle,
      borderRadius: preset.borderRadius,
      homeSections: updatedSections,
    });
  }

  function moveSection(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedSections.length) return;
    const next = [...sortedSections];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    onChange({
      homeSections: next.map((sec, idx) => ({ ...sec, order: idx })),
    });
  }

  function toggleSectionEnabled(id: string) {
    onChange({
      homeSections: sortedSections.map((sec) =>
        sec.id === id ? { ...sec, enabled: !sec.enabled } : sec
      ),
    });
  }

  function updateSectionSettings(
    id: string,
    patch: Partial<HomeSection['settings']>
  ) {
    onChange({
      homeSections: sortedSections.map((sec) =>
        sec.id === id
          ? { ...sec, settings: { ...sec.settings, ...patch } }
          : sec
      ),
    });
  }

  async function handleSectionImageUpload(
    sectionId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSectionId(sectionId);
    try {
      const url = await onUploadImage(file);
      if (url) {
        updateSectionSettings(sectionId, { imageUrl: url });
        const target = sortedSections.find((s) => s.id === sectionId);
        if (target?.type === 'hero') {
          onChange({ heroBannerUrl: url });
        }
      }
    } finally {
      setUploadingSectionId(null);
      e.target.value = '';
    }
  }

  function handleResetDefaultSections() {
    const defaults = getDefaultHomeSectionsClient({
      storeName: value.storeName,
      heroTitle: value.heroTitle,
      heroSubtitle: value.heroSubtitle,
      heroBannerUrl: value.heroBannerUrl,
      themePreset: value.themePreset,
    });
    onChange({ homeSections: defaults });
    setExpandedId(defaults[0]?.id ?? null);
  }

  return (
    <div className="space-y-6">
      {/* 1-Click Aesthetic Theme Presets */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-zinc-900">
            Estudio de Temas Estéticos (1-Clic)
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Aplica una dirección artística completa de tipografía, paleta, tarjetas y estilo de portada.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {THEME_AESTHETIC_PRESETS.map((preset) => {
            const active = value.themePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyThemePreset(preset.id)}
                className={`rounded-xl border p-4 text-left transition-all ${
                  active
                    ? 'border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900'
                    : 'border-zinc-200 bg-white hover:border-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-zinc-900">
                    {preset.name}
                  </span>
                  <div className="flex items-center gap-1">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-zinc-200"
                      style={{ backgroundColor: preset.primaryColor }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-zinc-200"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-zinc-200"
                      style={{ backgroundColor: preset.backgroundColor }}
                    />
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
                  {preset.subtitle}
                </p>
                <div className="mt-2.5 flex items-center gap-2 text-[11px] font-medium text-zinc-500">
                  <span>{preset.displayFont}</span>
                  <span>·</span>
                  <span>{preset.cardStyle}</span>
                  {active && (
                    <>
                      <span>·</span>
                      <span className="font-semibold text-zinc-900">Activo</span>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Free Shipping Threshold */}
        <div className="border-t border-zinc-100 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <label
              htmlFor="free-shipping-threshold"
              className="block text-xs font-semibold text-zinc-900"
            >
              Monto mínimo para Envío Gratis
            </label>
            <p className="text-[11px] text-zinc-500">
              Muestra barra de progreso en el carrito y aplica envío $0 en checkout. Déjalo vacío para desactivar.
            </p>
          </div>
          <input
            id="free-shipping-threshold"
            type="number"
            min="0"
            step="1000"
            placeholder="Ej: 150000"
            value={value.freeShippingThreshold ?? ''}
            onChange={(e) => {
              const raw = e.target.value.trim();
              onChange({
                freeShippingThreshold: raw ? Number(raw) : null,
              });
            }}
            className="w-full sm:w-44 rounded-lg border border-zinc-200 px-3 py-2 font-mono text-xs tabular-nums focus:border-zinc-900 focus:outline-none"
          />
        </div>
      </section>

      {/* Modular Page Builder Sections */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-900">
              Constructor Modular de Portada ({sortedSections.filter((s) => s.enabled).length}/{sortedSections.length} activas)
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Reordena los bloques, activa o desactiva secciones y edita cada detalle en vivo.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetDefaultSections}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restaurar bloques</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {sortedSections.map((section, idx) => {
            const meta = SECTION_TYPE_LABELS[section.type];
            const isExpanded = expandedId === section.id;
            const imagePreview = sanitizeHttpUrl(section.settings.imageUrl);

            return (
              <div
                key={section.id}
                className={`rounded-xl border transition-colors ${
                  section.enabled
                    ? 'border-zinc-200 bg-white'
                    : 'border-zinc-200/70 bg-zinc-50/70 opacity-85'
                }`}
              >
                {/* Section Header Bar */}
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : section.id)}
                    className="flex flex-1 items-center gap-2.5 text-left min-w-0"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-zinc-500 shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-zinc-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-900 truncate">
                        {idx + 1}. {meta?.label ?? section.type}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate">
                        {section.settings.title || meta?.description}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      aria-label="Subir sección"
                      className="rounded border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sortedSections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      aria-label="Bajar sección"
                      className="rounded border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={section.enabled}
                      onClick={() => toggleSectionEnabled(section.id)}
                      className={`ml-1 relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                        section.enabled ? 'bg-zinc-900' : 'bg-zinc-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          section.enabled ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Expandable Editor Body */}
                {isExpanded && (
                  <div className="border-t border-zinc-100 p-4 space-y-4">
                    {/* HERO EDITOR */}
                    {section.type === 'hero' && (
                      <>
                        <div className="space-y-2">
                          <label className="block text-xs font-semibold text-zinc-700">
                            Variante Visual del Hero
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {HERO_VARIANTS.map((v) => {
                              const active = (section.settings.variant ?? 'centered-overlay') === v.id;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  onClick={() => updateSectionSettings(section.id, { variant: v.id })}
                                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                                    active
                                      ? 'border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900'
                                      : 'border-zinc-200 hover:border-zinc-300'
                                  }`}
                                >
                                  <p className="text-xs font-semibold text-zinc-900">{v.label}</p>
                                  <p className="mt-0.5 text-[11px] text-zinc-500">{v.desc}</p>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Badge superior
                            </label>
                            <input
                              type="text"
                              value={section.settings.badge ?? ''}
                              onChange={(e) =>
                                updateSectionSettings(section.id, { badge: e.target.value })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs focus:border-zinc-900 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Imagen de Portada
                            </label>
                            <div className="mt-1 flex items-center gap-2">
                              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100">
                                <Upload className="h-3.5 w-3.5" />
                                <span>
                                  {uploadingSectionId === section.id ? 'Subiendo...' : 'Subir'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  disabled={uploadingSectionId === section.id}
                                  onChange={(e) => void handleSectionImageUpload(section.id, e)}
                                  className="hidden"
                                />
                              </label>
                              {imagePreview && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSectionSettings(section.id, { imageUrl: null })
                                  }
                                  className="text-xs text-zinc-500 hover:text-red-600"
                                >
                                  Quitar
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-700">
                            Título Principal
                          </label>
                          <input
                            type="text"
                            value={section.settings.title ?? ''}
                            onChange={(e) => {
                              updateSectionSettings(section.id, { title: e.target.value });
                              onChange({ heroTitle: e.target.value });
                            }}
                            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs focus:border-zinc-900 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-700">
                            Subtítulo
                          </label>
                          <textarea
                            rows={2}
                            value={section.settings.subtitle ?? ''}
                            onChange={(e) => {
                              updateSectionSettings(section.id, { subtitle: e.target.value });
                              onChange({ heroSubtitle: e.target.value });
                            }}
                            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs focus:border-zinc-900 focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Botón Principal (Texto)
                            </label>
                            <input
                              type="text"
                              value={section.settings.primaryCtaLabel ?? ''}
                              onChange={(e) =>
                                updateSectionSettings(section.id, {
                                  primaryCtaLabel: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Botón Principal (Destino)
                            </label>
                            <input
                              type="text"
                              placeholder="#productos"
                              value={section.settings.primaryCtaHref ?? '#productos'}
                              onChange={(e) =>
                                updateSectionSettings(section.id, {
                                  primaryCtaHref: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Botón Secundario (Opcional)
                            </label>
                            <input
                              type="text"
                              placeholder="Ej: Ver categorías"
                              value={section.settings.secondaryCtaLabel ?? ''}
                              onChange={(e) =>
                                updateSectionSettings(section.id, {
                                  secondaryCtaLabel: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Botón Secundario (Destino)
                            </label>
                            <input
                              type="text"
                              placeholder="#categorias"
                              value={section.settings.secondaryCtaHref ?? '#categorias'}
                              onChange={(e) =>
                                updateSectionSettings(section.id, {
                                  secondaryCtaHref: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 font-mono text-xs"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {/* CATEGORIES GRID & FEATURED PRODUCTS */}
                    {(section.type === 'categories_grid' ||
                      section.type === 'featured_products') && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-zinc-700">
                            Título de la sección
                          </label>
                          <input
                            type="text"
                            value={section.settings.title ?? ''}
                            onChange={(e) =>
                              updateSectionSettings(section.id, { title: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-700">
                            Subtítulo
                          </label>
                          <input
                            type="text"
                            value={section.settings.subtitle ?? ''}
                            onChange={(e) =>
                              updateSectionSettings(section.id, { subtitle: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                          />
                        </div>
                        {section.type === 'featured_products' && (
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Columnas en escritorio
                            </label>
                            <select
                              value={String(section.settings.columns ?? 3)}
                              onChange={(e) =>
                                updateSectionSettings(section.id, {
                                  columns: Number(e.target.value),
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs"
                            >
                              <option value="2">2 columnas (Editorial amplio)</option>
                              <option value="3">3 columnas (Clásico balanceado)</option>
                              <option value="4">4 columnas (Catálogo denso)</option>
                            </select>
                          </div>
                        )}
                      </div>
                    )}

                    {/* PROMO BANNER */}
                    {section.type === 'promo_banner' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Etiqueta superior
                            </label>
                            <input
                              type="text"
                              value={section.settings.badge ?? ''}
                              onChange={(e) =>
                                updateSectionSettings(section.id, { badge: e.target.value })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Cuenta regresiva (Opcional)
                            </label>
                            <input
                              type="date"
                              value={
                                section.settings.countdownDate
                                  ? String(section.settings.countdownDate).slice(0, 10)
                                  : ''
                              }
                              onChange={(e) =>
                                updateSectionSettings(section.id, {
                                  countdownDate: e.target.value || null,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 font-mono text-xs"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-700">
                            Título promocional
                          </label>
                          <input
                            type="text"
                            value={section.settings.title ?? ''}
                            onChange={(e) =>
                              updateSectionSettings(section.id, { title: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-700">
                            Descripción
                          </label>
                          <textarea
                            rows={2}
                            value={section.settings.subtitle ?? ''}
                            onChange={(e) =>
                              updateSectionSettings(section.id, { subtitle: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Texto del botón
                            </label>
                            <input
                              type="text"
                              value={section.settings.buttonLabel ?? ''}
                              onChange={(e) =>
                                updateSectionSettings(section.id, {
                                  buttonLabel: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-zinc-700">
                              Enlace
                            </label>
                            <input
                              type="text"
                              value={section.settings.buttonHref ?? '#productos'}
                              onChange={(e) =>
                                updateSectionSettings(section.id, {
                                  buttonHref: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 font-mono text-xs"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100">
                              <Upload className="h-3.5 w-3.5" />
                              <span>
                                {uploadingSectionId === section.id ? 'Subiendo...' : 'Imagen'}
                              </span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={uploadingSectionId === section.id}
                                onChange={(e) => void handleSectionImageUpload(section.id, e)}
                                className="hidden"
                              />
                            </label>
                            {imagePreview && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSectionSettings(section.id, { imageUrl: null })
                                }
                                className="text-xs text-zinc-500 hover:text-red-600"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TRUST BADGES */}
                    {section.type === 'trust_badges' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            placeholder="Título de sección"
                            value={section.settings.title ?? ''}
                            onChange={(e) =>
                              updateSectionSettings(section.id, { title: e.target.value })
                            }
                            className="flex-1 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const items = [...((section.settings.items as TrustBadgeItem[]) ?? [])];
                              if (items.length >= 4) return;
                              items.push({
                                id: `tb-${Date.now()}`,
                                icon: 'sparkles',
                                title: 'Nuevo beneficio',
                                description: 'Describe este beneficio para tus compradores.',
                              });
                              updateSectionSettings(section.id, { items });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Pilar</span>
                          </button>
                        </div>

                        <div className="space-y-2">
                          {((section.settings.items as TrustBadgeItem[]) ?? []).map((item, iIdx) => (
                            <div
                              key={item.id}
                              className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-lg border border-zinc-200 bg-zinc-50/50 p-2.5 items-center"
                            >
                              <select
                                value={item.icon}
                                onChange={(e) => {
                                  const items = [...((section.settings.items as TrustBadgeItem[]) ?? [])];
                                  items[iIdx] = {
                                    ...items[iIdx],
                                    icon: e.target.value as TrustBadgeItem['icon'],
                                  };
                                  updateSectionSettings(section.id, { items });
                                }}
                                className="sm:col-span-3 rounded border border-zinc-200 bg-white px-2 py-1.5 text-xs"
                              >
                                <option value="truck">Envío (Camión)</option>
                                <option value="shield">Seguridad (Escudo)</option>
                                <option value="headphones">Soporte</option>
                                <option value="award">Garantía</option>
                                <option value="clock">Rapidez</option>
                                <option value="sparkles">Exclusividad</option>
                              </select>
                              <input
                                type="text"
                                value={item.title}
                                placeholder="Título"
                                onChange={(e) => {
                                  const items = [...((section.settings.items as TrustBadgeItem[]) ?? [])];
                                  items[iIdx] = { ...items[iIdx], title: e.target.value };
                                  updateSectionSettings(section.id, { items });
                                }}
                                className="sm:col-span-4 rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium"
                              />
                              <input
                                type="text"
                                value={item.description}
                                placeholder="Descripción corta"
                                onChange={(e) => {
                                  const items = [...((section.settings.items as TrustBadgeItem[]) ?? [])];
                                  items[iIdx] = { ...items[iIdx], description: e.target.value };
                                  updateSectionSettings(section.id, { items });
                                }}
                                className="sm:col-span-4 rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const items = ((section.settings.items as TrustBadgeItem[]) ?? []).filter(
                                    (_, idx2) => idx2 !== iIdx
                                  );
                                  updateSectionSettings(section.id, { items });
                                }}
                                className="sm:col-span-1 flex justify-end text-zinc-400 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* TESTIMONIALS */}
                    {section.type === 'testimonials' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Título de sección"
                            value={section.settings.title ?? ''}
                            onChange={(e) =>
                              updateSectionSettings(section.id, { title: e.target.value })
                            }
                            className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium"
                          />
                          <input
                            type="text"
                            placeholder="Subtítulo"
                            value={section.settings.subtitle ?? ''}
                            onChange={(e) =>
                              updateSectionSettings(section.id, { subtitle: e.target.value })
                            }
                            className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                          />
                        </div>

                        <div className="space-y-2">
                          {((section.settings.items as TestimonialItem[]) ?? []).map((rev, rIdx) => (
                            <div
                              key={rev.id}
                              className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-3 space-y-2"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  value={rev.name}
                                  placeholder="Nombre del cliente"
                                  onChange={(e) => {
                                    const items = [...((section.settings.items as TestimonialItem[]) ?? [])];
                                    items[rIdx] = { ...items[rIdx], name: e.target.value };
                                    updateSectionSettings(section.id, { items });
                                  }}
                                  className="flex-1 rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium"
                                />
                                <input
                                  type="text"
                                  value={rev.role}
                                  placeholder="Etiqueta (ej. Compra verificada)"
                                  onChange={(e) => {
                                    const items = [...((section.settings.items as TestimonialItem[]) ?? [])];
                                    items[rIdx] = { ...items[rIdx], role: e.target.value };
                                    updateSectionSettings(section.id, { items });
                                  }}
                                  className="w-36 rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs"
                                />
                                <div className="flex items-center gap-1 text-amber-500">
                                  <Star className="h-3.5 w-3.5 fill-current" />
                                  <select
                                    value={rev.rating ?? 5}
                                    onChange={(e) => {
                                      const items = [...((section.settings.items as TestimonialItem[]) ?? [])];
                                      items[rIdx] = { ...items[rIdx], rating: Number(e.target.value) };
                                      updateSectionSettings(section.id, { items });
                                    }}
                                    className="rounded border border-zinc-200 bg-white px-1.5 py-1 text-xs text-zinc-800"
                                  >
                                    {[5, 4, 3].map((r) => (
                                      <option key={r} value={r}>
                                        {r}★
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const items = ((section.settings.items as TestimonialItem[]) ?? []).filter(
                                      (_, idx2) => idx2 !== rIdx
                                    );
                                    updateSectionSettings(section.id, { items });
                                  }}
                                  className="text-zinc-400 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                value={rev.comment}
                                placeholder="Comentario de la reseña..."
                                onChange={(e) => {
                                  const items = [...((section.settings.items as TestimonialItem[]) ?? [])];
                                  items[rIdx] = { ...items[rIdx], comment: e.target.value };
                                  updateSectionSettings(section.id, { items });
                                }}
                                className="w-full rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const items = [...((section.settings.items as TestimonialItem[]) ?? [])];
                            items.push({
                              id: `rev-${Date.now()}`,
                              name: 'Nuevo Cliente',
                              role: 'Compra verificada',
                              rating: 5,
                              comment: 'Producto de excelente calidad y atención oportuna.',
                            });
                            updateSectionSettings(section.id, { items });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Agregar reseña</span>
                        </button>
                      </div>
                    )}

                    {/* FAQ */}
                    {section.type === 'faq_store' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Título de sección"
                            value={section.settings.title ?? ''}
                            onChange={(e) =>
                              updateSectionSettings(section.id, { title: e.target.value })
                            }
                            className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium"
                          />
                          <input
                            type="text"
                            placeholder="Subtítulo"
                            value={section.settings.subtitle ?? ''}
                            onChange={(e) =>
                              updateSectionSettings(section.id, { subtitle: e.target.value })
                            }
                            className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
                          />
                        </div>

                        <div className="space-y-2">
                          {((section.settings.items as FaqItem[]) ?? []).map((faq, fIdx) => (
                            <div
                              key={faq.id}
                              className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-3 space-y-2"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={faq.question}
                                  placeholder="Pregunta"
                                  onChange={(e) => {
                                    const items = [...((section.settings.items as FaqItem[]) ?? [])];
                                    items[fIdx] = { ...items[fIdx], question: e.target.value };
                                    updateSectionSettings(section.id, { items });
                                  }}
                                  className="flex-1 rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const items = ((section.settings.items as FaqItem[]) ?? []).filter(
                                      (_, idx2) => idx2 !== fIdx
                                    );
                                    updateSectionSettings(section.id, { items });
                                  }}
                                  className="text-zinc-400 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                value={faq.answer}
                                placeholder="Respuesta..."
                                onChange={(e) => {
                                  const items = [...((section.settings.items as FaqItem[]) ?? [])];
                                  items[fIdx] = { ...items[fIdx], answer: e.target.value };
                                  updateSectionSettings(section.id, { items });
                                }}
                                className="w-full rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const items = [...((section.settings.items as FaqItem[]) ?? [])];
                            items.push({
                              id: `faq-${Date.now()}`,
                              question: '¿Cuál es la política de envíos?',
                              answer: 'Despachamos a todo el país con guía de seguimiento.',
                            });
                            updateSectionSettings(section.id, { items });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Agregar pregunta</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function TrustBadgeVector({
  icon,
  className = 'h-4 w-4',
}: {
  icon: TrustBadgeItem['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'truck':
      return <Truck className={className} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'headphones':
      return <Headphones className={className} aria-hidden="true" />;
    case 'award':
      return <Award className={className} aria-hidden="true" />;
    case 'clock':
      return <Clock className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}
