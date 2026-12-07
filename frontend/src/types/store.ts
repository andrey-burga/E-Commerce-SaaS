export type PaymentMethod = 'MERCADOPAGO' | 'TRANSFER';
export type PaymentStatus = 'PENDING' | 'PROOF_UPLOADED' | 'APPROVED' | 'REJECTED';
export type OrderStatus = 'NEW' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface BankDetails {
  bankName: string;
  accountType: string;
  accountNumber: string;
  holderName: string;
  documentId: string;
  instructions?: string;
}

export interface StoreConfigPublic {
  storeName: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  bankDetails: BankDetails | null;
  mercadopagoPublicKey: string | null;
  activePaymentMethods: PaymentMethod[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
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
    product: { name: string; slug: string; images: string[] };
  }>;
  auditLogs: OrderAuditEntry[];
}
