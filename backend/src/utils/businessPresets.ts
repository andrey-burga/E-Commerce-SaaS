import { z } from 'zod';

export const BUSINESS_TYPES = ['fashion', 'footwear', 'electronics', 'food', 'general'] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export interface VariantAttributeSchema {
  name: string;
  options: string[];
}

export const variantAttributeSchema = z.object({
  name: z.string().trim().min(1, 'Nombre de atributo requerido').max(60),
  options: z.array(z.string().trim().min(1).max(60)).min(1, 'Agrega al menos una opción').max(40),
});

export const variantSchemaListValidator = z.array(variantAttributeSchema).max(12);

export const productSpecsValidator = z.record(
  z.string().trim().min(1).max(80),
  z.string().trim().min(1).max(300)
);

export const selectedOptionsValidator = z.record(
  z.string().trim().min(1).max(60),
  z.string().trim().min(1).max(80)
);

export const BUSINESS_VARIANT_PRESETS: Record<BusinessType, VariantAttributeSchema[]> = {
  fashion: [
    { name: 'Talla', options: ['XS', 'S', 'M', 'L', 'XL'] },
    { name: 'Color', options: ['Negro', 'Blanco', 'Gris', 'Azul Marino', 'Beige'] },
  ],
  footwear: [
    { name: 'Talla', options: ['36', '37', '38', '39', '40', '41', '42', '43'] },
    { name: 'Color', options: ['Negro', 'Blanco', 'Café'] },
  ],
  electronics: [
    { name: 'Capacidad', options: ['128 GB', '256 GB', '512 GB', '1 TB'] },
    { name: 'Garantía', options: ['6 meses', '12 meses', '24 meses'] },
  ],
  food: [
    { name: 'Presentación', options: ['250 g', '500 g', '1 kg'] },
    { name: 'Tamaño', options: ['Personal', 'Mediano', 'Familiar'] },
  ],
  general: [
    { name: 'Tamaño', options: ['Estándar', 'Grande'] },
    { name: 'Color', options: ['Negro', 'Blanco'] },
  ],
};
