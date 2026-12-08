'use client';

import { use, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import StoreHomePage from './page';

export default function StoreSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const { setStoreSlug } = useStore();

  useEffect(() => {
    if (resolvedParams.slug) {
      setStoreSlug(resolvedParams.slug);
    }
  }, [resolvedParams.slug, setStoreSlug]);

  return <StoreHomePage />;
}
