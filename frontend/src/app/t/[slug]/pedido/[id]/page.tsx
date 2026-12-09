'use client';

import { use, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import { OrderTrackingView } from '@/components/OrderTrackingView';

export default function StoreSlugPedidoPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const resolved = use(params);
  const { setStoreSlug } = useStore();

  useEffect(() => {
    if (resolved.slug) {
      setStoreSlug(resolved.slug);
    }
  }, [resolved.slug, setStoreSlug]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <OrderTrackingView orderId={resolved.id} />
    </div>
  );
}
