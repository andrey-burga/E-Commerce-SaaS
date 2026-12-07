'use client';

import { useState } from 'react';
import { Package } from 'lucide-react';
import { sanitizeHttpUrl } from '@/lib/api';

interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
}

export function ProductImage({ src, alt, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeHttpUrl(src);

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-100 px-4 text-center text-zinc-400 ${className}`}
      >
        <Package className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
        <span className="line-clamp-1 text-xs font-medium text-zinc-500">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
