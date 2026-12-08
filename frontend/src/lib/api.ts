const RAW_API_URL = (process.env.NEXT_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isLocalhost = host === 'localhost' || host === '127.0.0.1';
    if (!isLocalhost) {
      if (!RAW_API_URL || RAW_API_URL.includes('localhost') || RAW_API_URL.includes('127.0.0.1')) {
        return '';
      }
    }
    if (RAW_API_URL === 'http://localhost:3000' || RAW_API_URL === 'https://localhost:3000') {
      return '';
    }
  }
  return RAW_API_URL;
}

export const API_URL = RAW_API_URL;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string
  ) {
    super(message);
  }
}

export function getActiveStoreSlug(): string {
  if (typeof window === 'undefined') return 'default';
  const params = new URLSearchParams(window.location.search);
  const qStore = params.get('store');
  if (qStore) {
    localStorage.setItem('current_store_slug', qStore);
    return qStore;
  }
  return localStorage.getItem('current_store_slug') || 'default';
}

export function setActiveStoreSlug(slug: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('current_store_slug', slug);
}

export function getActiveStoreId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('current_admin_store_id');
}

export function setActiveStoreId(storeId: string | null): void {
  if (typeof window === 'undefined') return;
  if (storeId) {
    localStorage.setItem('current_admin_store_id', storeId);
  } else {
    localStorage.removeItem('current_admin_store_id');
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
  };

  if (init?.headers) {
    if (init.headers instanceof Headers) {
      init.headers.forEach((value, key) => {
        headers[key] = value;
      });
    } else if (Array.isArray(init.headers)) {
      for (const [key, value] of init.headers) {
        headers[key] = value;
      }
    } else {
      Object.assign(headers, init.headers);
    }
  }

  const storeSlug = getActiveStoreSlug();
  if (storeSlug && !headers['x-store-slug']) {
    headers['x-store-slug'] = storeSlug;
  }

  const storeId = getActiveStoreId();
  if (storeId && !headers['x-store-id']) {
    headers['x-store-id'] = storeId;
  }

  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${baseUrl}${normalizedPath}`, {
    ...init,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    error?: { message?: string; code?: string };
  } | null;

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      response.status,
      payload?.error?.message ?? 'Error al comunicarse con el servidor',
      payload?.error?.code
    );
  }

  return payload.data as T;
}

export function sanitizeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function formatCurrency(value: number | string, currency = 'COP'): string {
  const numeric = typeof value === 'string' ? Number(value) : value;
  const safeCurrency = currency || 'COP';
  try {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: safeCurrency,
      maximumFractionDigits: safeCurrency === 'COP' ? 0 : 2,
    }).format(Number.isFinite(numeric) ? numeric : 0);
  } catch {
    return `$${(Number.isFinite(numeric) ? numeric : 0).toLocaleString('es-CO')} ${safeCurrency}`;
  }
}
