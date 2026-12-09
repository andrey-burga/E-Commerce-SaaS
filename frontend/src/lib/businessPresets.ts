import { BusinessType, VariantAttribute } from '@/types/store';

export interface BusinessPresetDefinition {
  id: BusinessType;
  label: string;
  description: string;
  defaultVariants: VariantAttribute[];
  sampleSpecs: Array<{ key: string; value: string }>;
}

export const BUSINESS_PRESETS: BusinessPresetDefinition[] = [
  {
    id: 'fashion',
    label: 'Ropa & Moda',
    description: 'Prendas, streetwear, colecciones por talla y color.',
    defaultVariants: [
      { name: 'Talla', options: ['XS', 'S', 'M', 'L', 'XL'] },
      { name: 'Color', options: ['Negro', 'Blanco', 'Gris', 'Azul Marino', 'Beige'] },
    ],
    sampleSpecs: [
      { key: 'Material', value: '100% Algodón peinado' },
      { key: 'Ajuste', value: 'Regular / Oversized' },
    ],
  },
  {
    id: 'footwear',
    label: 'Calzado & Sneakers',
    description: 'Zapatos, tenis y botas con numeración por talla.',
    defaultVariants: [
      { name: 'Talla', options: ['36', '37', '38', '39', '40', '41', '42', '43'] },
      { name: 'Color', options: ['Negro', 'Blanco', 'Café'] },
    ],
    sampleSpecs: [
      { key: 'Material exterior', value: 'Cuero / Malla técnica' },
      { key: 'Suela', value: 'EVA antideslizante' },
    ],
  },
  {
    id: 'electronics',
    label: 'Tecnología & Hardware',
    description: 'Audio, gadgets, componentes y accesorios con ficha técnica.',
    defaultVariants: [
      { name: 'Capacidad', options: ['128 GB', '256 GB', '512 GB', '1 TB'] },
      { name: 'Garantía', options: ['6 meses', '12 meses', '24 meses'] },
    ],
    sampleSpecs: [
      { key: 'Conectividad', value: 'USB-C / Bluetooth 5.3' },
      { key: 'Garantía', value: '12 meses directa' },
    ],
  },
  {
    id: 'food',
    label: 'Alimentos & Bebidas',
    description: 'Café, repostería, snacks y formatos por peso o porción.',
    defaultVariants: [
      { name: 'Presentación', options: ['250 g', '500 g', '1 kg'] },
      { name: 'Tamaño', options: ['Personal', 'Mediano', 'Familiar'] },
    ],
    sampleSpecs: [
      { key: 'Origen', value: 'Producción artesanal local' },
      { key: 'Conservación', value: 'Lugar fresco y seco' },
    ],
  },
  {
    id: 'general',
    label: 'Comercio General',
    description: 'Catálogo versátil para hogar, regalos o múltiples líneas.',
    defaultVariants: [
      { name: 'Tamaño', options: ['Estándar', 'Grande'] },
      { name: 'Color', options: ['Negro', 'Blanco'] },
    ],
    sampleSpecs: [{ key: 'Marca', value: 'Edición Oficial' }],
  },
];

export const COLOR_SWATCH_MAP: Record<string, string> = {
  negro: '#111827',
  black: '#111827',
  blanco: '#FFFFFF',
  white: '#FFFFFF',
  gris: '#71717A',
  gray: '#71717A',
  plata: '#CBD5E1',
  silver: '#CBD5E1',
  azul: '#2563EB',
  'azul marino': '#1E3A8A',
  navy: '#1E3A8A',
  rojo: '#DC2626',
  red: '#DC2626',
  verde: '#16A34A',
  green: '#16A34A',
  beige: '#E7DCC9',
  café: '#78350F',
  cafe: '#78350F',
  marrón: '#78350F',
  dorado: '#D4AF37',
  amarillo: '#EAB308',
  rosa: '#EC4899',
  morado: '#7C3AED',
  naranja: '#EA580C',
};

export function isColorAttributeName(name: string): boolean {
  const lower = name.trim().toLowerCase();
  return lower.includes('color') || lower.includes('tono') || lower.includes('acabado');
}

export function normalizeVariantList(raw: unknown): VariantAttribute[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .filter((item): item is VariantAttribute =>
        Boolean(item && typeof item === 'object' && typeof (item as VariantAttribute).name === 'string')
      )
      .map((item) => ({
        name: item.name.trim(),
        options: Array.isArray(item.options)
          ? item.options.map((o) => String(o).trim()).filter(Boolean)
          : [],
      }))
      .filter((item) => item.name.length > 0 && item.options.length > 0);
  }
  if (typeof raw === 'object') {
    return Object.entries(raw as Record<string, unknown>)
      .map(([name, opts]) => ({
        name: name.trim(),
        options: Array.isArray(opts) ? opts.map((o) => String(o).trim()).filter(Boolean) : [],
      }))
      .filter((item) => item.name.length > 0 && item.options.length > 0);
  }
  return [];
}

export function formatSelectedOptions(options: Record<string, string> | null | undefined): string {
  if (!options) return '';
  const entries = Object.entries(options).filter(([, v]) => Boolean(v));
  if (entries.length === 0) return '';
  return entries.map(([k, v]) => `${k}: ${v}`).join(' · ');
}
