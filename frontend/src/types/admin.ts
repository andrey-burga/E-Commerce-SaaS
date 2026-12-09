import {
  BankDetails,
  BusinessType,
  Category,
  DiscountType,
  HomeSection,
  OrderAuditEntry,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingZone,
  ThemePresetId,
  VariantAttribute,
} from './store';

export type UserRole = 'SUPERADMIN' | 'ADMIN' | 'CUSTOMER';

export interface AuthUser {
  id: string;
  storeId?: string | null;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
}

export interface AdminOrderSummary {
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
  customer: { id: string; email: string; fullName: string } | null;
  _count: { items: number };
}

export interface AdminAuditEntry extends OrderAuditEntry {
  changedByUserId: string | null;
  ipAddress: string | null;
  changedBy: { id: string; fullName: string; email: string; role: UserRole } | null;
}

export interface AdminOrderDetail extends AdminOrderSummary {
  stockRestored: boolean;
  externalPaymentId: string | null;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    unitPrice: string | number;
    selectedOptions?: Record<string, string> | null;
    product: { id: string; name: string; slug: string; images: string[] };
  }>;
  auditLogs: AdminAuditEntry[];
}

export interface AdminCategory extends Category {
  isActive: boolean;
  _count?: { products: number };
}

export interface AdminProduct {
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
  isActive: boolean;
  category: AdminCategory;
}

export interface AdminShippingZone extends ShippingZone {
  isActive: boolean;
}

export interface AdminCoupon {
  id: string;
  storeId: string;
  code: string;
  discountType: DiscountType;
  value: string | number;
  minOrderAmount: string | number | null;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AdminStoreStats {
  store: {
    id: string;
    name: string;
    slug: string;
    currency: string;
  } | null;
  monthlyRevenue: number;
  monthlyOrdersCount: number;
  totalOrdersCount: number;
  pendingOrdersCount: number;
  pendingPaymentCount: number;
  pendingShipmentCount: number;
  averageOrderValue: number;
  lowStockCount: number;
  lowStockProducts: Array<{
    id: string;
    name: string;
    slug: string;
    stock: number;
    price: number;
  }>;
  dailySeries: Array<{
    date: string;
    label: string;
    revenue: number;
    orders: number;
  }>;
  attentionOrders: Array<{
    id: string;
    orderNumber: number;
    guestInfo: { fullName?: string } | null;
    total: string | number;
    paymentStatus: PaymentStatus;
    orderStatus: OrderStatus;
    createdAt: string;
    customer: { fullName: string; email: string } | null;
  }>;
}

export interface AdminStoreConfig {
  id: string;
  name: string;
  slug: string;
  customDomain: string | null;
  businessType: BusinessType;
  variantSchema: VariantAttribute[] | null;
  currency: string;
  logoUrl: string | null;
  heroBannerUrl: string | null;
  heroTitle: string | null;
  heroSubtitle: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: string;
  cardStyle: 'minimal' | 'elevated' | 'editorial';
  borderRadius: 'sharp' | 'rounded' | 'pill';
  themePreset: ThemePresetId;
  freeShippingThreshold: number | null;
  homeSections: HomeSection[];
  announcementText: string | null;
  announcementBgColor: string;
  whatsappNumber: string | null;
  contactEmail: string | null;
  instagramUrl: string | null;
  footerText: string | null;
  bankDetails: BankDetails | null;
  mercadopagoPublicKey: string | null;
  mercadopagoConfigured: boolean;
  activePaymentMethods: PaymentMethod[];
}
