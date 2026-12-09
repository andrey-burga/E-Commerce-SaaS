export type PaymentMethod = 'MERCADOPAGO' | 'TRANSFER';
export type PaymentStatus = 'PENDING' | 'PROOF_UPLOADED' | 'APPROVED' | 'REJECTED';
export type OrderStatus = 'NEW' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type BusinessType = 'fashion' | 'footwear' | 'electronics' | 'food' | 'general';
export type DiscountType = 'PERCENTAGE' | 'FIXED';
export type ThemePresetId = 'minimal-luxe' | 'editorial-fashion' | 'street-bold' | 'tech-modern';

export type HomeSectionType =
  | 'hero'
  | 'categories_grid'
  | 'featured_products'
  | 'promo_banner'
  | 'trust_badges'
  | 'testimonials'
  | 'faq_store';

export type HeroVariant = 'centered-overlay' | 'split-editorial' | 'minimal-banner';

export interface TrustBadgeItem {
  id: string;
  icon: 'truck' | 'shield' | 'headphones' | 'award' | 'sparkles' | 'clock';
  title: string;
  description: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  rating: number;
  comment: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface HomeSection {
  id: string;
  type: HomeSectionType;
  enabled: boolean;
  order: number;
  settings: {
    variant?: HeroVariant;
    badge?: string;
    title?: string;
    subtitle?: string;
    imageUrl?: string | null;
    primaryCtaLabel?: string;
    primaryCtaHref?: string;
    secondaryCtaLabel?: string;
    secondaryCtaHref?: string;
    buttonLabel?: string;
    buttonHref?: string;
    countdownDate?: string | null;
    columns?: number;
    items?: Array<TrustBadgeItem | TestimonialItem | FaqItem>;
  };
}

export interface VariantAttribute {
  name: string;
  options: string[];
}

export interface BankDetails {
  bankName: string;
  accountType: string;
  accountNumber: string;
  holderName: string;
  documentId: string;
  instructions?: string;
}

export interface StoreConfigPublic {
  id?: string;
  name?: string;
  slug?: string;
  customDomain?: string | null;
  isActive?: boolean;
  businessType?: BusinessType;
  variantSchema?: VariantAttribute[] | null;
  themePreset?: ThemePresetId;
  freeShippingThreshold?: number | null;
  homeSections?: HomeSection[] | null;
  storeName: string;
  logoUrl: string | null;
  faviconUrl?: string | null;
  heroBannerUrl?: string | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor?: string;
  fontFamily?: string;
  announcementText?: string | null;
  announcementBgColor?: string;
  cardStyle?: 'minimal' | 'elevated' | 'editorial';
  borderRadius?: 'sharp' | 'rounded' | 'pill';
  currency?: string;
  whatsappNumber?: string | null;
  contactEmail?: string | null;
  instagramUrl?: string | null;
  footerText?: string | null;
  bankDetails: BankDetails | null;
  mercadopagoPublicKey: string | null;
  mercadopagoAccessToken?: string | null;
  activePaymentMethods: PaymentMethod[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  _count?: { products: number };
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string | number;
  compareAtPrice: string | number | null;
  stock: number;
  images: string[];
  variants?: VariantAttribute[] | null;
  specs?: Record<string, string> | null;
  categoryId: string;
  category: Category;
}

export interface ShippingZone {
  id: string;
  department: string;
  city: string;
  cost: string | number;
  estimatedDays: string;
}

export interface OrderAuditEntry {
  id: string;
  previousStatus: string;
  newStatus: string;
  notes: string | null;
  createdAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: number;
  guestInfo: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    notes?: string;
  } | null;
  subtotal: string | number;
  discountAmount?: string | number;
  couponCode?: string | null;
  shippingCost: string | number;
  total: string | number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  paymentProofUrl: string | null;
  trackingNumber: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    unitPrice: string | number;
    selectedOptions?: Record<string, string> | null;
    product: { name: string; slug: string; images: string[] };
  }>;
  auditLogs: OrderAuditEntry[];
}
