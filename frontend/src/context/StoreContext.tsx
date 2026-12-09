'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, sanitizeHttpUrl, getActiveStoreSlug, setActiveStoreSlug } from '@/lib/api';
import { getDefaultHomeSectionsClient, resolveFontCssFamily } from '@/lib/themePresets';
import { StoreConfigPublic } from '@/types/store';

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

const DEFAULT_CONFIG: StoreConfigPublic = {
  storeName: 'Atelier Store',
  businessType: 'general',
  variantSchema: null,
  themePreset: 'minimal-luxe',
  freeShippingThreshold: null,
  homeSections: null,
  logoUrl: null,
  primaryColor: '#0F172A',
  secondaryColor: '#334155',
  accentColor: '#2563EB',
  backgroundColor: '#FAFAF9',
  fontFamily: 'Plus Jakarta Sans',
  announcementText: null,
  announcementBgColor: '#0F172A',
  cardStyle: 'elevated',
  borderRadius: 'rounded',
  currency: 'COP',
  whatsappNumber: null,
  contactEmail: null,
  instagramUrl: null,
  footerText: null,
  bankDetails: null,
  mercadopagoPublicKey: null,
  activePaymentMethods: ['TRANSFER'],
};

interface StoreContextValue {
  config: StoreConfigPublic;
  loading: boolean;
  storeSlug: string;
  setStoreSlug: (slug: string) => void;
  refreshConfig: () => Promise<void>;
  activeProductName: string | null;
  setActiveProductName: (name: string | null) => void;
}

const StoreContext = createContext<StoreContextValue>({
  config: DEFAULT_CONFIG,
  loading: true,
  storeSlug: 'default',
  setStoreSlug: () => {},
  refreshConfig: async () => {},
  activeProductName: null,
  setActiveProductName: () => {},
});

function applyBrandTokens(config: StoreConfigPublic): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (config.primaryColor && HEX_COLOR_REGEX.test(config.primaryColor)) {
    root.style.setProperty('--color-primary', config.primaryColor);
  }
  if (config.secondaryColor && HEX_COLOR_REGEX.test(config.secondaryColor)) {
    root.style.setProperty('--color-secondary', config.secondaryColor);
  }
  if (config.accentColor && HEX_COLOR_REGEX.test(config.accentColor)) {
    root.style.setProperty('--color-accent', config.accentColor);
  }
  if (config.backgroundColor && HEX_COLOR_REGEX.test(config.backgroundColor)) {
    root.style.setProperty('--color-bg', config.backgroundColor);
  }

  const resolvedFonts = resolveFontCssFamily(config.fontFamily);
  root.style.setProperty('--font-display', resolvedFonts.display);
  root.style.setProperty('--font-sans', resolvedFonts.body);
  root.style.setProperty('--font-family', resolvedFonts.body);

  const radiusMap = {
    sharp: { card: '0px', btn: '2px' },
    rounded: { card: '12px', btn: '8px' },
    pill: { card: '24px', btn: '9999px' },
  };
  const rad = radiusMap[config.borderRadius ?? 'rounded'] ?? radiusMap.rounded;
  root.style.setProperty('--radius-card', rad.card);
  root.style.setProperty('--radius-button', rad.btn);

  if (config.themePreset) {
    root.setAttribute('data-theme-preset', config.themePreset);
  }

  if (config.storeName) {
    document.title = config.storeName;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<StoreConfigPublic>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [storeSlug, setStoreSlugState] = useState<string>('default');
  const [activeProductName, setActiveProductName] = useState<string | null>(null);

  const fetchConfig = useCallback(async (slug: string) => {
    setLoading(true);
    try {
      const remote = await apiFetch<StoreConfigPublic>(`/api/config/public`, {
        headers: { 'x-store-slug': slug },
      });
      const sanitized: StoreConfigPublic = {
        ...remote,
        logoUrl: sanitizeHttpUrl(remote.logoUrl),
        heroBannerUrl: sanitizeHttpUrl(remote.heroBannerUrl),
        faviconUrl: sanitizeHttpUrl(remote.faviconUrl),
        homeSections:
          Array.isArray(remote.homeSections) && remote.homeSections.length > 0
            ? remote.homeSections
            : getDefaultHomeSectionsClient({
                storeName: remote.storeName,
                heroTitle: remote.heroTitle,
                heroSubtitle: remote.heroSubtitle,
                heroBannerUrl: remote.heroBannerUrl,
                themePreset: remote.themePreset,
              }),
      };
      setConfig(sanitized);
      applyBrandTokens(sanitized);
    } catch {
      setConfig(DEFAULT_CONFIG);
      applyBrandTokens(DEFAULT_CONFIG);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const slug = getActiveStoreSlug();
    setStoreSlugState(slug);
    fetchConfig(slug);
  }, [fetchConfig]);

  const setStoreSlug = useCallback((slug: string) => {
    setActiveStoreSlug(slug);
    setStoreSlugState(slug);
    fetchConfig(slug);
  }, [fetchConfig]);

  const refreshConfig = useCallback(async () => {
    await fetchConfig(storeSlug);
  }, [fetchConfig, storeSlug]);

  return (
    <StoreContext.Provider
      value={{
        config,
        loading,
        storeSlug,
        setStoreSlug,
        refreshConfig,
        activeProductName,
        setActiveProductName,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  return useContext(StoreContext);
}
