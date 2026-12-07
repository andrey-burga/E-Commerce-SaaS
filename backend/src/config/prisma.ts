import crypto from 'crypto';
import {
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
  console.warn('[AI Studio] DATABASE_URL not configured — using in-memory Prisma store');

  const now = new Date();
  const adminId = '00000000-0000-4000-8000-000000000001';

  const catAudioId = '10000000-0000-4000-8000-000000000001';
  const catDeskId = '10000000-0000-4000-8000-000000000002';
  const catLightId = '10000000-0000-4000-8000-000000000003';
  const catAccId = '10000000-0000-4000-8000-000000000004';

  const zoneBogotaId = '30000000-0000-4000-8000-000000000001';
  const zoneMedellinId = '30000000-0000-4000-8000-000000000002';
  const zoneCaliId = '30000000-0000-4000-8000-000000000003';
  const zoneBarranquillaId = '30000000-0000-4000-8000-000000000004';

  const store = {
    storeConfigs: [
      {
        id: '00000000-0000-4000-9000-000000000001',
        singletonKey: 'DEFAULT',
        storeName: 'Atelier Store',
        logoUrl: null as string | null,
        primaryColor: '#0F172A',
        secondaryColor: '#334155',
        accentColor: '#2563EB',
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
    ],
    users: [
      {
        id: adminId,
        email: 'admin@tienda.com',
        passwordHash: bcrypt.hashSync('Admin12345!', 10),
        fullName: 'Administrador Principal',
        phone: '+57 300 000 0000',
        role: Role.SUPERADMIN,
        createdAt: now,
        updatedAt: now,
      },
    ],
    categories: [
      { id: catAudioId, name: 'Audio', slug: 'audio', isActive: true, createdAt: now, updatedAt: now },
      { id: catDeskId, name: 'Escritorio', slug: 'escritorio', isActive: true, createdAt: now, updatedAt: now },
      { id: catLightId, name: 'Iluminación', slug: 'iluminacion', isActive: true, createdAt: now, updatedAt: now },
      { id: catAccId, name: 'Accesorios', slug: 'accesorios', isActive: true, createdAt: now, updatedAt: now },
    ],
    products: [
      {
        id: '20000000-0000-4000-8000-000000000001',
        name: 'Audífonos Studio ANC Pro',
        slug: 'audifonos-studio-anc-pro',
        description:
          'Audífonos inalámbricos con cancelación activa de ruido híbrida, 40 horas de batería y almohadillas en espuma viscoelástica.',
        price: new Prisma.Decimal('429000.00'),
        compareAtPrice: new Prisma.Decimal('499000.00'),
        stock: 14,
        images: [] as string[],
        categoryId: catAudioId,
        isActive: true,
        createdAt: new Date(now.getTime() - 10000),
        updatedAt: now,
      },
      {
        id: '20000000-0000-4000-8000-000000000002',
        name: 'Teclado Mecánico Compacto 75%',
        slug: 'teclado-mecanico-compacto-75',
        description:
          'Chasis de aluminio anodizado, switches lineales silenciosos hot-swap y conectividad inalámbrica tri-modo.',
        price: new Prisma.Decimal('359000.00'),
        compareAtPrice: null as Prisma.Decimal | null,
        stock: 9,
        images: [] as string[],
        categoryId: catDeskId,
        isActive: true,
        createdAt: new Date(now.getTime() - 20000),
        updatedAt: now,
      },
      {
        id: '20000000-0000-4000-8000-000000000003',
        name: 'Lámpara de Escritorio Arquitectónica',
        slug: 'lampara-escritorio-arquitectonica',
        description:
          'Iluminación LED regulable de alto CRI (95+) con brazo articulado en acero mate y control táctil de temperatura.',
        price: new Prisma.Decimal('245000.00'),
        compareAtPrice: new Prisma.Decimal('290000.00'),
        stock: 18,
        images: [] as string[],
        categoryId: catLightId,
        isActive: true,
        createdAt: new Date(now.getTime() - 30000),
        updatedAt: now,
      },
      {
        id: '20000000-0000-4000-8000-000000000004',
        name: 'Base Elevadora en Aluminio',
        slug: 'base-elevadora-aluminio',
        description:
          'Soporte ergonómico para portátil de 13 a 17 pulgadas con disipación térmica pasiva y acabados antideslizantes.',
        price: new Prisma.Decimal('149000.00'),
        compareAtPrice: null as Prisma.Decimal | null,
        stock: 22,
        images: [] as string[],
        categoryId: catDeskId,
        isActive: true,
        createdAt: new Date(now.getTime() - 40000),
        updatedAt: now,
      },
      {
        id: '20000000-0000-4000-8000-000000000005',
        name: 'Parlante Portátil Minimal',
        slug: 'parlante-portatil-minimal',
        description:
          'Sonido envolvente de 360 grados con acabado en tela acústica resistente a salpicaduras IPX5 y carga USB-C.',
        price: new Prisma.Decimal('289000.00'),
        compareAtPrice: null as Prisma.Decimal | null,
        stock: 7,
        images: [] as string[],
        categoryId: catAudioId,
        isActive: true,
        createdAt: new Date(now.getTime() - 50000),
        updatedAt: now,
      },
      {
        id: '20000000-0000-4000-8000-000000000006',
        name: 'Organizador Magnético de Cables',
        slug: 'organizador-magnetico-cables',
        description:
          'Set de 3 guías magnéticas en silicona mate y base metálica para mantener el escritorio libre de enredos.',
        price: new Prisma.Decimal('68000.00'),
        compareAtPrice: new Prisma.Decimal('85000.00'),
        stock: 35,
        images: [] as string[],
        categoryId: catAccId,
        isActive: true,
        createdAt: new Date(now.getTime() - 60000),
        updatedAt: now,
      },
    ],
    shippingZones: [
      {
        id: zoneBogotaId,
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
        department: 'Valle del Cauca',
        city: 'Cali',
        cost: new Prisma.Decimal('16000.00'),
        estimatedDays: '2-3 días hábiles',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: zoneBarranquillaId,
        department: 'Atlántico',
        city: 'Barranquilla',
        cost: new Prisma.Decimal('18000.00'),
        estimatedDays: '3-4 días hábiles',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    orders: [
      {
        id: '40000000-0000-4000-8000-000000001001',
        orderNumber: 1001,
        customerId: null as string | null,
        shippingZoneId: zoneBogotaId as string | null,
        guestInfo: {
          fullName: 'Camila Mendoza',
          email: 'camila.mendoza@ejemplo.com',
          phone: '+57 312 456 7890',
          address: 'Calle 93 #14-20, Apto 402',
          city: 'Bogotá, Bogotá D.C.',
        } as Prisma.JsonValue | null,
        orderAccessTokenHash: null as string | null,
        subtotal: new Prisma.Decimal('429000.00'),
        shippingCost: new Prisma.Decimal('12000.00'),
        total: new Prisma.Decimal('441000.00'),
        paymentMethod: PaymentMethod.TRANSFER,
        paymentStatus: PaymentStatus.PENDING,
        orderStatus: OrderStatus.NEW,
        stockRestored: false,
        paymentProofUrl: null as string | null,
        externalPaymentId: null as string | null,
        trackingNumber: null as string | null,
        createdAt: new Date(now.getTime() - 3600_000),
        updatedAt: new Date(now.getTime() - 3600_000),
      },
    ],
    orderItems: [
      {
        id: '50000000-0000-4000-8000-000000000001',
        orderId: '40000000-0000-4000-8000-000000001001',
        productId: '20000000-0000-4000-8000-000000000001',
        quantity: 1,
        unitPrice: new Prisma.Decimal('429000.00'),
      },
    ],
    orderAuditLogs: [
      {
        id: '60000000-0000-4000-8000-000000000001',
        orderId: '40000000-0000-4000-8000-000000001001',
        changedByUserId: null as string | null,
        previousStatus: 'NONE',
        newStatus: 'ORDER:NEW|PAYMENT:PENDING',
        notes: 'Orden creada con reserva atómica de stock',
        ipAddress: '127.0.0.1' as string | null,
        createdAt: new Date(now.getTime() - 3600_000),
      },
    ],
    nextOrderNumber: 1002,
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
    if (where.orderStatus && o.orderStatus !== where.orderStatus) return false;
    if (where.paymentStatus && o.paymentStatus !== where.paymentStatus) return false;
    if (where.paymentMethod && o.paymentMethod !== where.paymentMethod) return false;
    if (where.OR && Array.isArray(where.OR)) {
      const matchesOr = where.OR.some((clause: any) => {
        if (clause.orderNumber !== undefined && o.orderNumber === clause.orderNumber) return true;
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
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(client),
    storeConfig: {
      findUnique: async ({ where, select }: any) => {
        const found = store.storeConfigs.find((c) => c.singletonKey === where.singletonKey);
        return found ? applySelect(found, select) : null;
      },
      upsert: async ({ where, create, update, select }: any) => {
        let existing = store.storeConfigs.find((c) => c.singletonKey === where.singletonKey);
        if (!existing) {
          existing = {
            id: crypto.randomUUID(),
            singletonKey: where.singletonKey,
            storeName: create.storeName,
            logoUrl: create.logoUrl ?? null,
            primaryColor: create.primaryColor,
            secondaryColor: create.secondaryColor,
            accentColor: create.accentColor,
            bankDetails: create.bankDetails === Prisma.JsonNull ? null : create.bankDetails ?? null,
            mercadopagoPublicKey: create.mercadopagoPublicKey ?? null,
            mercadopagoAccessToken: create.mercadopagoAccessToken ?? null,
            activePaymentMethods: create.activePaymentMethods ?? [PaymentMethod.TRANSFER],
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          store.storeConfigs.push(existing);
        } else {
          Object.assign(existing, {
            ...update,
            ...(update.bankDetails === Prisma.JsonNull ? { bankDetails: null } : {}),
            updatedAt: new Date(),
          });
        }
        return applySelect(existing, select);
      },
    },
    user: {
      findUnique: async ({ where, select }: any) => {
        const found = store.users.find(
          (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email)
        );
        return found ? applySelect(found, select) : null;
      },
      findFirst: async ({ where, select }: any) => {
        const found = store.users.find((u) => !where?.role || u.role === where.role);
        return found ? applySelect(found, select) : null;
      },
      create: async ({ data, select }: any) => {
        const created = {
          id: crypto.randomUUID(),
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
    },
    category: {
      findMany: async ({ where, select, include }: any = {}) => {
        const list = store.categories.filter((c) =>
          where?.isActive !== undefined ? c.isActive === where.isActive : true
        );
        return list.map((c) => {
          const out = applySelect(c, select);
          if (include?._count?.select?.products) {
            out._count = {
              products: store.products.filter((p) => p.categoryId === c.id).length,
            };
          }
          return out;
        });
      },
      findUnique: async ({ where, select }: any) => {
        const found = store.categories.find(
          (c) => (where.id && c.id === where.id) || (where.slug && c.slug === where.slug)
        );
        return found ? applySelect(found, select) : null;
      },
      create: async ({ data }: any) => {
        const created = {
          id: crypto.randomUUID(),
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
          throw new Prisma.PrismaClientKnownRequestError('Not found', {
            code: 'P2025',
            clientVersion: '6.0.0',
          });
        }
        Object.assign(found, data, { updatedAt: new Date() });
        return { ...found };
      },
      delete: async ({ where }: any) => {
        const idx = store.categories.findIndex((c) => c.id === where.id);
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', {
            code: 'P2025',
            clientVersion: '6.0.0',
          });
        }
        const [removed] = store.categories.splice(idx, 1);
        return removed;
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
          throw new Prisma.PrismaClientKnownRequestError('Not found', {
            code: 'P2025',
            clientVersion: '6.0.0',
          });
        }
        const next: Record<string, any> = { ...data, updatedAt: new Date() };
        if (data.category?.connect?.id) {
          next.categoryId = data.category.connect.id;
          delete next.category;
        }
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
          throw new Prisma.PrismaClientKnownRequestError('Not found', {
            code: 'P2025',
            clientVersion: '6.0.0',
          });
        }
        const [removed] = store.products.splice(idx, 1);
        return removed;
      },
    },
    shippingZone: {
      findMany: async ({ where, select }: any = {}) => {
        return store.shippingZones
          .filter((z) => (where?.isActive !== undefined ? z.isActive === where.isActive : true))
          .sort((a, b) => a.department.localeCompare(b.department) || a.city.localeCompare(b.city))
          .map((z) => applySelect(z, select));
      },
      findFirst: async ({ where }: any) => {
        const found = store.shippingZones.find(
          (z) =>
            (!where?.id || z.id === where.id) &&
            (where?.isActive === undefined || z.isActive === where.isActive)
        );
        return found ? { ...found } : null;
      },
      create: async ({ data }: any) => {
        const created = {
          id: crypto.randomUUID(),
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
          throw new Prisma.PrismaClientKnownRequestError('Not found', {
            code: 'P2025',
            clientVersion: '6.0.0',
          });
        }
        Object.assign(found, data, { updatedAt: new Date() });
        return { ...found };
      },
      delete: async ({ where }: any) => {
        const idx = store.shippingZones.findIndex((z) => z.id === where.id);
        if (idx === -1) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', {
            code: 'P2025',
            clientVersion: '6.0.0',
          });
        }
        const [removed] = store.shippingZones.splice(idx, 1);
        return removed;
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
          orderNumber: store.nextOrderNumber++,
          customerId: data.customerId ?? null,
          shippingZoneId: data.shippingZoneId ?? null,
          guestInfo: data.guestInfo ?? null,
          orderAccessTokenHash: data.orderAccessTokenHash ?? null,
          subtotal: data.subtotal,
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
            });
          }
        }
        return hydrateOrder(created, { select, include });
      },
      update: async ({ where, data, select, include }: any) => {
        const found = store.orders.find((o) => o.id === where.id);
        if (!found) {
          throw new Prisma.PrismaClientKnownRequestError('Not found', {
            code: 'P2025',
            clientVersion: '6.0.0',
          });
        }
        Object.assign(found, data, { updatedAt: new Date() });
        return hydrateOrder(found, { select, include });
      },
    },
    orderItem: {
      count: async ({ where }: any) =>
        store.orderItems.filter((item) => item.productId === where.productId).length,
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
          createdAt: new Date(),
        };
        store.orderAuditLogs.push(created);
        return { ...created };
      },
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
