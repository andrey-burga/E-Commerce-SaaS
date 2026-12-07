'use client';

import Link from 'next/link';
import { useStore } from '@/context/StoreContext';

export function Footer() {
  const { config } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-medium text-zinc-800">
          {config.storeName} · © {year}
        </p>
        <div className="flex items-center gap-6">
          <Link href="/" className="hover:text-primary transition-colors">
            Catálogo
          </Link>
          <Link href="/checkout" className="hover:text-primary transition-colors">
            Checkout
          </Link>
        </div>
      </div>
    </footer>
  );
}
