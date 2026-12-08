'use client';

import { use, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import { ProductDetailView } from '@/components/ProductDetailView';

export default function StoreSlugProductPage({
  params,
}: {
  params: Promise<{ slug: string; productSlug?: string }>;
}) {
  const resolved = use(params);
  const { setStoreSlug } = useStore();

  useEffect(() => {
    if (resolved.slug) {
      setStoreSlug(resolved.slug);
    }
  }, [resolved.slug, setStoreSlug]);

  return <ProductDetailView slug={resolved.productSlug ?? ''} />;
}
