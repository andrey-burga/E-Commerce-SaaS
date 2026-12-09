import { z } from 'zod';

export const THEME_PRESETS = [
  'minimal-luxe',
  'editorial-fashion',
  'street-bold',
  'tech-modern',
] as const;

export type ThemePresetId = (typeof THEME_PRESETS)[number];

export const HOME_SECTION_TYPES = [
  'hero',
  'categories_grid',
  'featured_products',
  'promo_banner',
  'trust_badges',
  'testimonials',
  'faq_store',
] as const;

export type HomeSectionType = (typeof HOME_SECTION_TYPES)[number];

export type HeroVariant = 'centered-overlay' | 'split-editorial' | 'minimal-banner';

export interface HomeSectionRecord {
  id: string;
  type: HomeSectionType;
  enabled: boolean;
  order: number;
  settings: Record<string, unknown>;
}

const optionalUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (v) => v === '' || v.startsWith('https://') || v.startsWith('http://'),
    'Solo se permiten URLs http o https'
  )
  .nullable()
  .optional();

const homeSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.enum(HOME_SECTION_TYPES),
  enabled: z.boolean(),
  order: z.number().int().min(0).max(50),
  settings: z.record(z.string(), z.unknown()).default({}),
});

export const homeSectionsArrayValidator = z
  .array(homeSectionSchema)
  .max(20)
  .superRefine((sections, ctx) => {
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i].settings ?? {};
      for (const urlField of ['imageUrl']) {
        if (s[urlField] !== undefined && s[urlField] !== null) {
          const res = optionalUrlSchema.safeParse(s[urlField]);
          if (!res.success) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `URL inválida en sección ${sections[i].type}`,
              path: [i, 'settings', urlField],
            });
          }
        }
      }
    }
  });

export interface StoreSectionSeedInput {
  name: string;
  businessType?: string | null;
  heroBannerUrl?: string | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  themePreset?: string | null;
  homeSections?: unknown;
}

export function getDefaultHomeSections(store: StoreSectionSeedInput): HomeSectionRecord[] {
  const heroVariant: HeroVariant =
    store.themePreset === 'editorial-fashion'
      ? 'split-editorial'
      : store.themePreset === 'tech-modern'
        ? 'minimal-banner'
        : 'centered-overlay';

  return [
    {
      id: 'sec-hero',
      type: 'hero',
      enabled: true,
      order: 0,
      settings: {
        variant: heroVariant,
        badge: `Tienda Oficial · ${store.name}`,
        title:
          store.heroTitle?.trim() ||
          'Productos seleccionados con envío nacional y pago seguro',
        subtitle:
          store.heroSubtitle?.trim() ||
          'Explora nuestro catálogo disponible en tiempo real y realiza tu pedido en minutos.',
        imageUrl: store.heroBannerUrl ?? null,
        primaryCtaLabel: 'Explorar catálogo',
        primaryCtaHref: '#productos',
        secondaryCtaLabel: 'Ver categorías',
        secondaryCtaHref: '#categorias',
      },
    },
    {
      id: 'sec-trust',
      type: 'trust_badges',
      enabled: true,
      order: 1,
      settings: {
        title: 'Compra con respaldo total',
        items: [
          {
            id: 'tb-1',
            icon: 'truck',
            title: 'Envío Asegurado',
            description: 'Cobertura nacional con número de guía en tiempo real.',
          },
          {
            id: 'tb-2',
            icon: 'shield',
            title: 'Pagos Protegidos',
            description: 'Transferencia directa verificada y Mercado Pago.',
          },
          {
            id: 'tb-3',
            icon: 'headphones',
            title: 'Atención Personalizada',
            description: 'Soporte directo antes y después de tu compra.',
          },
          {
            id: 'tb-4',
            icon: 'award',
            title: 'Garantía de Calidad',
            description: 'Productos originales revisados antes de despachar.',
          },
        ],
      },
    },
    {
      id: 'sec-categories',
      type: 'categories_grid',
      enabled: true,
      order: 2,
      settings: {
        title: 'Explora por categoría',
        subtitle: 'Colecciones organizadas para encontrar justo lo que necesitas.',
      },
    },
    {
      id: 'sec-featured',
      type: 'featured_products',
      enabled: true,
      order: 3,
      settings: {
        title: 'Colección destacada',
        subtitle: 'Stock actualizado en tiempo real y despacho inmediato.',
        columns: 3,
      },
    },
    {
      id: 'sec-promo',
      type: 'promo_banner',
      enabled: false,
      order: 4,
      settings: {
        badge: 'Edición Especial',
        title: 'Beneficio exclusivo por tiempo limitado',
        subtitle: 'Aprovecha nuestras tarifas preferenciales en referencias seleccionadas.',
        buttonLabel: 'Ver colección',
        buttonHref: '#productos',
        imageUrl: null,
        countdownDate: null,
      },
    },
    {
      id: 'sec-testimonials',
      type: 'testimonials',
      enabled: false,
      order: 5,
      settings: {
        title: 'Experiencias de compra',
        subtitle: 'Opiniones verificadas de quienes ya compraron en nuestra tienda.',
        items: [
          {
            id: 'rev-1',
            name: 'Camila Rodríguez',
            role: 'Compra verificada',
            rating: 5,
            comment: 'Excelente calidad y el pedido llegó antes del tiempo estimado.',
          },
          {
            id: 'rev-2',
            name: 'Santiago Morales',
            role: 'Compra verificada',
            rating: 5,
            comment: 'Atención impecable por WhatsApp y pago muy fácil de confirmar.',
          },
          {
            id: 'rev-3',
            name: 'Valentina Gómez',
            role: 'Compra verificada',
            rating: 5,
            comment: 'Empaque cuidado y exactamente igual a las fotos del catálogo.',
          },
        ],
      },
    },
    {
      id: 'sec-faq',
      type: 'faq_store',
      enabled: true,
      order: 6,
      settings: {
        title: 'Preguntas frecuentes',
        subtitle: 'Todo sobre tiempos de entrega, cambios y medios de pago.',
        items: [
          {
            id: 'faq-1',
            question: '¿Cuánto tarda en llegar mi pedido?',
            answer:
              'Los despachos se realizan el mismo día hábil tras confirmar tu pago. El tiempo de entrega varía entre 1 y 4 días hábiles según tu ciudad.',
          },
          {
            id: 'faq-2',
            question: '¿Qué métodos de pago aceptan?',
            answer:
              'Puedes pagar mediante transferencia bancaria directa subiendo tu comprobante o con tarjeta y PSE a través de Mercado Pago (según disponibilidad de la tienda).',
          },
          {
            id: 'faq-3',
            question: '¿Cómo funcionan los cambios y garantías?',
            answer:
              'Todos nuestros productos cuentan con garantía directa. Si necesitas un cambio de talla o soporte, contáctanos con tu número de pedido.',
          },
        ],
      },
    },
  ];
}

export function resolveStoreHomeSections(store: StoreSectionSeedInput): HomeSectionRecord[] {
  if (Array.isArray(store.homeSections) && store.homeSections.length > 0) {
    return (store.homeSections as HomeSectionRecord[])
      .slice()
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }
  return getDefaultHomeSections(store);
}
