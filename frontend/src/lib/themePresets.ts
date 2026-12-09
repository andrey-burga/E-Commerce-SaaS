import {
  HeroVariant,
  HomeSection,
  HomeSectionType,
  ThemePresetId,
} from '@/types/store';

export interface ThemeAestheticPreset {
  id: ThemePresetId;
  name: string;
  subtitle: string;
  displayFont: string;
  bodyFont: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  announcementBgColor: string;
  cardStyle: 'minimal' | 'elevated' | 'editorial';
  borderRadius: 'sharp' | 'rounded' | 'pill';
  heroVariant: HeroVariant;
}

export const THEME_AESTHETIC_PRESETS: ThemeAestheticPreset[] = [
  {
    id: 'minimal-luxe',
    name: 'Minimal Luxe',
    subtitle: 'Estética limpia tipo Apple / Aesop, proporciones amplias y lectura serena.',
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'Plus Jakarta Sans',
    primaryColor: '#0F172A',
    secondaryColor: '#475569',
    accentColor: '#2563EB',
    backgroundColor: '#FAFAF9',
    announcementBgColor: '#0F172A',
    cardStyle: 'minimal',
    borderRadius: 'rounded',
    heroVariant: 'centered-overlay',
  },
  {
    id: 'editorial-fashion',
    name: 'Editorial Fashion',
    subtitle: 'Tipografía Serif de revista, hero asimétrico y tarjetas cuadradas de boutique.',
    displayFont: 'Playfair Display',
    bodyFont: 'Plus Jakarta Sans',
    primaryColor: '#1C1917',
    secondaryColor: '#57534E',
    accentColor: '#B45309',
    backgroundColor: '#FAF8F5',
    announcementBgColor: '#1C1917',
    cardStyle: 'editorial',
    borderRadius: 'sharp',
    heroVariant: 'split-editorial',
  },
  {
    id: 'street-bold',
    name: 'Street Bold',
    subtitle: 'Alto contraste urbano, ángulos rectos y tipografía geométrica expresiva.',
    displayFont: 'Space Grotesk',
    bodyFont: 'DM Sans',
    primaryColor: '#111111',
    secondaryColor: '#27272A',
    accentColor: '#D97706',
    backgroundColor: '#F4F4F5',
    announcementBgColor: '#111111',
    cardStyle: 'elevated',
    borderRadius: 'sharp',
    heroVariant: 'centered-overlay',
  },
  {
    id: 'tech-modern',
    name: 'Tech Modern',
    subtitle: 'Precisión técnica, superficie fría azul eléctrico y bordes refinados.',
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    primaryColor: '#0B1120',
    secondaryColor: '#1E293B',
    accentColor: '#2563EB',
    backgroundColor: '#F8FAFC',
    announcementBgColor: '#0B1120',
    cardStyle: 'minimal',
    borderRadius: 'rounded',
    heroVariant: 'minimal-banner',
  },
];

export const SECTION_TYPE_LABELS: Record<HomeSectionType, { label: string; description: string }> = {
  hero: {
    label: 'Hero Principal',
    description: 'Portada de impacto con 3 variantes visuales y botones de acción.',
  },
  trust_badges: {
    label: 'Bloque de Confianza',
    description: 'Pilares de garantía, envíos y respaldo de pago.',
  },
  categories_grid: {
    label: 'Grid Visual de Categorías',
    description: 'Tarjetas interactivas por categoría con contador de productos.',
  },
  featured_products: {
    label: 'Catálogo de Productos',
    description: 'Vitrina filtrable con buscador y ordenamiento.',
  },
  promo_banner: {
    label: 'Banner Promocional / Lookbook',
    description: 'Bloque intermedio de campaña con cuenta regresiva opcional.',
  },
  testimonials: {
    label: 'Reseñas y Testimonios',
    description: 'Prueba social verificada de clientes de la tienda.',
  },
  faq_store: {
    label: 'Preguntas Frecuentes (FAQ)',
    description: 'Acordeón editable de envíos, cambios y métodos de pago.',
  },
};

export function resolveFontCssFamily(fontName?: string | null): {
  display: string;
  body: string;
} {
  switch (fontName) {
    case 'Playfair Display':
      return {
        display: 'var(--font-playfair), Georgia, serif',
        body: 'var(--font-jakarta), sans-serif',
      };
    case 'Space Grotesk':
      return {
        display: 'var(--font-space), sans-serif',
        body: 'var(--font-dmsans), sans-serif',
      };
    case 'Plus Jakarta Sans':
      return {
        display: 'var(--font-jakarta), sans-serif',
        body: 'var(--font-jakarta), sans-serif',
      };
    case 'DM Sans':
      return {
        display: 'var(--font-dmsans), sans-serif',
        body: 'var(--font-dmsans), sans-serif',
      };
    case 'Poppins':
      return {
        display: 'var(--font-poppins), sans-serif',
        body: 'var(--font-jakarta), sans-serif',
      };
    default:
      return {
        display: 'var(--font-inter), sans-serif',
        body: 'var(--font-inter), sans-serif',
      };
  }
}

export function getDefaultHomeSectionsClient(input: {
  storeName: string;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  heroBannerUrl?: string | null;
  themePreset?: ThemePresetId | string | null;
}): HomeSection[] {
  const heroVariant: HeroVariant =
    input.themePreset === 'editorial-fashion'
      ? 'split-editorial'
      : input.themePreset === 'tech-modern'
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
        badge: `Tienda Oficial · ${input.storeName}`,
        title:
          input.heroTitle?.trim() ||
          'Productos seleccionados con envío nacional y pago seguro',
        subtitle:
          input.heroSubtitle?.trim() ||
          'Explora nuestro catálogo disponible en tiempo real y realiza tu pedido en minutos.',
        imageUrl: input.heroBannerUrl ?? null,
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
