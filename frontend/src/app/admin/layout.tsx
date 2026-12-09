'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Menu, Shield, Store as StoreIcon, ExternalLink } from 'lucide-react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { useAuth } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';
import { apiFetch, setActiveStoreId, getActiveStoreId } from '@/lib/api';

interface StoreListItem {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, token, isAdmin } = useAuth();
  const { setStoreSlug } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stores, setStores] = useState<StoreListItem[]>([]);
  const [currentStore, setCurrentStore] = useState<StoreListItem | null>(null);

  const fetchStoresAndCurrent = useCallback(async () => {
    if (!token || user?.role !== 'SUPERADMIN') return;
    try {
      const data = await apiFetch<StoreListItem[]>('/api/superadmin/stores', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStores(data);
      const activeId = getActiveStoreId();
      if (activeId) {
        const found = data.find((s) => s.id === activeId);
        if (found) {
          setCurrentStore(found);
          setStoreSlug(found.slug);
        } else if (data.length > 0) {
          setCurrentStore(data[0]);
          setActiveStoreId(data[0].id);
          setStoreSlug(data[0].slug);
        }
      } else if (data.length > 0) {
        setCurrentStore(data[0]);
        setActiveStoreId(data[0].id);
        setStoreSlug(data[0].slug);
      }
    } catch {
      // ignore
    }
  }, [token, user, setStoreSlug]);

  useEffect(() => {
    if (!token || !user || !isAdmin) {
      router.replace('/login');
      return;
    }
    if (user.role === 'SUPERADMIN') {
      fetchStoresAndCurrent();
    }
  }, [token, user, isAdmin, router, fetchStoresAndCurrent]);

  function handleStoreChange(storeId: string) {
    setActiveStoreId(storeId);
    const found = stores.find((s) => s.id === storeId);
    if (found) {
      setCurrentStore(found);
      setStoreSlug(found.slug);
    }
    window.location.reload();
  }

  if (!token || !user || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAF9] text-sm text-zinc-500">
        Verificando acceso administrativo...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#FAFAF9]">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menú administrativo"
              className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            {user.role === 'SUPERADMIN' ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/superadmin"
                  className="flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>← Panel Superadmin</span>
                </Link>

                {stores.length > 0 && (
                  <div className="flex items-center gap-2">
                    <StoreIcon className="h-4 w-4 text-zinc-400 hidden sm:block" />
                    <select
                      aria-label="Seleccionar tienda a gestionar"
                      value={currentStore?.id ?? ''}
                      onChange={(e) => handleStoreChange(e.target.value)}
                      className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 focus:border-indigo-600 focus:outline-none"
                    >
                      {stores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.slug})
                        </option>
                      ))}
                    </select>

                    {currentStore && (
                      <a
                        href={`/t/${currentStore.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-xs text-zinc-500 hover:text-indigo-600 transition-colors"
                        title="Ver tienda en vivo"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                <StoreIcon className="h-4 w-4 text-primary" />
                <span>Panel de Tienda · {user.email}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-medium text-zinc-500">
              {user.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
