'use client';

import { use, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import { CheckoutForm } from '@/components/CheckoutForm';

export default function StoreSlugCheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolved = use(params);
  const { setStoreSlug } = useStore();

  useEffect(() => {
    if (resolved.slug) {
      setStoreSlug(resolved.slug);
    }
  }, [resolved.slug, setStoreSlug]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
        Finalizar compra
      </h1>
      <CheckoutForm />
    </div>
  );
}
