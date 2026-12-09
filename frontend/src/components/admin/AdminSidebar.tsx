'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Settings,
  ShieldCheck,
  Store,
  Ticket,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';

interface AdminSidebarProps {
  open: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
  { href: '/admin', label: 'Resumen', icon: LayoutDashboard, exact: true },
  { href: '/admin/pedidos', label: 'Pedidos', icon: ClipboardList, exact: false },
  { href: '/admin/productos', label: 'Catálogo', icon: Package, exact: false },
  { href: '/admin/cupones', label: 'Cupones', icon: Ticket, exact: false },
  { href: '/admin/envios', label: 'Zonas de envío', icon: MapPin, exact: false },
  { href: '/admin/configuracion', label: 'Configuración', icon: Settings, exact: false },
];

export function AdminSidebar({ open, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { config, storeSlug } = useStore();

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : Boolean(pathname?.startsWith(href));

  const storefrontSlug = config.slug ?? storeSlug ?? 'default';
  const storefrontHref = `/t/${storefrontSlug}`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-zinc-200">
      <div>
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <Link href="/admin" className="font-display text-base font-bold text-primary truncate">
            {config.storeName}
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="rounded p-1 text-zinc-500 hover:bg-zinc-100 lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-primary text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {user?.role === 'SUPERADMIN' && (
            <Link
              href="/superadmin"
              onClick={onClose}
              className="mt-4 flex items-center gap-3 rounded-md border border-accent bg-zinc-50 px-3 py-2.5 text-sm font-semibold text-accent hover:bg-accent hover:text-white transition-colors"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Panel Superadmin</span>
            </Link>
          )}
        </nav>
      </div>

      <div className="border-t border-zinc-200 p-4 space-y-3">
        <div className="text-xs">
          <p className="font-semibold text-zinc-900 truncate">{user?.fullName}</p>
          <p className="text-zinc-500">{user?.role}</p>
        </div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <Link
            href={storefrontHref}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-primary"
          >
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ver tienda</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Salir</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-black/40">
          <aside className="h-full w-64">{sidebarContent}</aside>
          <div className="flex-1" onClick={onClose} />
        </div>
      )}
    </>
  );
}
