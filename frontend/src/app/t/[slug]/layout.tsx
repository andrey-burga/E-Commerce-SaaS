'use client';

import { use, useEffect } from 'react';
import Link from 'next/link';
import { Store } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { StoreShell } from '@/components/store/StoreShell';

export default function StoreSlugLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = use(params);
  const { config, loading, setStoreSlug } = useStore();
  const requestedSlug = (resolvedParams.slug || '').trim().toLowerCase();

  useEffect(() => {
    if (requestedSlug) {
      setStoreSlug(requestedSlug);
    }
  }, [requestedSlug, setStoreSlug]);

  const resolvedSlug = (config.slug || '').trim().toLowerCase();
  const isMismatch = !loading && Boolean(requestedSlug) && resolvedSlug !== requestedSlug;

  if (isMismatch) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAF9] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-100 text-zinc-500">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-zinc-900">Tienda no encontrada</h1>
          <p className="text-sm text-zinc-600">
            No encontramos una tienda activa asociada a <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-mono">/t/{requestedSlug}</code>.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors"
          >
            Volver a la plataforma
          </Link>
        </div>
      </div>
    );
  }

  return <StoreShell>{children}</StoreShell>;
}
