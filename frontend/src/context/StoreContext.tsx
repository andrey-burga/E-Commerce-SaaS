'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, sanitizeHttpUrl } from '@/lib/api';
import { StoreConfigPublic } from '@/types/store';

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

const DEFAULT_CONFIG: StoreConfigPublic = {
  storeName: 'Atelier Store',
  logoUrl: null,
  primaryColor: '#0F172A',
  secondaryColor: '#334155',
  accentColor: '#2563EB',
  bankDetails: null,
  mercadopagoPublicKey: null,
  activePaymentMethods: ['TRANSFER'],
};

interface StoreContextValue {
  config: StoreConfigPublic;
  loading: boolean;
}

const StoreContext = createContext<StoreContextValue>({
  config: DEFAULT_CONFIG,
  loading: true,
});

function applyBrandTokens(config: StoreConfigPublic): void {
  const root = document.documentElement;
  if (HEX_COLOR_REGEX.test(config.primaryColor)) {
    root.style.setProperty('--color-primary', config.primaryColor);
  }
  if (HEX_COLOR_REGEX.test(config.secondaryColor)) {
    root.style.setProperty('--color-secondary', config.secondaryColor);
  }
  if (HEX_COLOR_REGEX.test(config.accentColor)) {
    root.style.setProperty('--color-accent', config.accentColor);
  }
  document.title = config.storeName;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<StoreConfigPublic>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    applyBrandTokens(DEFAULT_CONFIG);

    apiFetch<StoreConfigPublic>('/api/config/public')
      .then((remote) => {
        if (!active) return;
        const sanitized: StoreConfigPublic = {
          ...remote,
          logoUrl: sanitizeHttpUrl(remote.logoUrl),
        };
        setConfig(sanitized);
        applyBrandTokens(sanitized);
      })
      .catch(() => {
        if (active) applyBrandTokens(DEFAULT_CONFIG);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <StoreContext.Provider value={{ config, loading }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  return useContext(StoreContext);
}
