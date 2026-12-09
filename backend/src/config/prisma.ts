import crypto from 'crypto';
import {
  DiscountType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  PrismaClient,
  Role,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import { env } from './env';

declare global {
  var __prismaClient: PrismaClient | undefined;
}

function applySelect<T extends Record<string, any>>(
  row: T,
  select?: Record<string, any>,
  include?: Record<string, any>
): any {
  if (!select && !include) return { ...row };
  if (select) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(select)) {
      if (v) out[k] = row[k];
    }
    return out;
  }
  return { ...row };
}

function createInMemoryPrisma(): PrismaClient {
  console.warn('[AI Studio] DATABASE_URL not configured — using multi-tenant in-memory Prisma store');

  const now = new Date();
  const superadminId = '00000000-0000-4000-8000-000000000001';

  const store1Id = '10000000-0000-4000-8000-000000000001';
  const store2Id = '10000000-0000-4000-8000-000000000002';

  const adminStore1Id = '00000000-0000-4000-8000-000000000002';
  const adminStore2Id = '00000000-0000-4000-8000-000000000003';

  const catAudioId = '20000000-0000-4000-8000-000000000001';
  const catDeskId = '20000000-0000-4000-8000-000000000002';
  const catUrbanId = '20000000-0000-4000-8000-000000000003';
  const catSneakersId = '20000000-0000-4000-8000-000000000004';

  const zoneBogotaId = '30000000-0000-4000-8000-000000000001';
  const zoneMedellinId = '30000000-0000-4000-8000-000000000002';
  const zoneCaliId = '30000000-0000-4000-8000-000000000003';

  const store = {
    stores: [
      {
        id: store1Id,
        name: 'Atelier Store',
        slug: 'default',
        customDomain: null as string | null,
        isActive: true,
        businessType: 'electronics',
        variantSchema: [
          { name: 'Capacidad', options: ['128 GB', '256 GB', '512 GB'] },
          { name: 'Color', options: ['Negro', 'Plata'] },
        ] as Prisma.JsonValue | null,
        logoUrl: null as string | null,
        faviconUrl: null as string | null,
        heroBannerUrl: null as string | null,
        heroTitle: 'Productos seleccionados con envío nacional y pago seguro',
        heroSubtitle: 'Explora nuestro catálogo disponible en tiempo real y realiza tu pedido en minutos.',
        primaryColor: '#0F172A',
        secondaryColor: '#334155',
        accentColor: '#2563EB',
        backgroundColor: '#FAFAF9',
        fontFamily: 'Plus Jakarta Sans',
        announcementText: 'Envío gratis en Colombia por compras superiores a $250.000',
        announcementBgColor: '#0F172A',
        cardStyle: 'minimal',
        borderRadius: 'rounded',
        themePreset: 'tech-modern',
        freeShippingThreshold: new Prisma.Decimal('250000.00') as Prisma.Decimal | null,
        homeSections: null as Prisma.JsonValue | null,
        currency: 'COP',
        whatsappNumber: '+573001234567',
        contactEmail: 'contacto@atelierstore.com',
        instagramUrl: 'https://instagram.com/atelierstore',
        footerText: 'Atelier Store · Todos los derechos reservados.',
        bankDetails: {
          bankName: 'Bancolombia',
          accountType: 'Cuenta de Ahorros',
          accountNumber: '241-000192-84',
          holderName: 'Atelier Store S.A.S.',
          documentId: 'NIT 901.482.110-3',
          instructions: 'Incluye el número de pedido en la referencia y adjunta tu comprobante.',
        } as Prisma.JsonValue | null,
        mercadopagoPublicKey: null as string | null,
        mercadopagoAccessToken: null as string | null,
        activePaymentMethods: [PaymentMethod.TRANSFER, PaymentMethod.MERCADOPAGO],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: store2Id,
        name: 'Urban Style Streetwear',
        slug: 'urban-style',
        customDomain: null as string | null,
        isActive: true,
        businessType: 'fashion',
        variantSchema: [
          { name: 'Talla', options: ['XS', 'S', 'M', 'L', 'XL'] },
          { name: 'Color', options: ['Negro', 'Blanco', 'Gris'] },
        ] as Prisma.JsonValue | null,
        logoUrl: null as string | null,
        faviconUrl: null as string | null,
        heroBannerUrl: null as string | null,
        heroTitle: 'Streetwear urbano de alta gama y edición limitada',
        heroSubtitle: 'Diseños contemporáneos, cómodos y con actitud para la ciudad.',
        primaryColor: '#18181B',
        secondaryColor: '#27272A',
        accentColor: '#F59E0B',
        backgroundColor: '#FAFAFA',
        fontFamily: 'Space Grotesk',
        announcementText: 'DROP URBANO 2026 · 15% OFF pagando con transferencia',
        announcementBgColor: '#F59E0B',
        cardStyle: 'editorial',
        borderRadius: 'sharp',
        themePreset: 'street-bold',
        freeShippingThreshold: null as Prisma.Decimal | null,
        homeSections: null as Prisma.JsonValue | null,
        currency: 'COP',
        whatsappNumber: '+573119876543',
        contactEmail: 'hola@urbanstyle.co',
        instagramUrl: 'https://instagram.com/urbanstyle',
        footerText: 'Urban Style Co. · Envios a todo el pais.',
        bankDetails: {
          bankName: 'Davivienda',
          accountType: 'Cuenta Corriente',
          accountNumber: '400-998811-2',
          holderName: 'Urban Style S.A.S.',
          documentId: 'NIT 900.221.884-1',
          instructions: 'Envía tu comprobante vía WhatsApp o plataforma.',
        } as Prisma.JsonValue | null,
        mercadopagoPublicKey: null as string | null,
        mercadopagoAccessToken: null as string | null,
        activePaymentMethods: [PaymentMethod.TRANSFER],
        createdAt: now,
        updatedAt: now,
      },
    ],
    users: [
      {
        id: superadminId,
        storeId: null as string | null,
        email: 'superadmin@saas.com',
        passwordHash: bcrypt.hashSync('SuperAdmin123!', 10),
        fullName: 'Superadministrador SaaS',
        phone: '+57 300 111 2222',
        role: Role.SUPERADMIN,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: adminStore1Id,
        storeId: store1Id,
        email: 'admin@tienda.com',
        passwordHash: bcrypt.hashSync('Admin12345!', 10),
        fullName: 'Admin Atelier Store',
        phone: '+57 300 000 0000',
        role: Role.ADMIN,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: adminStore2Id,
        storeId: store2Id,
        email: 'admin@urban.com',
        passwordHash: bcrypt.hashSync('Admin12345!', 10),
        fullName: 'Admin Urban Style',
        phone: '+57 311 000 0000',
        role: Role.ADMIN,
        createdAt: now,
        updatedAt: now,
      },
    ],
    categories: [
      { id: catAudioId, storeId: store1Id, name: 'Audio', slug: 'audio', isActive: true, createdAt: now, updatedAt: now },
      { id: catDeskId, storeId: store1Id, name: 'Escritorio', slug: 'escritorio', isActive: true, createdAt: now, updatedAt: now },
      { id: catUrbanId, storeId: store2Id, name: 'Hoodies & Jackets', slug: 'hoodies-jackets', isActive: true, createdAt: now, updatedAt: now },
      { id: catSneakersId, storeId: store2Id, name: 'Calzado', slug: 'calzado', isActive: true, createdAt: now, updatedAt: now },
    ],
    products: [
      {
        id: '40000000-0000-4000-8000-000000000001',
        storeId: store1Id,
        name: 'Audífonos Studio ANC Pro',
        slug: 'audifonos-studio-anc-pro',
        description: 'Audífonos inalámbricos con cancelación activa de ruido híbrida y 40 horas de batería.',
        price: new Prisma.Decimal('429000.00'),
        compareAtPrice: new Prisma.Decimal('499000.00'),
        stock: 14,
        images: [] as string[],
        variants: [
          { name: 'Color', options: ['Negro', 'Plata'] },
          { name: 'Garantía', options: ['12 meses', '24 meses'] },
        ] as Prisma.JsonValue | null,
        specs: {
          Conectividad: 'Bluetooth 5.3 + USB-C',
          Autonomía: '40 horas con ANC',
          Garantía: '12 meses directa',
        } as Prisma.JsonValue | null,
        categoryId: catAudioId,
        isActive: true,
        createdAt: new Date(now.getTime() - 10000),
        updatedAt: now,
      },
      {
        id: '40000000-0000-4000-8000-000000000002',
        storeId: store1Id,
        name: 'Teclado Mecánico Compacto 75%',
        slug: 'teclado-mecanico-compacto-75',
        description: 'Chasis de aluminio anodizado, switches lineales silenciosos y conectividad inalámbrica.',
        price: new Prisma.Decimal('359000.00'),
        compareAtPrice: null as Prisma.Decimal | null,
        stock: 9,
        images: [] as string[],
        variants: [{ name: 'Color', options: ['Negro', 'Plata'] }] as Prisma.JsonValue | null,
        specs: {
          Material: 'Aluminio CNC anodizado',
          Switches: 'Lineales silenciosos Hot-Swap',
          Layout: '75% ANSI Español',
        } as Prisma.JsonValue | null,
        categoryId: catDeskId,
        isActive: true,
        createdAt: new Date(now.getTime() - 20000),
        updatedAt: now,
      },
      {
        id: '40000000-0000-4000-8000-000000000003',
        storeId: store2Id,
        name: 'Oversized Heavy Hoodie Black',
        slug: 'oversized-heavy-hoodie-black',
        description: 'Hoodie de algodón peinado 450GSM con corte oversize y capucha de doble panel.',
        price: new Prisma.Decimal('220000.00'),
        compareAtPrice: new Prisma.Decimal('260000.00'),
        stock: 25,
        images: [] as string[],
        variants: [
          { name: 'Talla', options: ['S', 'M', 'L', 'XL'] },
          { name: 'Color', options: ['Negro', 'Gris'] },
        ] as Prisma.JsonValue | null,
        specs: {
          Composición: '100% Algodón peinado 450 GSM',
          Fit: 'Boxy Oversized',
          Origen: 'Colombia',
        } as Prisma.JsonValue | null,
        categoryId: catUrbanId,
        isActive: true,
        createdAt: new Date(now.getTime() - 15000),
        updatedAt: now,
      },
      {
        id: '40000000-0000-4000-8000-000000000004',
        storeId: store2Id,
        name: 'Sneakers Chunky Runner White',
        slug: 'sneakers-chunky-runner-white',
        description: 'Tenis urbanos de diseño chunky con suela ultraligera y amortiguación reforzada.',
        price: new Prisma.Decimal('389000.00'),
        compareAtPrice: null as Prisma.Decimal | null,
        stock: 12,
        images: [] as string[],
        variants: [
          { name: 'Talla', options: ['38', '39', '40', '41', '42'] },
          { name: 'Color', options: ['Blanco', 'Negro'] },
        ] as Prisma.JsonValue | null,
        specs: {
          Exterior: 'Cuero sintético y malla transpirable',
          Suela: 'EVA ultraligera 4.5 cm',
        } as Prisma.JsonValue | null,
        categoryId: catSneakersId,
        isActive: true,
        createdAt: new Date(now.getTime() - 25000),
        updatedAt: now,
      },
    ],
    shippingZones: [
      {
        id: zoneBogotaId,
        storeId: store1Id,
        department: 'Bogotá D.C.',
        city: 'Bogotá',
        cost: new Prisma.Decimal('12000.00'),
        estimatedDays: '1-2 días hábiles',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: zoneMedellinId,
        storeId: store1Id,
        department: 'Antioquia',
        city: 'Medellín',
        cost: new Prisma.Decimal('15000.00'),
        estimatedDays: '2-3 días hábiles',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: zoneCaliId,
        storeId: store2Id,
        department: 'Valle del Cauca',
        city: 'Cali',
        cost: new Prisma.Decimal('14000.00'),
        estimatedDays: '2-3 días hábiles',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    orders: [
      ...[
        { daysAgo: 13, storeId: store1Id, zoneId: zoneBogotaId, prodId: '40000000-0000-4000-8000-000000000001', qty: 1, unit: 429000, ship: 12000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Laura Gómez', num: 1001 },
        { daysAgo: 12, storeId: store2Id, zoneId: zoneCaliId, prodId: '40000000-0000-4000-8000-000000000003', qty: 2, unit: 220000, ship: 14000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Mateo Díaz', num: 1002 },
        { daysAgo: 11, storeId: store1Id, zoneId: zoneBogotaId, prodId: '40000000-0000-4000-8000-000000000002', qty: 1, unit: 359000, ship: 12000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Sofía Castro', num: 1003 },
        { daysAgo: 10, storeId: store2Id, zoneId: zoneCaliId, prodId: '40000000-0000-4000-8000-000000000004', qty: 1, unit: 389000, ship: 14000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Andrés Morales', num: 1004 },
        { daysAgo: 9, storeId: store1Id, zoneId: zoneBogotaId, prodId: '40000000-0000-4000-8000-000000000001', qty: 2, unit: 429000, ship: 12000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Valentina Ruiz', num: 1005 },
        { daysAgo: 8, storeId: store2Id, zoneId: zoneCaliId, prodId: '40000000-0000-4000-8000-000000000003', qty: 1, unit: 220000, ship: 14000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Diego Herrera', num: 1006 },
        { daysAgo: 7, storeId: store1Id, zoneId: zoneBogotaId, prodId: '40000000-0000-4000-8000-000000000002', qty: 2, unit: 359000, ship: 12000, status: OrderStatus.SHIPPED, pay: PaymentStatus.APPROVED, name: 'Mariana Silva', num: 1007 },
        { daysAgo: 6, storeId: store2Id, zoneId: zoneCaliId, prodId: '40000000-0000-4000-8000-000000000004', qty: 2, unit: 389000, ship: 14000, status: OrderStatus.SHIPPED, pay: PaymentStatus.APPROVED, name: 'Sebastián Ortiz', num: 1008 },
        { daysAgo: 5, storeId: store1Id, zoneId: zoneBogotaId, prodId: '40000000-0000-4000-8000-000000000001', qty: 1, unit: 429000, ship: 12000, status: OrderStatus.SHIPPED, pay: PaymentStatus.APPROVED, name: 'Isabella Vargas', num: 1009 },
        { daysAgo: 4, storeId: store2Id, zoneId: zoneCaliId, prodId: '40000000-0000-4000-8000-000000000003', qty: 3, unit: 220000, ship: 14000, status: OrderStatus.PROCESSING, pay: PaymentStatus.APPROVED, name: 'Nicolás Rojas', num: 1010 },
        { daysAgo: 3, storeId: store1Id, zoneId: zoneBogotaId, prodId: '40000000-0000-4000-8000-000000000002', qty: 1, unit: 359000, ship: 12000, status: OrderStatus.PROCESSING, pay: PaymentStatus.APPROVED, name: 'Paula Jiménez', num: 1011 },
        { daysAgo: 2, storeId: store2Id, zoneId: zoneCaliId, prodId: '40000000-0000-4000-8000-000000000004', qty: 1, unit: 389000, ship: 14000, status: OrderStatus.PROCESSING, pay: PaymentStatus.APPROVED, name: 'Felipe Navarro', num: 1012 },
        { daysAgo: 1, storeId: store1Id, zoneId: zoneBogotaId, prodId: '40000000-0000-4000-8000-000000000001', qty: 2, unit: 429000, ship: 12000, status: OrderStatus.NEW, pay: PaymentStatus.APPROVED, name: 'Daniela Pineda', num: 1013 },
        { daysAgo: 0, storeId: store1Id, zoneId: zoneBogotaId, prodId: '40000000-0000-4000-8000-000000000001', qty: 1, unit: 429000, ship: 12000, status: OrderStatus.NEW, pay: PaymentStatus.PENDING, name: 'Camila Mendoza', num: 1014 },
        { daysAgo: 0, storeId: store2Id, zoneId: zoneCaliId, prodId: '40000000-0000-4000-8000-000000000004', qty: 1, unit: 389000, ship: 14000, status: OrderStatus.NEW, pay: PaymentStatus.APPROVED, name: 'Camilo Torres', num: 1015 },
      ].map((tpl) => {
        const dt = new Date(now.getTime() - tpl.daysAgo * 86_400_000 - 3600_000);
        const subtotal = tpl.qty * tpl.unit;
        const total = subtotal + tpl.ship;
        return {
          id: `50000000-0000-4000-8000-00000000${tpl.num}`,
          storeId: tpl.storeId,
          orderNumber: tpl.num,
          customerId: null as string | null,
          shippingZoneId: tpl.zoneId as string | null,
          guestInfo: {
            fullName: tpl.name,
            email: `${tpl.name.toLowerCase().replace(/\s+/g, '.')}@ejemplo.com`,
            phone: '+57 312 456 7890',
            address: 'Calle 93 #14-20',
            city: tpl.storeId === store1Id ? 'Bogotá, Bogotá D.C.' : 'Cali, Valle del Cauca',
          } as Prisma.JsonValue | null,
          orderAccessTokenHash: null as string | null,
          subtotal: new Prisma.Decimal(subtotal.toFixed(2)),
          discountAmount: new Prisma.Decimal('0.00'),
          couponCode: null as string | null,
          shippingCost: new Prisma.Decimal(tpl.ship.toFixed(2)),
          total: new Prisma.Decimal(total.toFixed(2)),
          paymentMethod: PaymentMethod.TRANSFER,
          paymentStatus: tpl.pay,
          orderStatus: tpl.status,
          stockRestored: false,
          paymentProofUrl: null as string | null,
          externalPaymentId: null as string | null,
          trackingNumber: null as string | null,
          createdAt: dt,
          updatedAt: dt,
        };
      }),
    ],
    coupons: [
      {
        id: '80000000-0000-4000-8000-000000000001',
        storeId: store1Id,
        code: 'BIENVENIDO10',
        discountType: DiscountType.PERCENTAGE,
        value: new Prisma.Decimal('10.00'),
        minOrderAmount: new Prisma.Decimal('100000.00') as Prisma.Decimal | null,
        maxUses: 100 as number | null,
        usedCount: 2,
        expiresAt: new Date(now.getTime() + 90 * 86_400_000) as Date | null,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    orderItems: [
      {
        id: '60000000-0000-4000-8000-000000000001',
        orderId: '50000000-0000-4000-8000-000000001014',
        productId: '40000000-0000-4000-8000-000000000001',
        quantity: 1,
        unitPrice: new Prisma.Decimal('429000.00'),
        selectedOptions: { Color: 'Negro', Garantía: '12 meses' } as Prisma.JsonValue | null,
      },
    ],
    orderAuditLogs: [
      {
        id: '70000000-0000-4000-8000-000000000001',
        orderId: '50000000-0000-4000-8000-000000001014',
        changedByUserId: null as string | null,
        previousStatus: 'NONE',
        newStatus: 'ORDER:NEW|PAYMENT:PENDING',
        notes: 'Orden creada con reserva atómica de stock',
        ipAddress: '127.0.0.1' as string | null,
        createdAt: new Date(now.getTime() - 3600_000),
      },
    ],
    nextOrderNumber: 1016,
  };

  function hydrateProduct(p: (typeof store.products)[number], include?: any) {
    const base = { ...p };
    if (include?.category) {
      const cat = store.categories.find((c) => c.id === p.categoryId) ?? null;
      (base as any).category = cat ? applySelect(cat, include.category.select) : null;
    }
    return base;
  }

  function matchProductWhere(p: (typeof store.products)[number], where?: any): boolean {
    if (!where) return true;
    if (where.storeId && p.storeId !== where.storeId) return false;
    if (where.isActive !== undefined && p.isActive !== where.isActive) return false;
    if (where.id) {
      if (typeof where.id === 'string' && p.id !== where.id) return false;
      if (where.id.in && !where.id.in.includes(p.id)) return false;
    }
    if (where.slug !== undefined && p.slug !== where.slug) return false;
    if (where.category) {
      const cat = store.categories.find((c) => c.id === p.categoryId);
      if (!cat) return false;
      if (where.category.isActive !== undefined && cat.isActive !== where.category.isActive) {
        return false;
      }
      if (where.category.id !== undefined && cat.id !== where.category.id) return false;
      if (where.category.slug !== undefined && cat.slug !== where.category.slug) return false;
    }
    if (where.OR && Array.isArray(where.OR)) {
      const matchesOr = where.OR.some((clause: any) => {
        if (clause.name?.contains) {
          return p.name.toLowerCase().includes(String(clause.name.contains).toLowerCase());
        }
        if (clause.description?.contains) {
          return p.description
            .toLowerCase()
            .includes(String(clause.description.contains).toLowerCase());
        }
        return false;
      });
      if (!matchesOr) return false;
    }
    return true;
  }

  function matchOrderWhere(o: (typeof store.orders)[number], where?: any): boolean {
    if (!where) return true;
    if (where.storeId && o.storeId !== where.storeId) return false;
    if (where.customerId !== undefined && o.customerId !== where.customerId) return false;
    if (where.orderStatus) {
      if (typeof where.orderStatus === 'string' && o.orderStatus !== where.orderStatus) return false;
      if (where.orderStatus?.in && !where.orderStatus.in.includes(o.orderStatus)) return false;
      if (where.orderStatus?.not && o.orderStatus === where.orderStatus.not) return false;
    }
    if (where.paymentStatus) {
      if (typeof where.paymentStatus === 'string' && o.paymentStatus !== where.paymentStatus) return false;
      if (where.paymentStatus?.in && !where.paymentStatus.in.includes(o.paymentStatus)) return false;
    }
    if (where.paymentMethod && o.paymentMethod !== where.paymentMethod) return false;
    if (where.createdAt?.gte && o.createdAt < where.createdAt.gte) return false;
    if (where.OR && Array.isArray(where.OR)) {
      const matchesOr = where.OR.some((clause: any) => {
        if (clause.orderNumber !== undefined && o.orderNumber === clause.orderNumber) return true;
        if (clause.orderStatus && o.orderStatus === clause.orderStatus) return true;
        if (clause.paymentStatus && o.paymentStatus === clause.paymentStatus) return true;
        if (clause.trackingNumber?.contains && o.trackingNumber) {
          return o.trackingNumber
            .toLowerCase()
            .includes(String(clause.trackingNumber.contains).toLowerCase());
        }
        if (clause.customer?.email?.contains && o.customerId) {
          const customer = store.users.find((u) => u.id === o.customerId);
          return Boolean(
            customer?.email
              .toLowerCase()
              .includes(String(clause.customer.email.contains).toLowerCase())
          );
        }
        return false;
      });
      if (!matchesOr) return false;
    }
    return true;
  }

  function hydrateOrder(o: (typeof store.orders)[number], args?: any) {
    const base: Record<string, any> = args?.select ? applySelect(o, args.select) : { ...o };
    const wantCustomer = args?.select?.customer || args?.include?.customer;
    const wantItems = args?.select?.items || args?.include?.items;
    const wantAudit = args?.select?.auditLogs || args?.include?.auditLogs;
    const wantCount = args?.select?._count || args?.include?._count;

    if (wantCustomer) {
      const customer = o.customerId ? store.users.find((u) => u.id === o.customerId) ?? null : null;
      base.customer = customer ? applySelect(customer, wantCustomer.select) : null;
    }

    if (wantItems) {
      const items = store.orderItems
        .filter((item) => item.orderId === o.id)
        .map((item) => {
          const itemOut = wantItems.select ? applySelect(item, wantItems.select) : { ...item };
          const wantProduct = wantItems.select?.product || wantItems.include?.product;
          if (wantProduct) {
            const prod = store.products.find((p) => p.id === item.productId);
            itemOut.product = prod ? applySelect(prod, wantProduct.select) : null;
          }
          return itemOut;
        });
      base.items = items;
    }

    if (wantAudit) {
      const logs = store.orderAuditLogs
        .filter((l) => l.orderId === o.id)
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .map((log) => {
          const logOut = wantAudit.select ? applySelect(log, wantAudit.select) : { ...log };
          const wantChangedBy = wantAudit.select?.changedBy || wantAudit.include?.changedBy;
          if (wantChangedBy) {
            const u = log.changedByUserId
              ? store.users.find((usr) => usr.id === log.changedByUserId) ?? null
              : null;
            logOut.changedBy = u ? applySelect(u, wantChangedBy.select) : null;
          }
          return logOut;
        });
      base.auditLogs = logs;
    }

    if (wantCount) {
      base._count = {
        items: store.orderItems.filter((item) => item.orderId === o.id).length,
      };
    }

    return base;
  }

  const client: any = {
    $disconnect: async () => undefined,
    $queryRaw: async () => [{ '?column?': 1 }],
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(client),
    store: {
      findMany: async ({ where, orderBy }: any = {}) => {
        let list = store.stores.filter((s) => (where?.isActive !== undefined ? s.isActive === where.isActive : true));
        if (orderBy?.createdAt === 'desc') {
          list = [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        return list.map((s) => ({
          ...s,
          _count: {
            products: store.products.filter((p) => p.storeId === s.id).length,
            orders: store.orders.filter((o) => o.storeId === s.id).length,
            users: store.users.filter((u) => u.storeId === s.id && u.role === Role.ADMIN).length,
          },
        }));
      },
      findUnique: async ({ where, select }: any) => {
        const found = store.stores.find(
          (s) => (where.id && s.id === where.id) || (where.slug && s.slug === where.slug) || (where.customDomain && s.customDomain === where.customDomain)
        );
        return found ? applySelect(found, select) : null;
      },
      findFirst: async ({ where }: any) => {
        const found = store.stores.find(
          (s) =>
            (!where?.id || s.id === where.id) &&
            (!where?.slug || s.slug === where.slug) &&
            (where?.isActive === undefined || s.isActive === where.isActive)
        );
        return found ? { ...found } : null;
      },
      create: async ({ data }: any) => {
        const created = {
          id: crypto.randomUUID(),
          name: data.name,
          slug: data.slug,
          customDomain: data.customDomain ?? null,
          isActive: data.isActive ?? true,
          businessType: data.businessType ?? 'general',
          variantSchema:
            data.variantSchema === Prisma.JsonNull ? null : (data.variantSchema ?? null),
          logoUrl: data.logoUrl ?? null,
          faviconUrl: data.faviconUrl ?? null,
          heroBannerUrl: data.heroBannerUrl ?? null,
          heroTitle: data.heroTitle ?? 'Bienvenido a nuestra tienda',
          heroSubtitle: data.heroSubtitle ?? 'Explora nuestros productos y compra seguro.',
          primaryColor: data.primaryColor ?? '#0F172A',
          secondaryColor: data.secondaryColor ?? '#334155',
          accentColor: data.accentColor ?? '#2563EB',
          backgroundColor: data.backgroundColor ?? '#FFFFFF',
          fontFamily: data.fontFamily ?? 'Inter',
          announcementText: data.announcementText ?? null,
          announcementBgColor: data.announcementBgColor ?? '#0F172A',
          cardStyle: data.cardStyle ?? 'elevated',
          borderRadius: data.borderRadius ?? 'rounded',
          themePreset: data.themePreset ?? 'minimal-luxe',
          freeShippingThreshold:
            data.freeShippingThreshold === undefined || data.freeShippingThreshold === null
              ? null
              : data.freeShippingThreshold instanceof Prisma.Decimal
                ? data.freeShippingThreshold
                : new Prisma.Decimal(data.freeShippingThreshold),
          homeSections:
            data.homeSections === Prisma.JsonNull ? null : (data.homeSections ?? null),
          currency: data.currency ?? 'COP',
          whatsappNumber: data.whatsappNumber ?? null,
          contactEmail: data.contactEmail ?? null,
          instagramUrl: data.instagramUrl ?? null,
          footerText: data.footerText ?? null,
          bankDetails: data.bankDetails === Prisma.JsonNull ? null : data.bankDetails ?? null,
          mercadopagoPublicKey: data.mercadopagoPublicKey ?? null,
          mercadopagoAccessToken: data.mercadopagoAccessToken ?? null,
          activePaymentMethods: data.activePaymentMethods ?? [PaymentMethod.TRANSFER],
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.stores.push(created);
        return { ...created };
      },
      update: async ({ where, data }: any) => {
        const found = store.stores.find((s) => s.id === where.id);
        if (!found) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        Object.assign(found, data, {
          ...(data.bankDetails === Prisma.JsonNull ? { bankDetails: null } : {}),
          ...(data.variantSchema === Prisma.JsonNull ? { variantSchema: null } : {}),
          ...(data.homeSections === Prisma.JsonNull ? { homeSections: null } : {}),
          updatedAt: new Date(),
        });
        return { ...found };
      },
      delete: async ({ where }: any) => {
        const idx = store.stores.findIndex((s) => s.id === where.id);
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        const [removed] = store.stores.splice(idx, 1);
        return removed;
      },
      count: async () => store.stores.length,
    },
    user: {
      findUnique: async ({ where, select }: any) => {
        const found = store.users.find(
          (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email)
        );
        return found ? applySelect(found, select) : null;
      },
      findFirst: async ({ where, select }: any) => {
        const found = store.users.find(
          (u) =>
            (!where?.role || u.role === where.role) &&
            (!where?.storeId || u.storeId === where.storeId) &&
            (!where?.email || u.email === where.email)
        );
        return found ? applySelect(found, select) : null;
      },
      findMany: async ({ where, select }: any = {}) => {
        const list = store.users.filter(
          (u) =>
            (!where?.storeId || u.storeId === where.storeId) &&
            (!where?.role || u.role === where.role)
        );
        return list.map((u) => applySelect(u, select));
      },
      create: async ({ data, select }: any) => {
        const created = {
          id: crypto.randomUUID(),
          storeId: data.storeId ?? null,
          email: data.email,
          passwordHash: data.passwordHash,
          fullName: data.fullName,
          phone: data.phone ?? null,
          role: data.role ?? Role.CUSTOMER,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.users.push(created);
        return applySelect(created, select);
      },
      update: async ({ where, data, select }: any) => {
        const found = store.users.find(
          (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email)
        );
        if (!found) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        Object.assign(found, data, { updatedAt: new Date() });
        return applySelect(found, select);
      },
      upsert: async ({ where, update, create, select }: any) => {
        const existing = store.users.find(
          (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email)
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return applySelect(existing, select);
        }
        const created = {
          id: create.id ?? crypto.randomUUID(),
          storeId: create.storeId ?? null,
          email: create.email,
          passwordHash: create.passwordHash,
          fullName: create.fullName,
          phone: create.phone ?? null,
          role: create.role ?? Role.CUSTOMER,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.users.push(created);
        return applySelect(created, select);
      },
      delete: async ({ where, select }: any) => {
        const idx = store.users.findIndex(
          (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email)
        );
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        const [removed] = store.users.splice(idx, 1);
        return applySelect(removed, select);
      },
      count: async ({ where }: any = {}) =>
        store.users.filter((u) => (!where?.role || u.role === where.role)).length,
      deleteMany: async ({ where }: any = {}) => {
        const before = store.users.length;
        store.users = store.users.filter((u) => !(where?.storeId && u.storeId === where.storeId));
        return { count: before - store.users.length };
      },
    },
    category: {
      findMany: async ({ where, select, include }: any = {}) => {
        const list = store.categories.filter((c) =>
          (!where?.storeId || c.storeId === where.storeId) &&
          (where?.isActive === undefined || c.isActive === where.isActive)
        );
        return list.map((c) => {
          const out = applySelect(c, select);
          const countConfig = include?._count?.select?.products ?? select?._count?.select?.products;
          if (countConfig) {
            const onlyActive = typeof countConfig === 'object' && countConfig?.where?.isActive === true;
            out._count = {
              products: store.products.filter(
                (p) => p.categoryId === c.id && (!onlyActive || p.isActive)
              ).length,
            };
          }
          return out;
        });
      },
      findUnique: async ({ where, select }: any) => {
        const found = store.categories.find(
          (c) => (where.id && c.id === where.id)
        );
        return found ? applySelect(found, select) : null;
      },
      findFirst: async ({ where, select }: any) => {
        const found = store.categories.find(
          (c) =>
            (!where?.storeId || c.storeId === where.storeId) &&
            (!where?.slug || c.slug === where.slug) &&
            (where?.isActive === undefined || c.isActive === where.isActive)
        );
        return found ? applySelect(found, select) : null;
      },
      create: async ({ data }: any) => {
        const created = {
          id: crypto.randomUUID(),
          storeId: data.storeId,
          name: data.name,
          slug: data.slug,
          isActive: data.isActive ?? true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.categories.unshift(created);
        return { ...created };
      },
      update: async ({ where, data }: any) => {
        const found = store.categories.find((c) => c.id === where.id);
        if (!found) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        Object.assign(found, data, { updatedAt: new Date() });
        return { ...found };
      },
      delete: async ({ where }: any) => {
        const idx = store.categories.findIndex((c) => c.id === where.id);
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        const [removed] = store.categories.splice(idx, 1);
        return removed;
      },
      deleteMany: async ({ where }: any = {}) => {
        const before = store.categories.length;
        store.categories = store.categories.filter((c) => !(where?.storeId && c.storeId === where.storeId));
        return { count: before - store.categories.length };
      },
    },
    product: {
      findMany: async ({ where, orderBy, skip = 0, take, select, include }: any = {}) => {
        let list = store.products.filter((p) => matchProductWhere(p, where));
        if (orderBy?.price === 'asc') {
          list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
        } else if (orderBy?.price === 'desc') {
          list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
        } else {
          list = [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        if (typeof take === 'number') {
          list = list.slice(skip, skip + take);
        }
        return list.map((p) => {
          const hydrated = hydrateProduct(p, include);
          return select ? applySelect(hydrated, select) : hydrated;
        });
      },
      findFirst: async ({ where, include }: any) => {
        const found = store.products.find((p) => matchProductWhere(p, where));
        return found ? hydrateProduct(found, include) : null;
      },
      count: async ({ where }: any = {}) =>
        store.products.filter((p) => matchProductWhere(p, where)).length,
      create: async ({ data, include }: any) => {
        const created = {
          id: crypto.randomUUID(),
          storeId: data.storeId,
          name: data.name,
          slug: data.slug,
          description: data.description,
          price: data.price instanceof Prisma.Decimal ? data.price : new Prisma.Decimal(data.price),
          compareAtPrice:
            data.compareAtPrice == null
              ? null
              : data.compareAtPrice instanceof Prisma.Decimal
                ? data.compareAtPrice
                : new Prisma.Decimal(data.compareAtPrice),
          stock: data.stock ?? 0,
          images: data.images ?? [],
          variants: data.variants === Prisma.JsonNull ? null : (data.variants ?? null),
          specs: data.specs === Prisma.JsonNull ? null : (data.specs ?? null),
          categoryId: data.categoryId,
          isActive: data.isActive ?? true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.products.unshift(created);
        return hydrateProduct(created, include);
      },
      update: async ({ where, data, select, include }: any) => {
        const found = store.products.find((p) => p.id === where.id);
        if (!found) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        const next: Record<string, any> = { ...data, updatedAt: new Date() };
        if (data.category?.connect?.id) {
          next.categoryId = data.category.connect.id;
          delete next.category;
        }
        if (data.variants === Prisma.JsonNull) next.variants = null;
        if (data.specs === Prisma.JsonNull) next.specs = null;
        if (data.stock && typeof data.stock === 'object' && 'increment' in data.stock) {
          next.stock = found.stock + data.stock.increment;
        }
        Object.assign(found, next);
        const hydrated = hydrateProduct(found, include);
        return select ? applySelect(hydrated, select) : hydrated;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const p of store.products) {
          if (where.storeId && p.storeId !== where.storeId) continue;
          if (where.id && p.id !== where.id) continue;
          if (where.isActive !== undefined && p.isActive !== where.isActive) continue;
          if (where.stock?.gte !== undefined && p.stock < where.stock.gte) continue;
          if (data.stock?.decrement !== undefined) {
            p.stock -= data.stock.decrement;
          }
          p.updatedAt = new Date();
          count += 1;
        }
        return { count };
      },
      delete: async ({ where }: any) => {
        const idx = store.products.findIndex((p) => p.id === where.id);
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        const [removed] = store.products.splice(idx, 1);
        return removed;
      },
      deleteMany: async ({ where }: any = {}) => {
        const before = store.products.length;
        store.products = store.products.filter((p) => !(where?.storeId && p.storeId === where.storeId));
        return { count: before - store.products.length };
      },
    },
    shippingZone: {
      findMany: async ({ where, select }: any = {}) => {
        return store.shippingZones
          .filter((z) =>
            (!where?.storeId || z.storeId === where.storeId) &&
            (where?.isActive === undefined || z.isActive === where.isActive)
          )
          .sort((a, b) => a.department.localeCompare(b.department) || a.city.localeCompare(b.city))
          .map((z) => applySelect(z, select));
      },
      findFirst: async ({ where }: any) => {
        const found = store.shippingZones.find(
          (z) =>
            (!where?.storeId || z.storeId === where.storeId) &&
            (!where?.id || z.id === where.id) &&
            (where?.isActive === undefined || z.isActive === where.isActive)
        );
        return found ? { ...found } : null;
      },
      create: async ({ data }: any) => {
        const created = {
          id: crypto.randomUUID(),
          storeId: data.storeId,
          department: data.department,
          city: data.city,
          cost: data.cost instanceof Prisma.Decimal ? data.cost : new Prisma.Decimal(data.cost),
          estimatedDays: data.estimatedDays,
          isActive: data.isActive ?? true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.shippingZones.push(created);
        return { ...created };
      },
      update: async ({ where, data }: any) => {
        const found = store.shippingZones.find((z) => z.id === where.id);
        if (!found) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        Object.assign(found, data, { updatedAt: new Date() });
        return { ...found };
      },
      delete: async ({ where }: any) => {
        const idx = store.shippingZones.findIndex((z) => z.id === where.id);
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        const [removed] = store.shippingZones.splice(idx, 1);
        return removed;
      },
      deleteMany: async ({ where }: any = {}) => {
        const before = store.shippingZones.length;
        store.shippingZones = store.shippingZones.filter((z) => !(where?.storeId && z.storeId === where.storeId));
        return { count: before - store.shippingZones.length };
      },
    },
    order: {
      findMany: async ({ where, skip = 0, take, select, include }: any = {}) => {
        let list = store.orders
          .filter((o) => matchOrderWhere(o, where))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        if (typeof take === 'number') {
          list = list.slice(skip, skip + take);
        }
        return list.map((o) => hydrateOrder(o, { select, include }));
      },
      count: async ({ where }: any = {}) =>
        store.orders.filter((o) => matchOrderWhere(o, where)).length,
      findUnique: async ({ where, select, include }: any) => {
        const found = store.orders.find((o) => o.id === where.id);
        return found ? hydrateOrder(found, { select, include }) : null;
      },
      create: async ({ data, select, include }: any) => {
        const orderId = crypto.randomUUID();
        const created = {
          id: orderId,
          storeId: data.storeId,
          orderNumber: store.nextOrderNumber++,
          customerId: data.customerId ?? null,
          shippingZoneId: data.shippingZoneId ?? null,
          guestInfo: data.guestInfo ?? null,
          orderAccessTokenHash: data.orderAccessTokenHash ?? null,
          subtotal: data.subtotal,
          discountAmount: data.discountAmount ?? new Prisma.Decimal('0.00'),
          couponCode: data.couponCode ?? null,
          shippingCost: data.shippingCost,
          total: data.total,
          paymentMethod: data.paymentMethod,
          paymentStatus: data.paymentStatus ?? PaymentStatus.PENDING,
          orderStatus: data.orderStatus ?? OrderStatus.NEW,
          stockRestored: false,
          paymentProofUrl: null,
          externalPaymentId: null,
          trackingNumber: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.orders.unshift(created);
        if (data.items?.create) {
          for (const item of data.items.create) {
            store.orderItems.push({
              id: crypto.randomUUID(),
              orderId,
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              selectedOptions: item.selectedOptions === Prisma.JsonNull ? null : (item.selectedOptions ?? null),
            });
          }
        }
        return hydrateOrder(created, { select, include });
      },
      update: async ({ where, data, select, include }: any) => {
        const found = store.orders.find((o) => o.id === where.id);
        if (!found) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        Object.assign(found, data, { updatedAt: new Date() });
        return hydrateOrder(found, { select, include });
      },
      deleteMany: async ({ where }: any = {}) => {
        const before = store.orders.length;
        store.orders = store.orders.filter((o) => !(where?.storeId && o.storeId === where.storeId));
        return { count: before - store.orders.length };
      },
    },
    orderItem: {
      count: async ({ where }: any) =>
        store.orderItems.filter((item) => item.productId === where.productId).length,
      deleteMany: async ({ where }: any = {}) => {
        const before = store.orderItems.length;
        if (where?.order?.storeId) {
          const storeOrderIds = new Set(store.orders.filter((o) => o.storeId === where.order.storeId).map((o) => o.id));
          store.orderItems = store.orderItems.filter((item) => !storeOrderIds.has(item.orderId));
        }
        return { count: before - store.orderItems.length };
      },
    },
    orderAuditLog: {
      create: async ({ data }: any) => {
        const created = {
          id: crypto.randomUUID(),
          orderId: data.orderId,
          changedByUserId: data.changedByUserId ?? null,
          previousStatus: data.previousStatus,
          newStatus: data.newStatus,
          notes: data.notes ?? null,
          ipAddress: data.ipAddress ?? null,
          createdAt: data.createdAt ?? new Date(),
        };
        store.orderAuditLogs.push(created);
        return { ...created };
      },
      deleteMany: async ({ where }: any = {}) => {
        const before = store.orderAuditLogs.length;
        if (where?.order?.storeId) {
          const storeOrderIds = new Set(store.orders.filter((o) => o.storeId === where.order.storeId).map((o) => o.id));
          store.orderAuditLogs = store.orderAuditLogs.filter((log) => !storeOrderIds.has(log.orderId));
        }
        return { count: before - store.orderAuditLogs.length };
      },
    },
    coupon: {
      findMany: async ({ where, orderBy }: any = {}) => {
        let list = store.coupons.filter(
          (c) =>
            (!where?.storeId || c.storeId === where.storeId) &&
            (where?.isActive === undefined || c.isActive === where.isActive)
        );
        if (orderBy?.createdAt === 'desc') {
          list = [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        return list.map((c) => ({ ...c }));
      },
      findFirst: async ({ where }: any = {}) => {
        const found = store.coupons.find(
          (c) =>
            (!where?.id || c.id === where.id) &&
            (!where?.storeId || c.storeId === where.storeId) &&
            (!where?.code || c.code === where.code) &&
            (where?.isActive === undefined || c.isActive === where.isActive)
        );
        return found ? { ...found } : null;
      },
      findUnique: async ({ where }: any) => {
        const found = store.coupons.find(
          (c) =>
            (where?.id && c.id === where.id) ||
            (where?.storeId_code && c.storeId === where.storeId_code.storeId && c.code === where.storeId_code.code)
        );
        return found ? { ...found } : null;
      },
      create: async ({ data }: any) => {
        const created = {
          id: crypto.randomUUID(),
          storeId: data.storeId,
          code: data.code,
          discountType: data.discountType,
          value: data.value instanceof Prisma.Decimal ? data.value : new Prisma.Decimal(data.value),
          minOrderAmount:
            data.minOrderAmount == null
              ? null
              : data.minOrderAmount instanceof Prisma.Decimal
                ? data.minOrderAmount
                : new Prisma.Decimal(data.minOrderAmount),
          maxUses: data.maxUses ?? null,
          usedCount: data.usedCount ?? 0,
          expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
          isActive: data.isActive ?? true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.coupons.unshift(created);
        return { ...created };
      },
      update: async ({ where, data }: any) => {
        const found = store.coupons.find((c) => c.id === where.id);
        if (!found) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        const next: Record<string, any> = { ...data, updatedAt: new Date() };
        if (data.usedCount && typeof data.usedCount === 'object' && 'increment' in data.usedCount) {
          next.usedCount = found.usedCount + data.usedCount.increment;
        }
        Object.assign(found, next);
        return { ...found };
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const c of store.coupons) {
          if (where.id && c.id !== where.id) continue;
          if (where.storeId && c.storeId !== where.storeId) continue;
          if (where.isActive !== undefined && c.isActive !== where.isActive) continue;
          if (where.usedCount?.lt !== undefined && !(c.usedCount < where.usedCount.lt)) continue;
          if (data.usedCount?.increment !== undefined) {
            c.usedCount += data.usedCount.increment;
          }
          c.updatedAt = new Date();
          count += 1;
        }
        return { count };
      },
      delete: async ({ where }: any) => {
        const idx = store.coupons.findIndex((c) => c.id === where.id);
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '6.0.0' });
        }
        const [removed] = store.coupons.splice(idx, 1);
        return removed;
      },
      deleteMany: async ({ where }: any = {}) => {
        const before = store.coupons.length;
        store.coupons = store.coupons.filter((c) => !(where?.storeId && c.storeId === where.storeId));
        return { count: before - store.coupons.length };
      },
      count: async ({ where }: any = {}) =>
        store.coupons.filter((c) => !where?.storeId || c.storeId === where.storeId).length,
    },
  };

  return client as PrismaClient;
}

function initPrisma(): PrismaClient {
  if (global.__prismaClient) {
    return global.__prismaClient;
  }

  if (!env.databaseUrl) {
    const mockClient = createInMemoryPrisma();
    global.__prismaClient = mockClient;
    return mockClient;
  }

  try {
    const realClient = new PrismaClient({
      log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
    });
    if (env.nodeEnv !== 'production') {
      global.__prismaClient = realClient;
    }
    return realClient;
  } catch {
    const mockClient = createInMemoryPrisma();
    global.__prismaClient = mockClient;
    return mockClient;
  }
}

export const prisma = initPrisma();
