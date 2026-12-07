import {
  Category,
  OrderAuditEntry,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingZone,
} from './store';

export type UserRole = 'SUPERADMIN' | 'ADMIN' | 'CUSTOMER';

export interface AuthUser {
  id: string;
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
  categoryId: string;
  isActive: boolean;
  category: AdminCategory;
}

export interface AdminShippingZone extends ShippingZone {
  isActive: boolean;
}
