'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Image as ImageIcon,
  LayoutTemplate,
  Monitor,
  Palette,
  Phone,
  Save,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';
import { sanitizeHttpUrl } from '@/lib/api';
import { getDefaultHomeSectionsClient } from '@/lib/themePresets';
import { AdminStoreConfig } from '@/types/admin';
import { HomeSection, PaymentMethod, ThemePresetId } from '@/types/store';
import {
  PageBuilderDesignState,
  StorePageBuilderPanel,
} from '@/components/admin/StorePageBuilderPanel';
import { StoreLivePreview } from '@/components/admin/StoreLivePreview';

export default function AdminStoreConfigPage() {
  const { authFetch } = useAuth();
  const { refreshConfig } = useStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logo' | 'hero' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const [activeTab, setActiveTab] = useState<'builder' | 'settings'>('builder');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('COP');
  const [logoUrl, setLogoUrl] = useState('');
  const [heroBannerUrl, setHeroBannerUrl] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [announcementText, setAnnouncementText] = useState('');
  const [announcementBgColor, setAnnouncementBgColor] = useState('#0F172A');

  const [themePreset, setThemePreset] = useState<ThemePresetId>('minimal-luxe');
  const [primaryColor, setPrimaryColor] = useState('#0F172A');
  const [secondaryColor, setSecondaryColor] = useState('#334155');
  const [accentColor, setAccentColor] = useState('#2563EB');
  const [backgroundColor, setBackgroundColor] = useState('#FAFAF9');
  const [fontFamily, setFontFamily] = useState('Inter');
  const [cardStyle, setCardStyle] = useState<'minimal' | 'elevated' | 'editorial'>('elevated');
  const [borderRadius, setBorderRadius] = useState<'sharp' | 'rounded' | 'pill'>('rounded');
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number | null>(null);
  const [homeSections, setHomeSections] = useState<HomeSection[]>([]);

  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [footerText, setFooterText] = useState('');

  const [activePaymentMethods, setActivePaymentMethods] = useState<PaymentMethod[]>(['TRANSFER']);
  const [bankName, setBankName] = useState('');
  const [accountType, setAccountType] = useState('Ahorros');
  const [accountNumber, setAccountNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [bankInstructions, setBankInstructions] = useState('');

  const [mercadopagoPublicKey, setMercadopagoPublicKey] = useState('');
  const [mercadopagoAccessToken, setMercadopagoAccessToken] = useState('');
  const [mercadopagoConfigured, setMercadopagoConfigured] = useState(false);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const cfg = await authFetch<AdminStoreConfig>('/api/config/admin');
      setName(cfg.name ?? '');
      setCurrency(cfg.currency ?? 'COP');
      setLogoUrl(cfg.logoUrl ?? '');
      setHeroBannerUrl(cfg.heroBannerUrl ?? '');
      setHeroTitle(cfg.heroTitle ?? '');
      setHeroSubtitle(cfg.heroSubtitle ?? '');
      setAnnouncementText(cfg.announcementText ?? '');
      setAnnouncementBgColor(cfg.announcementBgColor || '#0F172A');

      const resolvedTheme = (cfg.themePreset as ThemePresetId) || 'minimal-luxe';
      setThemePreset(resolvedTheme);
      setPrimaryColor(cfg.primaryColor || '#0F172A');
      setSecondaryColor(cfg.secondaryColor || '#334155');
      setAccentColor(cfg.accentColor || '#2563EB');
      setBackgroundColor(cfg.backgroundColor || '#FAFAF9');
      setFontFamily(cfg.fontFamily || 'Inter');
      setCardStyle(cfg.cardStyle || 'elevated');
      setBorderRadius(cfg.borderRadius || 'rounded');
      setFreeShippingThreshold(
        cfg.freeShippingThreshold != null && Number.isFinite(Number(cfg.freeShippingThreshold))
          ? Number(cfg.freeShippingThreshold)
          : null
      );
      setHomeSections(
        Array.isArray(cfg.homeSections) && cfg.homeSections.length > 0
          ? cfg.homeSections
          : getDefaultHomeSectionsClient({
              storeName: cfg.name ?? 'Mi Tienda',
              heroTitle: cfg.heroTitle,
              heroSubtitle: cfg.heroSubtitle,
              heroBannerUrl: cfg.heroBannerUrl,
              themePreset: resolvedTheme,
            })
      );

      setWhatsappNumber(cfg.whatsappNumber ?? '');
      setContactEmail(cfg.contactEmail ?? '');
      setInstagramUrl(cfg.instagramUrl ?? '');
      setFooterText(cfg.footerText ?? '');
      setActivePaymentMethods(
        cfg.activePaymentMethods && cfg.activePaymentMethods.length > 0
          ? cfg.activePaymentMethods
          : ['TRANSFER']
      );
      setBankName(cfg.bankDetails?.bankName ?? '');
      setAccountType(cfg.bankDetails?.accountType ?? 'Ahorros');
      setAccountNumber(cfg.bankDetails?.accountNumber ?? '');
      setHolderName(cfg.bankDetails?.holderName ?? '');
      setDocumentId(cfg.bankDetails?.documentId ?? '');
      setBankInstructions(cfg.bankDetails?.instructions ?? '');
      setMercadopagoPublicKey(cfg.mercadopagoPublicKey ?? '');
      setMercadopagoConfigured(cfg.mercadopagoConfigured);
      setMercadopagoAccessToken('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la configuración');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  async function uploadBrandingImage(file: File): Promise<string | null> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await authFetch<{ url: string }>('/api/upload/admin?folder=branding', {
      method: 'POST',
      body: formData,
    });
    return sanitizeHttpUrl(res.url);
  }

  async function handleImageUpload(
    field: 'logo' | 'hero',
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    setError(null);
    try {
      const safe = await uploadBrandingImage(file);
      if (safe) {
        if (field === 'logo') setLogoUrl(safe);
        else setHeroBannerUrl(safe);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error subiendo imagen');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  }

  function handleDesignPatch(patch: Partial<PageBuilderDesignState>) {
    if (patch.themePreset !== undefined) setThemePreset(patch.themePreset);
    if (patch.primaryColor !== undefined) setPrimaryColor(patch.primaryColor);
    if (patch.secondaryColor !== undefined) setSecondaryColor(patch.secondaryColor);
    if (patch.accentColor !== undefined) setAccentColor(patch.accentColor);
    if (patch.backgroundColor !== undefined) setBackgroundColor(patch.backgroundColor);
    if (patch.announcementBgColor !== undefined) setAnnouncementBgColor(patch.announcementBgColor);
    if (patch.fontFamily !== undefined) setFontFamily(patch.fontFamily);
    if (patch.cardStyle !== undefined) setCardStyle(patch.cardStyle);
    if (patch.borderRadius !== undefined) setBorderRadius(patch.borderRadius);
    if (patch.freeShippingThreshold !== undefined) {
      setFreeShippingThreshold(patch.freeShippingThreshold);
    }
    if (patch.heroTitle !== undefined) setHeroTitle(patch.heroTitle ?? '');
    if (patch.heroSubtitle !== undefined) setHeroSubtitle(patch.heroSubtitle ?? '');
    if (patch.heroBannerUrl !== undefined) setHeroBannerUrl(patch.heroBannerUrl ?? '');
    if (patch.homeSections !== undefined) setHomeSections(patch.homeSections);
  }

  function togglePaymentMethod(method: PaymentMethod) {
    setActivePaymentMethods((prev) => {
      if (prev.includes(method)) {
        if (prev.length === 1) return prev;
        return prev.filter((m) => m !== method);
      }
      return [...prev, method];
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedBanner(false);

    try {
      const hasAnyBankField =
        bankName.trim() || accountNumber.trim() || holderName.trim() || documentId.trim();

      if (
        hasAnyBankField &&
        (!bankName.trim() || !accountNumber.trim() || !holderName.trim() || !documentId.trim())
      ) {
        throw new Error(
          'Completa banco, número de cuenta, titular y documento para guardar los datos bancarios'
        );
      }

      const payload: Record<string, unknown> = {
        name: name.trim(),
        logoUrl: logoUrl.trim() ? logoUrl.trim() : null,
        heroBannerUrl: heroBannerUrl.trim() ? heroBannerUrl.trim() : null,
        heroTitle: heroTitle.trim() ? heroTitle.trim() : null,
        heroSubtitle: heroSubtitle.trim() ? heroSubtitle.trim() : null,
        announcementText: announcementText.trim() ? announcementText.trim() : null,
        announcementBgColor,
        themePreset,
        primaryColor,
        secondaryColor,
        accentColor,
        backgroundColor,
        fontFamily,
        cardStyle,
        borderRadius,
        freeShippingThreshold,
        homeSections,
        whatsappNumber: whatsappNumber.trim() ? whatsappNumber.trim() : null,
        contactEmail: contactEmail.trim() ? contactEmail.trim() : null,
        instagramUrl: instagramUrl.trim() ? instagramUrl.trim() : null,
        footerText: footerText.trim() ? footerText.trim() : null,
        activePaymentMethods,
        bankDetails: hasAnyBankField
          ? {
              bankName: bankName.trim(),
              accountType: accountType.trim() || 'Ahorros',
              accountNumber: accountNumber.trim(),
              holderName: holderName.trim(),
              documentId: documentId.trim(),
              ...(bankInstructions.trim() ? { instructions: bankInstructions.trim() } : {}),
            }
          : null,
        mercadopagoPublicKey: mercadopagoPublicKey.trim() ? mercadopagoPublicKey.trim() : null,
      };

      if (mercadopagoAccessToken.trim()) {
        payload.mercadopagoAccessToken = mercadopagoAccessToken.trim();
      }

      const updated = await authFetch<AdminStoreConfig>('/api/config/admin', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      setMercadopagoConfigured(updated.mercadopagoConfigured);
      setMercadopagoAccessToken('');
      setSavedBanner(true);
      await refreshConfig();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la configuración');
    } finally {
      setSaving(false);
    }
  }

  async function handleClearMercadoPagoToken() {
    setError(null);
    try {
      const updated = await authFetch<AdminStoreConfig>('/api/config/admin', {
        method: 'PATCH',
        body: JSON.stringify({ mercadopagoAccessToken: null }),
      });
      setMercadopagoConfigured(updated.mercadopagoConfigured);
      setSavedBanner(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo limpiar el token');
    }
  }

  if (loading) {
    return <div className="h-96 animate-pulse rounded-lg bg-zinc-200" />;
  }

  const safeLogo = sanitizeHttpUrl(logoUrl);
  const safeHero = sanitizeHttpUrl(heroBannerUrl);

  return (
    <form onSubmit={handleSave} className="max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-zinc-900">
            Diseño y configuración de tienda
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Personaliza secciones, temas estéticos, marca, contacto y métodos de pago en vivo.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving || uploadingField !== null}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
        </button>
      </div>

      {/* Primary Workspace Tabs */}
      <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setActiveTab('builder')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'builder'
              ? 'bg-zinc-900 text-white'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Diseño y Secciones (Page Builder)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'settings'
              ? 'bg-zinc-900 text-white'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Marca, Contacto y Pagos</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Configuración guardada y aplicada correctamente en tu tienda.</span>
        </div>
      )}

      {activeTab === 'builder' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7 space-y-6">
            <StorePageBuilderPanel
              value={{
                storeName: name || 'Mi Tienda',
                themePreset,
                primaryColor,
                secondaryColor,
                accentColor,
                backgroundColor,
                announcementBgColor,
                fontFamily,
                cardStyle,
                borderRadius,
                freeShippingThreshold,
                heroTitle,
                heroSubtitle,
                heroBannerUrl: heroBannerUrl || null,
                homeSections,
              }}
              onChange={handleDesignPatch}
              onUploadImage={async (file) => {
                try {
                  return await uploadBrandingImage(file);
                } catch (err: unknown) {
                  setError(err instanceof Error ? err.message : 'Error subiendo imagen');
                  return null;
                }
              }}
            />

            {/* Fine-tune Brand Colors */}
            <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
                <Palette className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-zinc-900">
                  Ajuste fino de colores y geometría
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Primario</label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-8 w-9 rounded border border-zinc-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-full rounded border border-zinc-200 px-2 py-1 font-mono text-[11px] uppercase"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Acento</label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-8 w-9 rounded border border-zinc-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-full rounded border border-zinc-200 px-2 py-1 font-mono text-[11px] uppercase"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Fondo</label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="color"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="h-8 w-9 rounded border border-zinc-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="w-full rounded border border-zinc-200 px-2 py-1 font-mono text-[11px] uppercase"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600">Tipografía</label>
                  <select
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    className="mt-1 w-full rounded border border-zinc-200 bg-white px-2 py-1.5 text-xs"
                  >
                    {[
                      'Inter',
                      'Plus Jakarta Sans',
                      'Playfair Display',
                      'Space Grotesk',
                      'DM Sans',
                      'Poppins',
                    ].map((font) => (
                      <option key={font} value={font}>
                        {font}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </div>

          {/* Sticky Live Storefront Preview */}
          <div className="xl:col-span-5">
            <div className="sticky top-6 rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                <p className="font-display text-xs font-bold text-zinc-900">
                  Vista previa en vivo
                </p>
                <div className="flex items-center rounded-lg bg-zinc-100 p-0.5 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('desktop')}
                    className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors ${
                      previewMode === 'desktop'
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-500'
                    }`}
                  >
                    <Monitor className="h-3 w-3" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('mobile')}
                    className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors ${
                      previewMode === 'mobile'
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-500'
                    }`}
                  >
                    <Smartphone className="h-3 w-3" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>

              <div
                className={`overflow-hidden rounded-lg border border-zinc-200 ${
                  previewMode === 'mobile' ? 'mx-auto max-w-[320px]' : 'w-full'
                }`}
              >
                <StoreLivePreview
                  storeName={name || 'Mi Tienda'}
                  logoUrl={logoUrl || null}
                  heroBannerUrl={heroBannerUrl || null}
                  announcementText={announcementText || null}
                  announcementBgColor={announcementBgColor}
                  primaryColor={primaryColor}
                  secondaryColor={secondaryColor}
                  accentColor={accentColor}
                  backgroundColor={backgroundColor}
                  fontFamily={fontFamily}
                  cardStyle={cardStyle}
                  borderRadius={borderRadius}
                  currency={currency}
                  homeSections={homeSections}
                  previewMode={previewMode}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-4xl space-y-6">
          {/* Identity & Storefront Hero */}
          <section className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <ImageIcon className="h-4 w-4 text-zinc-500" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-zinc-900">
                Identidad visual y barra de anuncio
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Nombre de la tienda
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Barra de anuncio superior
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Ej: Envío gratis en compras mayores a $150.000"
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    className="flex-1 rounded-md border border-zinc-200 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                  />
                  <input
                    type="color"
                    aria-label="Color barra de anuncio"
                    value={announcementBgColor}
                    onChange={(e) => setAnnouncementBgColor(e.target.value)}
                    className="h-9 w-10 cursor-pointer rounded border border-zinc-200 p-0.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700">Título del Hero</label>
                <input
                  type="text"
                  placeholder="Ej: Nueva colección de temporada"
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Subtítulo del Hero
                </label>
                <input
                  type="text"
                  placeholder="Descripción breve en la portada"
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 pt-2">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-700">Logo de tienda</label>
                <div className="flex items-center gap-3">
                  {safeLogo && (
                    <img
                      src={safeLogo}
                      alt="Logo"
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 rounded border border-zinc-200 object-contain bg-zinc-50 p-1"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{uploadingField === 'logo' ? 'Subiendo...' : 'Subir logo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingField !== null}
                      onChange={(e) => void handleImageUpload('logo', e)}
                      className="hidden"
                    />
                  </label>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl('')}
                      className="text-xs text-zinc-500 hover:text-red-600"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  placeholder="O pega una URL https://..."
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 px-3 py-1.5 font-mono text-xs focus:border-accent focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-700">
                  Banner principal (Hero)
                </label>
                <div className="flex items-center gap-3">
                  {safeHero && (
                    <img
                      src={safeHero}
                      alt="Banner"
                      referrerPolicy="no-referrer"
                      className="h-12 w-20 rounded border border-zinc-200 object-cover bg-zinc-50"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{uploadingField === 'hero' ? 'Subiendo...' : 'Subir banner'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingField !== null}
                      onChange={(e) => void handleImageUpload('hero', e)}
                      className="hidden"
                    />
                  </label>
                  {heroBannerUrl && (
                    <button
                      type="button"
                      onClick={() => setHeroBannerUrl('')}
                      className="text-xs text-zinc-500 hover:text-red-600"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  placeholder="O pega una URL https://..."
                  value={heroBannerUrl}
                  onChange={(e) => setHeroBannerUrl(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 px-3 py-1.5 font-mono text-xs focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Contact & Footer */}
          <section className="rounded-lg border border-zinc-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <Phone className="h-4 w-4 text-zinc-500" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-zinc-900">
                Contacto y redes sociales
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  WhatsApp (con código país)
                </label>
                <input
                  type="text"
                  placeholder="Ej: 573001234567"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Correo de soporte
                </label>
                <input
                  type="email"
                  placeholder="soporte@tutienda.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700">Instagram URL</label>
                <input
                  type="url"
                  placeholder="https://instagram.com/tutienda"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Texto de pie de página
                </label>
                <input
                  type="text"
                  placeholder="Envíos a todo el país · Atención personalizada"
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Payments & Bank Details */}
          <section className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <CreditCard className="h-4 w-4 text-zinc-500" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-zinc-900">
                Métodos de pago y datos bancarios
              </h2>
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 rounded-md border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-800">
                <input
                  type="checkbox"
                  checked={activePaymentMethods.includes('TRANSFER')}
                  onChange={() => togglePaymentMethod('TRANSFER')}
                />
                <span>Transferencia bancaria / Comprobante</span>
              </label>
              <label className="inline-flex items-center gap-2 rounded-md border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-800">
                <input
                  type="checkbox"
                  checked={activePaymentMethods.includes('MERCADOPAGO')}
                  onChange={() => togglePaymentMethod('MERCADOPAGO')}
                />
                <span>Mercado Pago (Checkout Pro)</span>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Banco / Billetera
                </label>
                <input
                  type="text"
                  placeholder="Bancolombia / Nequi"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Tipo de cuenta</label>
                <input
                  type="text"
                  placeholder="Ahorros / Corriente"
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Número de cuenta
                </label>
                <input
                  type="text"
                  placeholder="123-456789-01"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Titular</label>
                <input
                  type="text"
                  placeholder="Nombre o Razón Social"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">NIT / Cédula</label>
                <input
                  type="text"
                  placeholder="900.123.456-7"
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Instrucciones extra
                </label>
                <input
                  type="text"
                  placeholder="Envía tu comprobante al finalizar"
                  value={bankInstructions}
                  onChange={(e) => setBankInstructions(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-zinc-100 pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
                  Credenciales Mercado Pago
                </h3>
                {mercadopagoConfigured && (
                  <div className="inline-flex items-center gap-2 text-xs text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="font-medium">Access Token configurado</span>
                    <button
                      type="button"
                      onClick={() => void handleClearMercadoPagoToken()}
                      className="text-zinc-500 underline hover:text-red-600"
                    >
                      Revocar
                    </button>
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-700">Public Key</label>
                  <input
                    type="text"
                    placeholder="APP_USR-..."
                    value={mercadopagoPublicKey}
                    onChange={(e) => setMercadopagoPublicKey(e.target.value)}
                    className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700">
                    Access Token {mercadopagoConfigured ? '(dejar vacío para conservar)' : ''}
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder={mercadopagoConfigured ? '••••••••••••' : 'APP_USR-...'}
                    value={mercadopagoAccessToken}
                    onChange={(e) => setMercadopagoAccessToken(e.target.value)}
                    className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </form>
  );
}
