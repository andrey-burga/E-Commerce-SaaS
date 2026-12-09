import { getActiveStoreSlug } from '@/lib/api';

export function getStoreBasePath(): string {
  if (typeof window === 'undefined') return '/';
  const hostname = window.location.hostname.toLowerCase();
  const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
  const queryParams = new URLSearchParams(window.location.search);
  const queryStore = queryParams.get('store');

  const pathname = window.location.pathname;
  if (pathname.startsWith('/t/')) {
    const segments = pathname.split('/');
    if (segments[2]) {
      return `/t/${segments[2]}`;
    }
  }

  if (queryStore && queryStore !== 'default') {
    return `/t/${queryStore}`;
  }

  const slug = getActiveStoreSlug();
  if (!isLocalhost && hostname !== 'localhost') {
    return '';
  }

  if (slug && slug !== 'default') {
    return `/t/${slug}`;
  }

  return '';
}

export function useStoreHref(path = ''): string {
  const basePath = getStoreBasePath();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (!basePath) {
    return cleanPath;
  }
  if (cleanPath === '/') {
    return basePath;
  }
  return `${basePath}${cleanPath}`;
}
