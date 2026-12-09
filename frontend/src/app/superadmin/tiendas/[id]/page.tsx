'use client';

import { useEffect, useState, useCallback, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  CreditCard,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Monitor,
  Palette,
  Plus,
  Save,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, sanitizeHttpUrl } from '@/lib/api';
import { BUSINESS_PRESETS } from '@/lib/businessPresets';
import { BusinessType, VariantAttribute } from '@/types/store';

interface StoreAdmin {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  createdAt: string;
}

interface BankDetails {
  bankName: string;
  accountType: string;
  accountNumber: string;
  holderName: string;
  documentId: string;
  instructions?: string;
}

interface StoreDetailData {
  id: string;
  name: string;
  slug: string;
  customDomain: string | null;
  isActive: boolean;
  businessType: BusinessType;
  variantSchema: VariantAttribute[];
  logoUrl: string | null;
  faviconUrl: string | null;
  heroBannerUrl: string | null;
  heroTitle: string | null;
  heroSubtitle: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: string;
  announcementText: string | null;
  announcementBgColor: string;
  cardStyle: 'minimal' | 'elevated' | 'editorial';
  borderRadius: 'sharp' | 'rounded' | 'pill';
  currency: string;
  whatsappNumber: string | null;
  contactEmail: string | null;
  instagramUrl: string | null;
  footerText: string | null;
  bankDetails: BankDetails | null;
  mercadopagoPublicKey: string | null;
  mercadopagoAccessToken: string | null;
  activePaymentMethods: string[];
  admins: StoreAdmin[];
}

const PRESET_PALETTES = [
  { name: 'Minimal Dark', primary: '#0F172A', secondary: '#334155', accent: '#2563EB', bg: '#FFFFFF' },
  { name: 'Luxury Gold', primary: '#18181B', secondary: '#71717A', accent: '#D4AF37', bg: '#FAFAFA' },
  { name: 'Modern Tech', primary: '#1E1B4B', secondary: '#312E81', accent: '#4F46E5', bg: '#F8FAFC' },
  { name: 'Organic Green', primary: '#064E3B', secondary: '#065F46', accent: '#059669', bg: '#F0FDF4' },
];

const FONTS_LIST = ['Inter', 'Poppins', 'Playfair Display', 'Space Grotesk', 'DM Sans', 'Plus Jakarta Sans'];

const CARD_STYLES: Array<{ id: 'minimal' | 'elevated' | 'editorial'; label: string; desc: string }> = [
  { id: 'minimal', label: 'Minimal', desc: 'Bordes sutiles y limpios' },
  { id: 'elevated', label: 'Elevado', desc: 'Sombra suave moderna' },
  { id: 'editorial', label: 'Editorial', desc: 'Formato cuadrado de boutique' },
];

const RADIUS_OPTIONS: Array<{ id: 'sharp' | 'rounded' | 'pill'; label: string; sample: string }> = [
  { id: 'sharp', label: 'Recto', sample: 'rounded-none' },
  { id: 'rounded', label: 'Suave', sample: 'rounded-lg' },
  { id: 'pill', label: 'Píldora', sample: 'rounded-full' },
];

export default function StoreWhiteLabelEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const storeId = resolvedParams.id;
  const router = useRouter();
  const { user, token } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'brand' | 'verticals' | 'colors' | 'payments' | 'contact' | 'admins'>('brand');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState<StoreDetailData | null>(null);
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrOptions, setNewAttrOptions] = useState('');
  const [optionDrafts, setOptionDrafts] = useState<Record<number, string>>({});

  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('Password123!');
  const [newAdminFullName, setNewAdminFullName] = useState('');
  const [newAdminPhone, setNewAdminPhone] = useState('');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const loadStore = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiFetch<StoreDetailData>(`/api/superadmin/stores/${storeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const bType = (data.businessType as BusinessType) || 'general';
      const preset = BUSINESS_PRESETS.find((p) => p.id === bType) ?? BUSINESS_PRESETS[4];
      setFormData({
        ...data,
        businessType: bType,
        variantSchema: Array.isArray(data.variantSchema)
          ? data.variantSchema
          : preset.defaultVariants.map((v) => ({ name: v.name, options: [...v.options] })),
        backgroundColor: data.backgroundColor ?? '#FFFFFF',
        fontFamily: data.fontFamily ?? 'Inter',
        announcementText: data.announcementText ?? '',
        announcementBgColor: data.announcementBgColor ?? data.primaryColor ?? '#0F172A',
        cardStyle: (data.cardStyle as StoreDetailData['cardStyle']) ?? 'elevated',
        borderRadius: (data.borderRadius as StoreDetailData['borderRadius']) ?? 'rounded',
        activePaymentMethods: data.activePaymentMethods ?? ['TRANSFER'],
        bankDetails: data.bankDetails ?? {
          bankName: '',
          accountType: 'Ahorros',
          accountNumber: '',
          holderName: '',
          documentId: '',
          instructions: '',
        },
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al cargar tienda');
    } finally {
      setLoading(false);
    }
  }, [token, storeId]);

  useEffect(() => {
    if (!token || !user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'SUPERADMIN') {
      router.replace('/admin');
      return;
    }
    loadStore();
  }, [token, user, router, loadStore]);

  async function handleImageUpload(
    field: 'logoUrl' | 'faviconUrl' | 'heroBannerUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file || !token || !formData) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'branding');
      const res = await apiFetch<{ url: string }>('/api/upload/admin?folder=branding', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (res?.url) {
        setFormData({ ...formData, [field]: res.url });
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error al subir imagen');
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !formData) return;
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await apiFetch(`/api/superadmin/stores/${storeId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug,
          customDomain: formData.customDomain || null,
          logoUrl: formData.logoUrl || null,
          faviconUrl: formData.faviconUrl || null,
          heroBannerUrl: formData.heroBannerUrl || null,
          heroTitle: formData.heroTitle || null,
          heroSubtitle: formData.heroSubtitle || null,
          primaryColor: formData.primaryColor,
          secondaryColor: formData.secondaryColor,
          accentColor: formData.accentColor,
          backgroundColor: formData.backgroundColor,
          fontFamily: formData.fontFamily,
          announcementText: formData.announcementText || null,
          announcementBgColor: formData.announcementBgColor || '#0F172A',
          cardStyle: formData.cardStyle,
          borderRadius: formData.borderRadius,
          currency: formData.currency,
          whatsappNumber: formData.whatsappNumber || null,
          contactEmail: formData.contactEmail || null,
          instagramUrl: formData.instagramUrl || null,
          footerText: formData.footerText || null,
          bankDetails: formData.bankDetails,
          mercadopagoPublicKey: formData.mercadopagoPublicKey || null,
          mercadopagoAccessToken: formData.mercadopagoAccessToken || null,
          activePaymentMethods: formData.activePaymentMethods,
          businessType: formData.businessType,
          variantSchema: formData.variantSchema.filter(
            (v) => v.name.trim().length > 0 && v.options.length > 0
          ),
        }),
      });
      setSuccessMsg('¡Cambios guardados y publicados en tiempo real!');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar cambios');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setCreatingAdmin(true);
    try {
      await apiFetch(`/api/superadmin/stores/${storeId}/admins`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          email: newAdminEmail,
          password: newAdminPassword,
          fullName: newAdminFullName,
          phone: newAdminPhone || undefined,
        }),
      });
      setNewAdminEmail('');
      setNewAdminPassword('Password123!');
      setNewAdminFullName('');
      setNewAdminPhone('');
      await loadStore();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error al crear administrador');
    } finally {
      setCreatingAdmin(false);
    }
  }

  if (loading || !formData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-zinc-500 text-sm">
        Cargando Studio White-Label...
      </div>
    );
  }

  const logo = sanitizeHttpUrl(formData.logoUrl);
  const heroBanner = sanitizeHttpUrl(formData.heroBannerUrl);

  const cardRadClass =
    formData.borderRadius === 'sharp'
      ? 'rounded-none'
      : formData.borderRadius === 'pill'
        ? 'rounded-3xl'
        : 'rounded-xl';

  const btnRadClass =
    formData.borderRadius === 'sharp'
      ? 'rounded-none'
      : formData.borderRadius === 'pill'
        ? 'rounded-full'
        : 'rounded-lg';

  const cardStyleClass =
    formData.cardStyle === 'minimal'
      ? 'border border-zinc-200/80 shadow-none'
      : formData.cardStyle === 'editorial'
        ? 'border border-zinc-900/15 shadow-md'
        : 'border border-zinc-200 shadow-lg';

  const TABS = [
    { id: 'brand', label: 'Identidad & Marca', icon: Building2 },
    { id: 'verticals', label: 'Rubro & Atributos', icon: Layers },
    { id: 'colors', label: 'Colores & Tema', icon: Palette },
    { id: 'payments', label: 'Pagos & Checkout', icon: CreditCard },
    { id: 'contact', label: 'Contacto & Footer', icon: ImageIcon },
    { id: 'admins', label: `Admins (${formData.admins.length})`, icon: Users },
  ] as const;

  const previewContent = (
    <div
      className="flex flex-col overflow-hidden"
      style={{
        backgroundColor: formData.backgroundColor || '#FAFAF9',
        fontFamily: `${formData.fontFamily}, sans-serif`,
      }}
    >
      {/* Announcement Bar Preview */}
      {formData.announcementText?.trim() && (
        <div
          className="px-3 py-1.5 text-center text-[10px] font-medium text-white"
          style={{ backgroundColor: formData.announcementBgColor || formData.primaryColor }}
        >
          ✨ {formData.announcementText}
        </div>
      )}

      {/* Mini Navbar */}
      <div className="flex items-center justify-between border-b border-zinc-200/80 bg-white/95 px-4 py-2.5">
        <div className="flex items-center gap-2">
          {logo ? (
            <img src={logo} alt="Logo" className="h-6 w-6 rounded object-contain bg-white p-0.5" />
          ) : (
            <div
              className="h-6 w-6 rounded flex items-center justify-center text-white font-bold text-[10px]"
              style={{ backgroundColor: formData.primaryColor }}
            >
              {formData.name.charAt(0)}
            </div>
          )}
          <span className="font-display text-xs font-bold" style={{ color: formData.primaryColor }}>
            {formData.name}
          </span>
        </div>
        <div
          className={`${btnRadClass} px-2.5 py-1 text-[10px] font-semibold text-white`}
          style={{ backgroundColor: formData.primaryColor }}
        >
          Bolsa (2)
        </div>
      </div>

      {/* Mini Hero */}
      <div
        className="relative px-5 py-7 text-white"
        style={{
          backgroundColor: formData.primaryColor,
          backgroundImage: heroBanner
            ? `linear-gradient(120deg, rgba(15,23,42,0.82), rgba(15,23,42,0.55)), url(${heroBanner})`
            : undefined,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <p className="text-[9px] font-semibold uppercase tracking-widest text-white/70">
          Tienda Oficial · {formData.name}
        </p>
        <h4 className="mt-1 font-display text-sm font-bold leading-snug">
          {formData.heroTitle || 'Bienvenido a nuestra tienda'}
        </h4>
        <p className="mt-1 text-[10px] text-white/80 line-clamp-2">
          {formData.heroSubtitle || 'Explora nuestros productos y compra seguro.'}
        </p>
        <button
          type="button"
          className={`mt-3 ${btnRadClass} px-3.5 py-1.5 text-[10px] font-semibold text-white shadow-sm`}
          style={{ backgroundColor: formData.accentColor }}
        >
          Ver Catálogo →
        </button>
      </div>

      {/* Mini Product Grid Preview */}
      <div className={`p-4 grid gap-3 ${previewMode === 'desktop' ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {[
          { name: 'Edición Signature', cat: 'Colección', price: '$149.000' },
          { name: 'Esencial Pro', cat: 'Destacado', price: '$219.000' },
        ]
          .slice(0, previewMode === 'desktop' ? 2 : 1)
          .map((item, idx) => (
            <div key={idx} className={`bg-white overflow-hidden ${cardRadClass} ${cardStyleClass}`}>
              <div
                className={`${
                  formData.cardStyle === 'editorial' ? 'aspect-square' : 'aspect-[4/3]'
                } w-full bg-zinc-100 flex items-center justify-center text-zinc-300`}
              >
                <ShoppingBag className="h-7 w-7" />
              </div>
              <div className="p-3 space-y-2">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
                  {item.cat}
                </div>
                <div className="text-xs font-bold text-zinc-900">{item.name}</div>
                <div className="flex items-center justify-between pt-1.5 border-t border-zinc-100">
                  <span className="text-xs font-bold tabular-nums text-zinc-900">
                    {item.price} {formData.currency}
                  </span>
                  <button
                    type="button"
                    className={`${btnRadClass} px-2.5 py-1 text-[10px] font-semibold text-white`}
                    style={{ backgroundColor: formData.primaryColor }}
                  >
                    Agregar
                  </button>
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-900 pb-16 flex flex-col">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white/90 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/superadmin"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-3">
            {logo ? (
              <img src={logo} alt={formData.name} className="h-8 w-8 rounded-lg object-contain border border-zinc-200 bg-white p-0.5" />
            ) : (
              <div
                className="h-8 w-8 rounded-lg text-white font-bold text-xs flex items-center justify-center"
                style={{ backgroundColor: formData.primaryColor }}
              >
                {formData.name.charAt(0)}
              </div>
            )}
            <div>
              <h1 className="font-display text-base font-bold text-zinc-900">
                Studio White-Label: {formData.name}
              </h1>
              <p className="text-xs text-zinc-500">
                Personalización visual y comercial en tiempo real
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={formData.customDomain ? `https://${formData.customDomain}` : `/t/${formData.slug}`}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            <span>Ver Tienda Pública</span>
          </a>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
          </motion.button>
        </div>
      </header>

      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="bg-emerald-600 text-white text-center py-2 text-xs font-medium shadow-xs"
          >
            {successMsg}
          </motion.div>
        )}
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="bg-red-600 text-white text-center py-2 text-xs font-medium shadow-xs"
          >
            {errorMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Split Screen */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 max-w-[1600px] w-full mx-auto p-4 sm:p-6 lg:p-8 gap-8">
        {/* Left Column: Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* Tabs with Framer Motion layoutId */}
          <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xs">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative z-10 flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                    active ? 'text-white' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="editor-tab-indicator"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-zinc-900 shadow-xs"
                    />
                  )}
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === 'brand' && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-6">
                  <h3 className="font-display text-base font-bold text-zinc-900">
                    Configuración de Marca, Anuncios y Hero
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Nombre de la Tienda</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Slug URL</label>
                      <input
                        type="text"
                        value={formData.slug}
                        onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Dominio Personalizado</label>
                      <input
                        type="text"
                        placeholder="ej. tienda.com"
                        value={formData.customDomain ?? ''}
                        onChange={(e) => setFormData({ ...formData, customDomain: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Moneda</label>
                      <select
                        value={formData.currency}
                        onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none bg-white"
                      >
                        <option value="COP">COP ($)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="MXN">MXN ($)</option>
                      </select>
                    </div>
                  </div>

                  {/* Announcement Bar Config */}
                  <div className="border-t border-zinc-100 pt-6 space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Barra Promocional Superior
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-700">Texto del Anuncio</label>
                        <input
                          type="text"
                          placeholder="ej. Envío gratis por compras superiores a $150.000"
                          value={formData.announcementText ?? ''}
                          onChange={(e) => setFormData({ ...formData, announcementText: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Color de Barra</label>
                        <div className="mt-1 flex items-center gap-2">
                          <input
                            type="color"
                            value={formData.announcementBgColor}
                            onChange={(e) => setFormData({ ...formData, announcementBgColor: e.target.value })}
                            className="h-9 w-11 rounded border border-zinc-200 cursor-pointer p-0.5"
                          />
                          <input
                            type="text"
                            value={formData.announcementBgColor}
                            onChange={(e) => setFormData({ ...formData, announcementBgColor: e.target.value })}
                            className="w-full rounded-lg border border-zinc-200 px-2.5 py-2 text-xs uppercase font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Multimedia */}
                  <div className="border-t border-zinc-100 pt-6 space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Archivos Multimedia</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-zinc-700">Logotipo</label>
                        {logo && <img src={logo} alt="Logo" className="h-12 w-12 rounded object-contain border border-zinc-200 bg-white p-1" />}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload('logoUrl', e)}
                          className="text-[11px] text-zinc-500 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-[11px] file:font-semibold file:bg-indigo-50 file:text-indigo-700"
                        />
                      </div>

                      <div className="space-y-2 sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-700">Hero Banner Principal</label>
                        {heroBanner && <img src={heroBanner} alt="Hero banner" className="h-20 w-full rounded-lg object-cover border border-zinc-200" />}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload('heroBannerUrl', e)}
                          className="text-[11px] text-zinc-500 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-[11px] file:font-semibold file:bg-indigo-50 file:text-indigo-700"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Hero Texts & Font */}
                  <div className="border-t border-zinc-100 pt-6 space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Contenido del Hero y Tipografía</h4>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Título Principal del Hero</label>
                      <input
                        type="text"
                        value={formData.heroTitle ?? ''}
                        onChange={(e) => setFormData({ ...formData, heroTitle: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Subtítulo del Hero</label>
                      <textarea
                        rows={2}
                        value={formData.heroSubtitle ?? ''}
                        onChange={(e) => setFormData({ ...formData, heroSubtitle: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Tipografía de la Tienda</label>
                      <select
                        value={formData.fontFamily}
                        onChange={(e) => setFormData({ ...formData, fontFamily: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none bg-white font-medium"
                      >
                        {FONTS_LIST.map((font) => (
                          <option key={font} value={font}>{font}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'verticals' && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-zinc-900">
                        Rubro y Atributos de Producto
                      </h3>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        Define el tipo de e-commerce y las opciones dinámicas disponibles al crear productos.
                      </p>
                    </div>
                  </div>

                  {/* Business Type Cards */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold text-zinc-700">
                      Rubro de la Tienda
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {BUSINESS_PRESETS.map((preset) => {
                        const selected = formData.businessType === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                businessType: preset.id,
                                variantSchema: preset.defaultVariants.map((v) => ({
                                  name: v.name,
                                  options: [...v.options],
                                })),
                              })
                            }
                            className={`rounded-xl border p-3.5 text-left transition-all ${
                              selected
                                ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600'
                                : 'border-zinc-200 bg-white hover:border-zinc-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-zinc-900">{preset.label}</span>
                              {selected && (
                                <span className="text-[11px] font-semibold text-indigo-700">
                                  Activo
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-[11px] text-zinc-500">{preset.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Variant Schema Builder */}
                  <div className="border-t border-zinc-100 pt-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-semibold text-zinc-900">
                          Esquema de Variantes ({formData.variantSchema.length})
                        </h4>
                        <p className="text-[11px] text-zinc-500">
                          El administrador de la tienda podrá seleccionar estas opciones por producto.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const preset =
                            BUSINESS_PRESETS.find((p) => p.id === formData.businessType) ??
                            BUSINESS_PRESETS[4];
                          setFormData({
                            ...formData,
                            variantSchema: preset.defaultVariants.map((v) => ({
                              name: v.name,
                              options: [...v.options],
                            })),
                          });
                        }}
                        className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50"
                      >
                        Restaurar plantilla del rubro
                      </button>
                    </div>

                    <div className="space-y-3">
                      {formData.variantSchema.map((attr, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <input
                              type="text"
                              value={attr.name}
                              onChange={(e) => {
                                const next = [...formData.variantSchema];
                                next[idx] = { ...next[idx], name: e.target.value };
                                setFormData({ ...formData, variantSchema: next });
                              }}
                              placeholder="Nombre del atributo (ej. Talla)"
                              className="w-full max-w-xs rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 focus:border-indigo-600 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = formData.variantSchema.filter((_, i) => i !== idx);
                                setFormData({ ...formData, variantSchema: next });
                              }}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Quitar</span>
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {attr.options.map((opt, optIdx) => (
                              <span
                                key={`${opt}-${optIdx}`}
                                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800"
                              >
                                <span>{opt}</span>
                                <button
                                  type="button"
                                  aria-label={`Quitar opción ${opt}`}
                                  onClick={() => {
                                    const next = [...formData.variantSchema];
                                    next[idx] = {
                                      ...next[idx],
                                      options: next[idx].options.filter((_, oi) => oi !== optIdx),
                                    };
                                    setFormData({ ...formData, variantSchema: next });
                                  }}
                                  className="text-zinc-400 hover:text-red-600"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={optionDrafts[idx] ?? ''}
                              onChange={(e) =>
                                setOptionDrafts({ ...optionDrafts, [idx]: e.target.value })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  const val = (optionDrafts[idx] ?? '').trim();
                                  if (!val || attr.options.includes(val)) return;
                                  const next = [...formData.variantSchema];
                                  next[idx] = {
                                    ...next[idx],
                                    options: [...next[idx].options, val],
                                  };
                                  setFormData({ ...formData, variantSchema: next });
                                  setOptionDrafts({ ...optionDrafts, [idx]: '' });
                                }
                              }}
                              placeholder="Agregar opción (ej. XXL)..."
                              className="flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const val = (optionDrafts[idx] ?? '').trim();
                                if (!val || attr.options.includes(val)) return;
                                const next = [...formData.variantSchema];
                                next[idx] = {
                                  ...next[idx],
                                  options: [...next[idx].options, val],
                                };
                                setFormData({ ...formData, variantSchema: next });
                                setOptionDrafts({ ...optionDrafts, [idx]: '' });
                              }}
                              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                            >
                              Añadir opción
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Add New Attribute */}
                    <div className="rounded-xl border border-dashed border-zinc-300 p-4 space-y-3">
                      <p className="text-xs font-semibold text-zinc-700">Agregar nuevo atributo</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={newAttrName}
                          onChange={(e) => setNewAttrName(e.target.value)}
                          placeholder="Ej. Material, Voltaje, Sabor..."
                          className="rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={newAttrOptions}
                          onChange={(e) => setNewAttrOptions(e.target.value)}
                          placeholder="Opciones separadas por coma (ej. S, M, L)"
                          className="rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const name = newAttrName.trim();
                          const opts = newAttrOptions
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          if (!name || opts.length === 0) return;
                          setFormData({
                            ...formData,
                            variantSchema: [
                              ...formData.variantSchema,
                              { name, options: Array.from(new Set(opts)) },
                            ],
                          });
                          setNewAttrName('');
                          setNewAttrOptions('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Añadir atributo</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'colors' && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-zinc-900">Paleta, Tarjetas y Redondez</h3>
                    <span className="text-xs text-zinc-500">Paletas de 1 clic</span>
                  </div>

                  {/* Preset Palettes */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {PRESET_PALETTES.map((pal) => (
                      <button
                        key={pal.name}
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            primaryColor: pal.primary,
                            secondaryColor: pal.secondary,
                            accentColor: pal.accent,
                            backgroundColor: pal.bg,
                          })
                        }
                        className="rounded-xl border border-zinc-200 p-3 text-left hover:border-indigo-600 transition-all space-y-2 group bg-white shadow-xs"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="h-4 w-4 rounded-full border border-zinc-200" style={{ backgroundColor: pal.primary }} />
                          <span className="h-4 w-4 rounded-full border border-zinc-200" style={{ backgroundColor: pal.secondary }} />
                          <span className="h-4 w-4 rounded-full border border-zinc-200" style={{ backgroundColor: pal.accent }} />
                        </div>
                        <div className="text-xs font-bold text-zinc-800 group-hover:text-indigo-600">{pal.name}</div>
                      </button>
                    ))}
                  </div>

                  {/* Custom Color Pickers */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-zinc-100 pt-6">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Color Primario</label>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={formData.primaryColor}
                          onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                          className="h-10 w-12 rounded border border-zinc-200 cursor-pointer p-0.5"
                        />
                        <input
                          type="text"
                          value={formData.primaryColor}
                          onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs uppercase font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Color Secundario</label>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={formData.secondaryColor}
                          onChange={(e) => setFormData({ ...formData, secondaryColor: e.target.value })}
                          className="h-10 w-12 rounded border border-zinc-200 cursor-pointer p-0.5"
                        />
                        <input
                          type="text"
                          value={formData.secondaryColor}
                          onChange={(e) => setFormData({ ...formData, secondaryColor: e.target.value })}
                          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs uppercase font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Color de Acento</label>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={formData.accentColor}
                          onChange={(e) => setFormData({ ...formData, accentColor: e.target.value })}
                          className="h-10 w-12 rounded border border-zinc-200 cursor-pointer p-0.5"
                        />
                        <input
                          type="text"
                          value={formData.accentColor}
                          onChange={(e) => setFormData({ ...formData, accentColor: e.target.value })}
                          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs uppercase font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Color de Fondo General</label>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="color"
                          value={formData.backgroundColor}
                          onChange={(e) => setFormData({ ...formData, backgroundColor: e.target.value })}
                          className="h-10 w-12 rounded border border-zinc-200 cursor-pointer p-0.5"
                        />
                        <input
                          type="text"
                          value={formData.backgroundColor}
                          onChange={(e) => setFormData({ ...formData, backgroundColor: e.target.value })}
                          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs uppercase font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card Style Selector */}
                  <div className="border-t border-zinc-100 pt-6 space-y-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Estilo de Tarjetas de Producto
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {CARD_STYLES.map((style) => {
                        const selected = formData.cardStyle === style.id;
                        return (
                          <button
                            key={style.id}
                            type="button"
                            onClick={() => setFormData({ ...formData, cardStyle: style.id })}
                            className={`rounded-xl border p-3.5 text-left transition-all ${
                              selected
                                ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                                : 'border-zinc-200 bg-white hover:border-zinc-300'
                            }`}
                          >
                            <div className="text-xs font-bold text-zinc-900">{style.label}</div>
                            <div className="text-[11px] text-zinc-500 mt-0.5">{style.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Border Radius Selector */}
                  <div className="border-t border-zinc-100 pt-6 space-y-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Redondez de Interfaz y Botones
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      {RADIUS_OPTIONS.map((rad) => {
                        const selected = formData.borderRadius === rad.id;
                        return (
                          <button
                            key={rad.id}
                            type="button"
                            onClick={() => setFormData({ ...formData, borderRadius: rad.id })}
                            className={`rounded-xl border p-3 flex flex-col items-center gap-2 transition-all ${
                              selected
                                ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                                : 'border-zinc-200 bg-white hover:border-zinc-300'
                            }`}
                          >
                            <div
                              className={`h-6 w-16 border-2 border-zinc-800 bg-zinc-100 ${rad.sample}`}
                            />
                            <span className="text-xs font-semibold text-zinc-800">{rad.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'payments' && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-6">
                  <h3 className="font-display text-base font-bold text-zinc-900">Métodos de Pago y Pasarela por Tienda</h3>

                  <div className="space-y-3">
                    <label className="block text-xs font-medium text-zinc-700">Métodos Habilitados en Checkout</label>
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.activePaymentMethods.includes('TRANSFER')}
                          onChange={(e) => {
                            const methods = e.target.checked
                              ? [...formData.activePaymentMethods, 'TRANSFER']
                              : formData.activePaymentMethods.filter((m) => m !== 'TRANSFER');
                            setFormData({ ...formData, activePaymentMethods: methods });
                          }}
                          className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                        />
                        <span>Transferencia Bancaria Directa</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.activePaymentMethods.includes('MERCADOPAGO')}
                          onChange={(e) => {
                            const methods = e.target.checked
                              ? [...formData.activePaymentMethods, 'MERCADOPAGO']
                              : formData.activePaymentMethods.filter((m) => m !== 'MERCADOPAGO');
                            setFormData({ ...formData, activePaymentMethods: methods });
                          }}
                          className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                        />
                        <span>Mercado Pago</span>
                      </label>
                    </div>
                  </div>

                  <div className="border-t border-zinc-100 pt-6 space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Datos Bancarios para Transferencia</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Banco</label>
                        <input
                          type="text"
                          value={formData.bankDetails?.bankName ?? ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bankDetails: { ...(formData.bankDetails || { bankName: '', accountType: 'Ahorros', accountNumber: '', holderName: '', documentId: '' }), bankName: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Tipo de Cuenta</label>
                        <input
                          type="text"
                          value={formData.bankDetails?.accountType ?? ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bankDetails: { ...(formData.bankDetails || { bankName: '', accountType: 'Ahorros', accountNumber: '', holderName: '', documentId: '' }), accountType: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Número de Cuenta</label>
                        <input
                          type="text"
                          value={formData.bankDetails?.accountNumber ?? ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bankDetails: { ...(formData.bankDetails || { bankName: '', accountType: 'Ahorros', accountNumber: '', holderName: '', documentId: '' }), accountNumber: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Titular de la Cuenta</label>
                        <input
                          type="text"
                          value={formData.bankDetails?.holderName ?? ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bankDetails: { ...(formData.bankDetails || { bankName: '', accountType: 'Ahorros', accountNumber: '', holderName: '', documentId: '' }), holderName: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-700">NIT o Cédula</label>
                        <input
                          type="text"
                          value={formData.bankDetails?.documentId ?? ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bankDetails: { ...(formData.bankDetails || { bankName: '', accountType: 'Ahorros', accountNumber: '', holderName: '', documentId: '' }), documentId: e.target.value },
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-zinc-100 pt-6 space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Credenciales Mercado Pago</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Public Key</label>
                        <input
                          type="text"
                          placeholder="APP_USR-..."
                          value={formData.mercadopagoPublicKey ?? ''}
                          onChange={(e) => setFormData({ ...formData, mercadopagoPublicKey: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Access Token</label>
                        <input
                          type="password"
                          placeholder="APP_USR-..."
                          value={formData.mercadopagoAccessToken ?? ''}
                          onChange={(e) => setFormData({ ...formData, mercadopagoAccessToken: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'contact' && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-6">
                  <h3 className="font-display text-base font-bold text-zinc-900">Información de Contacto y Footer</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Número de WhatsApp</label>
                      <input
                        type="text"
                        placeholder="ej. +573001234567"
                        value={formData.whatsappNumber ?? ''}
                        onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700">Correo de Contacto</label>
                      <input
                        type="email"
                        placeholder="soporte@tienda.com"
                        value={formData.contactEmail ?? ''}
                        onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-zinc-700">URL de Instagram</label>
                      <input
                        type="text"
                        placeholder="https://instagram.com/tu_tienda"
                        value={formData.instagramUrl ?? ''}
                        onChange={(e) => setFormData({ ...formData, instagramUrl: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700">Texto del Pie de Página (Footer)</label>
                    <textarea
                      rows={3}
                      value={formData.footerText ?? ''}
                      onChange={(e) => setFormData({ ...formData, footerText: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'admins' && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-6">
                  <h3 className="font-display text-base font-bold text-zinc-900">Administradores Asignados</h3>
                  <div className="space-y-3">
                    {formData.admins.map((admin) => (
                      <div key={admin.id} className="flex items-center justify-between rounded-xl border border-zinc-200 p-4 bg-zinc-50/50">
                        <div>
                          <div className="font-display font-bold text-zinc-900 text-sm">{admin.fullName}</div>
                          <div className="text-xs text-zinc-500">{admin.email} {admin.phone ? `• ${admin.phone}` : ''}</div>
                        </div>
                        <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                          ADMIN
                        </span>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleCreateAdmin} className="border-t border-zinc-100 pt-6 space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Asignar Nuevo Administrador</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Nombre Completo *</label>
                        <input
                          type="text"
                          required
                          value={newAdminFullName}
                          onChange={(e) => setNewAdminFullName(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Correo Electrónico *</label>
                        <input
                          type="email"
                          required
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Contraseña *</label>
                        <input
                          type="text"
                          required
                          value={newAdminPassword}
                          onChange={(e) => setNewAdminPassword(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700">Teléfono</label>
                        <input
                          type="text"
                          value={newAdminPhone}
                          onChange={(e) => setNewAdminPhone(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={creatingAdmin}
                      className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors shadow-sm disabled:opacity-50"
                    >
                      {creatingAdmin ? 'Creando admin...' : 'Añadir Administrador'}
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Column: Live Studio Preview with Desktop / iPhone Toggle */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <h3 className="font-display text-sm font-bold text-zinc-900">Vista Previa en Vivo</h3>
              </div>

              {/* Desktop / Mobile Switcher */}
              <div className="relative flex items-center rounded-lg bg-zinc-100 p-0.5 text-xs font-medium">
                {(['desktop', 'mobile'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPreviewMode(mode)}
                    className={`relative z-10 flex items-center gap-1.5 px-3 py-1 rounded-md transition-colors ${
                      previewMode === mode ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'
                    }`}
                  >
                    {previewMode === mode && (
                      <motion.span
                        layoutId="preview-device-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="absolute inset-0 -z-10 rounded-md bg-white shadow-xs"
                      />
                    )}
                    {mode === 'desktop' ? (
                      <>
                        <Monitor className="h-3.5 w-3.5" />
                        <span>Desktop</span>
                      </>
                    ) : (
                      <>
                        <Smartphone className="h-3.5 w-3.5" />
                        <span>Mobile</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {previewMode === 'desktop' ? (
                <motion.div
                  key="desktop"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden rounded-xl border border-zinc-200 shadow-md"
                >
                  {/* Browser Chrome */}
                  <div className="flex items-center gap-2 border-b border-zinc-200 bg-zinc-100 px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <div className="mx-auto rounded bg-white px-4 py-0.5 text-[10px] text-zinc-500 border border-zinc-200/80">
                      https://{formData.customDomain || `${formData.slug}.mitienda.com`}
                    </div>
                  </div>
                  {previewContent}
                </motion.div>
              ) : (
                <motion.div
                  key="mobile"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="mx-auto w-[300px] rounded-[40px] border-[8px] border-zinc-900 bg-zinc-900 p-1.5 shadow-2xl"
                >
                  <div className="overflow-hidden rounded-[30px] bg-white">
                    {/* Dynamic Island */}
                    <div className="flex items-center justify-center bg-white pt-2 pb-1">
                      <div className="h-4 w-20 rounded-full bg-zinc-900" />
                    </div>
                    <div className="max-h-[460px] overflow-y-auto">{previewContent}</div>
                    {/* Home indicator */}
                    <div className="flex items-center justify-center bg-white py-2">
                      <div className="h-1 w-24 rounded-full bg-zinc-300" />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="text-[11px] text-zinc-500 text-center">
              Estilo: <strong className="text-zinc-800">{formData.cardStyle}</strong> · Bordes:{' '}
              <strong className="text-zinc-800">{formData.borderRadius}</strong> · Fuente:{' '}
              <strong className="text-zinc-800">{formData.fontFamily}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
