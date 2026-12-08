'use client';

import { useStore } from '@/context/StoreContext';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { Store, Shield, LayoutDashboard } from 'lucide-react';

export function FloatingStoreSwitcher() {
  const { storeSlug, setStoreSlug } = useStore();
  const { user, isAdmin } = useAuth();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full border border-zinc-200 bg-white/95 px-4 py-2.5 shadow-xl backdrop-blur text-xs">
      <div className="flex items-center gap-1.5 text-zinc-700 font-medium">
        <Store className="h-4 w-4 text-primary" />
        <span className="hidden sm:inline">Tienda Demo:</span>
      </div>

      <div className="flex items-center gap-1 bg-zinc-100 p-0.5 rounded-full">
        <button
          type="button"
          onClick={() => setStoreSlug('default')}
          className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
            storeSlug === 'default'
              ? 'bg-primary text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          Atelier (default)
        </button>
        <button
          type="button"
          onClick={() => setStoreSlug('urban-style')}
          className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
            storeSlug === 'urban-style'
              ? 'bg-primary text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          Urban Style
        </button>
      </div>

      <div className="h-4 w-px bg-zinc-200 mx-1" />

      {user?.role === 'SUPERADMIN' ? (
        <Link
          href="/superadmin"
          className="flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-white font-medium hover:bg-indigo-700 transition-colors"
        >
          <Shield className="h-3.5 w-3.5" />
          <span>Superadmin</span>
        </Link>
      ) : isAdmin ? (
        <Link
          href="/admin"
          className="flex items-center gap-1 rounded-full bg-zinc-900 px-3 py-1 text-white font-medium hover:bg-zinc-800 transition-colors"
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          <span>Admin</span>
        </Link>
      ) : (
        <Link
          href="/login"
          className="flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1 text-zinc-700 font-medium hover:bg-zinc-50 transition-colors"
        >
          <span>Login Admin</span>
        </Link>
      )}
    </div>
  );
}
