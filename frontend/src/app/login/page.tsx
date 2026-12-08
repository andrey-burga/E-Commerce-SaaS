'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';
import { sanitizeHttpUrl } from '@/lib/api';
import { Shield, LayoutDashboard, KeyRound } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { config } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logoUrl = sanitizeHttpUrl(config.logoUrl);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const user = await login(email, password);
      if (user.role === 'SUPERADMIN') {
        router.push('/superadmin');
      } else if (user.role === 'ADMIN') {
        router.push('/admin');
      } else {
        router.push('/');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(type: 'superadmin' | 'admin') {
    if (type === 'superadmin') {
      setEmail('superadmin@saas.com');
      setPassword('SuperAdmin123!');
    } else {
      setEmail('admin@tienda.com');
      setPassword('Admin12345!');
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAF9] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-8 shadow-sm space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={config.storeName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded object-contain"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded bg-primary text-white font-bold text-sm">
                  {config.storeName.charAt(0)}
                </div>
              )}
              <span className="font-display text-base font-bold text-zinc-900">{config.storeName}</span>
            </div>
          </div>
          <h1 className="font-display text-2xl font-bold text-zinc-900">
            Acceso administrativo
          </h1>
          <p className="text-sm text-zinc-500">
            Ingresa al panel Superadmin SaaS o administra tu tienda específica.
          </p>
        </div>

        {/* Demo credentials helper */}
        <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
            <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
            <span>Accesos rápidos de prueba (Demo):</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('superadmin')}
              className="flex items-center justify-center gap-1 rounded bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 transition-colors"
            >
              <Shield className="h-3 w-3" />
              <span>Superadmin</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin')}
              className="flex items-center justify-center gap-1 rounded bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 transition-colors"
            >
              <LayoutDashboard className="h-3 w-3" />
              <span>Admin Tienda</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700">Correo electrónico</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ej. superadmin@saas.com"
              className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700">Contraseña</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {submitting ? 'Verificando...' : 'Iniciar sesión'}
          </button>
        </form>

        <div className="border-t border-zinc-100 pt-4 text-center">
          <Link href="/" className="text-xs font-medium text-zinc-500 hover:text-primary">
            ← Volver a la tienda pública
          </Link>
        </div>
      </div>
    </div>
  );
}
