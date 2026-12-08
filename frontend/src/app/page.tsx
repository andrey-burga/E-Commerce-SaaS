'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Store,
  Zap,
  CreditCard,
  Truck,
  Palette,
  CheckCircle2,
  ArrowRight,
  Menu,
  X,
  ChevronDown,
  Lock,
  Sparkles,
} from 'lucide-react';
import { StoreCatalog } from '@/components/StoreCatalog';
import { StoreHero } from '@/components/StoreHero';
import { StoreShell } from '@/components/store/StoreShell';
import { useStore } from '@/context/StoreContext';

const PLANS = [
  {
    name: 'Plan Emprendedor',
    price: '$49.000',
    period: 'mes',
    desc: 'Ideal para negocios que inician y quieren vender por internet de forma profesional.',
    features: [
      'Tienda en /t/tu-marca',
      'Catálogo ilimitado de productos',
      'Pagos por transferencia bancaria',
      'Panel de administración de pedidos',
      'Soporte por email',
    ],
    popular: false,
    badge: 'Inicio rápido',
  },
  {
    name: 'Plan Negocio',
    price: '$99.000',
    period: 'mes',
    desc: 'Para marcas en crecimiento que exigen pasarela de pagos y personalización total.',
    features: [
      'Todo lo del Plan Emprendedor',
      'Integración con Mercado Pago',
      'Zonas de envío por ciudad/departamento',
      'Personalización completa de colores y logo',
      'Métricas y gráficos de ventas avanzados',
      'Soporte prioritario via WhatsApp',
    ],
    popular: true,
    badge: 'Más popular',
  },
  {
    name: 'Plan Marca Propia',
    price: '$199.000',
    period: 'mes',
    desc: 'Solución enterprise con dominio propio y máxima exclusividad.',
    features: [
      'Todo lo del Plan Negocio',
      'Dominio propio (.com / .co incluido)',
      'Duplicador de tiendas y multi-tenant',
      'Configuración asistida y migración',
      'Gerente de cuenta dedicado',
    ],
    popular: false,
    badge: 'Pro & Enterprise',
  },
];

const FAQS = [
  {
    q: '¿Necesito conocimientos de programación para crear mi tienda?',
    a: 'Ninguno. Nuestra plataforma está diseñada para que cualquier emprendedor configure su tienda, suba sus productos y comience a vender en menos de 10 minutos.',
  },
  {
    q: '¿Cómo funcionan los pagos y comisiones?',
    a: 'No cobramos ninguna comisión por tus ventas. Puedes recibir pagos mediante transferencia bancaria directa (con comprobante) o conectar tu cuenta de Mercado Pago.',
  },
  {
    q: '¿Puedo usar mi propio dominio o subdominio?',
    a: 'Sí. Todos los planes incluyen tu dirección limpia en /t/tu-tienda, y los planes superiores permiten conectar dominios personalizados (ej. tudominio.com).',
  },
  {
    q: '¿Cómo obtengo mi tienda tras elegir un plan?',
    a: 'Haz clic en el botón del plan deseado para contactar a nuestro equipo por WhatsApp o solicitar tu alta inmediata con nuestro Superadmin.',
  },
];

export default function SaaSCommercialLanding() {
  const { config, setStoreSlug } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showStorefront, setShowStorefront] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryStore = params.get('store')?.trim();
    const currentHost = window.location.hostname.trim().toLowerCase();
    const isCustomDomain =
      Boolean(config.customDomain) && config.customDomain?.trim().toLowerCase() === currentHost;

    if (queryStore) {
      setStoreSlug(queryStore);
      setShowStorefront(true);
    } else if (isCustomDomain) {
      setShowStorefront(true);
    } else {
      setShowStorefront(false);
    }
  }, [config.customDomain, setStoreSlug]);

  if (showStorefront) {
    return (
      <StoreShell>
        <StoreHero />
        <StoreCatalog />
      </StoreShell>
    );
  }

  const salesWhatsapp = process.env.NEXT_PUBLIC_SALES_WHATSAPP || '573001234567';

  function handlePlanAction(planName: string) {
    const text = encodeURIComponent(`Hola! Me interesa adquirir el ${planName} para mi tienda online en la plataforma SaaS.`);
    window.open(`https://wa.me/${salesWhatsapp}?text=${text}`, '_blank');
  }

  return (
    <div className="min-h-screen bg-white text-zinc-900 selection:bg-indigo-600 selection:text-white">
      {/* Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/20">
              <Store className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight text-zinc-900">
              SaaS<span className="text-indigo-600">Store</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-600">
            <a href="#beneficios" className="hover:text-indigo-600 transition-colors">
              Beneficios
            </a>
            <a href="#caracteristicas" className="hover:text-indigo-600 transition-colors">
              Características
            </a>
            <a href="#planes" className="hover:text-indigo-600 transition-colors">
              Planes y Precios
            </a>
            <a href="#faq" className="hover:text-indigo-600 transition-colors">
              Preguntas Frecuentes
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Iniciar sesión</span>
            </Link>
            <a
              href="#planes"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Crear mi tienda</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden rounded-lg p-2 text-zinc-700 hover:bg-zinc-100"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-b border-zinc-200 bg-white px-4 py-6 md:hidden space-y-4"
            >
              <nav className="flex flex-col space-y-3 text-sm font-medium text-zinc-700">
                <a href="#beneficios" onClick={() => setMobileMenuOpen(false)}>Beneficios</a>
                <a href="#caracteristicas" onClick={() => setMobileMenuOpen(false)}>Características</a>
                <a href="#planes" onClick={() => setMobileMenuOpen(false)}>Planes y Precios</a>
                <a href="#faq" onClick={() => setMobileMenuOpen(false)}>Preguntas Frecuentes</a>
              </nav>
              <div className="pt-4 border-t border-zinc-100 flex flex-col gap-2">
                <Link
                  href="/login"
                  className="flex items-center justify-center gap-2 rounded-lg border border-zinc-200 px-4 py-2.5 text-xs font-semibold text-zinc-800"
                >
                  Iniciar sesión
                </Link>
                <a
                  href="#planes"
                  className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Crear mi tienda
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-20 pb-24 sm:pt-28 sm:pb-32 lg:pb-40">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_40%_at_50%_20%,rgba(99,102,241,0.08)_0%,transparent_100%)]" />
          
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-4 py-1.5 text-xs font-semibold text-indigo-800 backdrop-blur"
            >
              <Zap className="h-3.5 w-3.5 text-indigo-600" />
              <span>Plataforma e-commerce multi-tienda de alta conversión</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="mx-auto max-w-4xl font-display text-4xl font-extrabold tracking-tight text-zinc-900 sm:text-6xl lg:text-7xl"
            >
              Lanza tu propia tienda online profesional <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">en minutos</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2 }}
              className="mx-auto max-w-2xl text-base sm:text-lg text-zinc-600"
            >
              Sin código ni complicaciones. Obtén tu propia URL limpia <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-mono font-bold text-indigo-600">/t/tu-marca</code>, recibe pagos seguros por transferencia o Mercado Pago y administra tus pedidos al instante.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2"
            >
              <a
                href="#planes"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 transition-all hover:scale-[1.02]"
              >
                <span>Solicitar mi tienda ahora</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#caracteristicas"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-7 py-3.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors"
              >
                <span>Ver características</span>
              </a>
            </motion.div>

            {/* Visual Mockup Preview */}
            <motion.div
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4 }}
              className="pt-12 mx-auto max-w-5xl"
            >
              <div className="relative rounded-2xl border border-zinc-200/80 bg-zinc-900 p-2 shadow-2xl sm:p-4">
                <div className="flex items-center justify-between pb-3 px-2">
                  <div className="flex items-center gap-1.5">
                    <div className="h-3 w-3 rounded-full bg-red-500" />
                    <div className="h-3 w-3 rounded-full bg-amber-500" />
                    <div className="h-3 w-3 rounded-full bg-emerald-500" />
                  </div>
                  <div className="rounded-md bg-zinc-800 px-4 py-1 text-[11px] font-mono text-zinc-400">
                    https://tu-plataforma.com/t/boutique-exclusiva
                  </div>
                  <div className="w-10" />
                </div>
                <div className="overflow-hidden rounded-xl bg-gradient-to-br from-zinc-50 to-zinc-100 p-8 text-left shadow-inner">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
                      <div className="h-32 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                        Foto Producto 1
                      </div>
                      <div className="font-bold text-zinc-900">Audífonos Studio Pro</div>
                      <div className="text-sm font-semibold text-indigo-600">$429.000 COP</div>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
                      <div className="h-32 rounded-lg bg-violet-50 flex items-center justify-center text-violet-600 font-bold">
                        Foto Producto 2
                      </div>
                      <div className="font-bold text-zinc-900">Teclado Mecánico RGB</div>
                      <div className="text-sm font-semibold text-indigo-600">$359.000 COP</div>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
                      <div className="h-32 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 font-bold">
                        Foto Producto 3
                      </div>
                      <div className="font-bold text-zinc-900">Hoodie Oversized Black</div>
                      <div className="text-sm font-semibold text-indigo-600">$220.000 COP</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Bento Grid Features */}
        <section id="caracteristicas" className="py-24 bg-zinc-50 border-y border-zinc-200/80">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
            <div className="text-center space-y-4 max-w-3xl mx-auto">
              <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                Todo lo que necesitas para escalar tu negocio digital
              </h2>
              <p className="text-base text-zinc-600">
                Una arquitectura robusta diseñada para ofrecer la máxima velocidad de carga y una experiencia de compra impecable en cualquier dispositivo.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 font-bold">
                  <Palette className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-zinc-900">White-Label 100% Personalizado</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Configura los colores corporativos de tu marca, tipografía, logotipos y banners directamente desde tu panel con vista previa instantánea.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 font-bold">
                  <CreditCard className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-zinc-900">Pagos Seguros y Flexibles</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Permite a tus clientes pagar por transferencia bancaria subiendo su comprobante o integra Mercado Pago para cobros con tarjeta y PSE.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 font-bold">
                  <Truck className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-zinc-900">Zonas de Envío y Pedidos</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Define tarifas de envío personalizadas por ciudad o departamento y gestiona el ciclo de vida de cada orden desde un panel intuitivo.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Plans */}
        <section id="planes" className="py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
            <div className="text-center space-y-4 max-w-3xl mx-auto">
              <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                Planes transparentes para cada etapa
              </h2>
              <p className="text-base text-zinc-600">
                Elige el plan perfecto y comienza a vender hoy mismo sin comisiones por transacción.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              {PLANS.map((plan, idx) => (
                <div
                  key={idx}
                  className={`relative rounded-3xl border bg-white p-8 shadow-sm flex flex-col justify-between transition-all hover:shadow-md ${
                    plan.popular
                      ? 'border-indigo-600 ring-2 ring-indigo-600/20 shadow-xl scale-[1.02]'
                      : 'border-zinc-200'
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-4 py-1 text-xs font-semibold text-white uppercase tracking-wider shadow-md">
                      {plan.badge}
                    </div>
                  )}

                  <div className="space-y-6">
                    <div>
                      <h3 className="font-display text-xl font-bold text-zinc-900">{plan.name}</h3>
                      <p className="mt-2 text-xs text-zinc-500 leading-relaxed">{plan.desc}</p>
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="font-display text-4xl font-extrabold text-zinc-900">{plan.price}</span>
                      <span className="text-xs text-zinc-500 font-medium">/ {plan.period}</span>
                    </div>

                    <ul className="space-y-3 text-xs text-zinc-600 pt-2 border-t border-zinc-100">
                      {plan.features.map((feat, fIdx) => (
                        <li key={fIdx} className="flex items-center gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-8">
                    <button
                      type="button"
                      onClick={() => handlePlanAction(plan.name)}
                      className={`w-full rounded-xl py-3 text-xs font-semibold shadow-xs transition-all ${
                        plan.popular
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/25'
                          : 'bg-zinc-900 text-white hover:bg-zinc-800'
                      }`}
                    >
                      Solicitar {plan.name}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-24 bg-zinc-50 border-t border-zinc-200/80">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center space-y-4">
              <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-900">
                Preguntas Frecuentes
              </h2>
              <p className="text-sm text-zinc-600">
                Todo lo que necesitas saber sobre nuestra plataforma SaaS.
              </p>
            </div>

            <div className="space-y-4">
              {FAQS.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full flex items-center justify-between p-5 text-left font-display font-bold text-zinc-900 text-sm hover:bg-zinc-50 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-zinc-500 transition-transform ${
                        openFaq === idx ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <div className="px-5 pb-5 text-xs text-zinc-600 leading-relaxed border-t border-zinc-100 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-xs">
              S
            </div>
            <span className="font-display font-bold text-zinc-900 text-sm">SaaSStore · E-commerce Multi-Tenant</span>
          </div>

          <div className="flex items-center gap-6 text-xs text-zinc-500">
            <Link href="/login" className="hover:text-zinc-900 transition-colors">
              Portal Administradores
            </Link>
            <a href="#planes" className="hover:text-zinc-900 transition-colors">
              Precios
            </a>
            <a href="#faq" className="hover:text-zinc-900 transition-colors">
              Ayuda
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
