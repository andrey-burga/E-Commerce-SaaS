import 'dotenv/config';
import crypto from 'crypto';
import { OrderStatus, PaymentMethod, PaymentStatus, Prisma, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

export async function ensureSeeded(prisma: PrismaClient): Promise<{ seeded: boolean; demoSeeded: boolean }> {
  const disableDemoSeed = process.env.DISABLE_DEMO_SEED === 'true';
  const envEmail = process.env.INITIAL_SUPERADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.INITIAL_SUPERADMIN_PASSWORD;
  const hasExplicitSuperadminEnv = Boolean(envEmail && envPassword && envPassword.length > 0);

  const existingSuperadminBefore = await prisma.user.findFirst({
    where: { role: Role.SUPERADMIN },
    select: { id: true },
  });
  const existingStoreCount = await prisma.store.count();

  let superadminUpserted = false;
  let demoSuperadminRemoved = false;

  if (hasExplicitSuperadminEnv && envEmail && envPassword) {
    const superadminPasswordHash = await bcrypt.hash(envPassword, 10);
    await prisma.user.upsert({
      where: { email: envEmail },
      update: {
        passwordHash: superadminPasswordHash,
        role: Role.SUPERADMIN,
        storeId: null,
      },
      create: {
        id: crypto.randomUUID(),
        storeId: null,
        email: envEmail,
        passwordHash: superadminPasswordHash,
        fullName: 'Superadministrador SaaS',
        phone: null,
        role: Role.SUPERADMIN,
      },
    });
    superadminUpserted = true;
  }

  if (disableDemoSeed && envEmail && envEmail !== 'superadmin@saas.com') {
    const demoUser = await prisma.user.findUnique({
      where: { email: 'superadmin@saas.com' },
      select: { id: true },
    });
    if (demoUser) {
      const ordersCount = await prisma.order.count({
        where: { customerId: demoUser.id },
      });
      if (ordersCount === 0) {
        await prisma.user.delete({ where: { id: demoUser.id } });
        demoSuperadminRemoved = true;
      }
    }
  }

  if (disableDemoSeed) {
    let createdFallback = false;
    if (!hasExplicitSuperadminEnv && !existingSuperadminBefore) {
      const fallbackHash = await bcrypt.hash('SuperAdmin123!', 10);
      await prisma.user.upsert({
        where: { email: 'superadmin@saas.com' },
        update: {
          passwordHash: fallbackHash,
          role: Role.SUPERADMIN,
          storeId: null,
        },
        create: {
          id: '00000000-0000-4000-8000-000000000001',
          storeId: null,
          email: 'superadmin@saas.com',
          passwordHash: fallbackHash,
          fullName: 'Superadministrador SaaS',
          phone: null,
          role: Role.SUPERADMIN,
        },
      });
      createdFallback = true;
    }
    return {
      seeded: superadminUpserted || createdFallback || demoSuperadminRemoved,
      demoSeeded: false,
    };
  }

  if (existingStoreCount > 0 || (existingSuperadminBefore && !hasExplicitSuperadminEnv)) {
    return {
      seeded: superadminUpserted || demoSuperadminRemoved,
      demoSeeded: false,
    };
  }

  const now = new Date();
  const adminPasswordHash = await bcrypt.hash('Admin12345!', 10);
  const fallbackSuperadminHash = await bcrypt.hash('SuperAdmin123!', 10);

  await prisma.$transaction(async (tx) => {
    if (!hasExplicitSuperadminEnv && !existingSuperadminBefore) {
      await tx.user.create({
        data: {
          id: '00000000-0000-4000-8000-000000000001',
          storeId: null,
          email: 'superadmin@saas.com',
          passwordHash: fallbackSuperadminHash,
          fullName: 'Superadministrador SaaS',
          phone: '+57 300 111 2222',
          role: Role.SUPERADMIN,
        },
      });
    }

    const store1 = await tx.store.create({
      data: {
        id: '10000000-0000-4000-8000-000000000001',
        name: 'Atelier Store',
        slug: 'default',
        isActive: true,
        heroTitle: 'Productos seleccionados con envío nacional y pago seguro',
        heroSubtitle: 'Explora nuestro catálogo disponible en tiempo real y realiza tu pedido en minutos.',
        primaryColor: '#0F172A',
        secondaryColor: '#334155',
        accentColor: '#2563EB',
        backgroundColor: '#FAFAF9',
        fontFamily: 'Plus Jakarta Sans',
        announcementText: 'Envío gratis en Colombia por compras superiores a $250.000',
        announcementBgColor: '#0F172A',
        cardStyle: 'elevated',
        borderRadius: 'rounded',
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
        },
        activePaymentMethods: [PaymentMethod.TRANSFER, PaymentMethod.MERCADOPAGO],
      },
    });

    const store2 = await tx.store.create({
      data: {
        id: '10000000-0000-4000-8000-000000000002',
        name: 'Urban Style Streetwear',
        slug: 'urban-style',
        isActive: true,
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
        currency: 'COP',
        whatsappNumber: '+573119876543',
        contactEmail: 'hola@urbanstyle.co',
        instagramUrl: 'https://instagram.com/urbanstyle',
        footerText: 'Urban Style Co. · Envíos a todo el país.',
        bankDetails: {
          bankName: 'Davivienda',
          accountType: 'Cuenta Corriente',
          accountNumber: '400-998811-2',
          holderName: 'Urban Style S.A.S.',
          documentId: 'NIT 900.221.884-1',
          instructions: 'Envía tu comprobante vía WhatsApp o plataforma.',
        },
        activePaymentMethods: [PaymentMethod.TRANSFER],
      },
    });

    await tx.user.create({
      data: {
        id: '00000000-0000-4000-8000-000000000002',
        storeId: store1.id,
        email: 'admin@tienda.com',
        passwordHash: adminPasswordHash,
        fullName: 'Admin Atelier Store',
        phone: '+57 300 000 0000',
        role: Role.ADMIN,
      },
    });

    await tx.user.create({
      data: {
        id: '00000000-0000-4000-8000-000000000003',
        storeId: store2.id,
        email: 'admin@urban.com',
        passwordHash: adminPasswordHash,
        fullName: 'Admin Urban Style',
        phone: '+57 311 000 0000',
        role: Role.ADMIN,
      },
    });

    const catAudio = await tx.category.create({
      data: { id: '20000000-0000-4000-8000-000000000001', storeId: store1.id, name: 'Audio', slug: 'audio', isActive: true },
    });
    const catDesk = await tx.category.create({
      data: { id: '20000000-0000-4000-8000-000000000002', storeId: store1.id, name: 'Escritorio', slug: 'escritorio', isActive: true },
    });
    const catUrban = await tx.category.create({
      data: { id: '20000000-0000-4000-8000-000000000003', storeId: store2.id, name: 'Hoodies & Jackets', slug: 'hoodies-jackets', isActive: true },
    });
    const catSneakers = await tx.category.create({
      data: { id: '20000000-0000-4000-8000-000000000004', storeId: store2.id, name: 'Calzado', slug: 'calzado', isActive: true },
    });

    const prod1 = await tx.product.create({
      data: {
        id: '40000000-0000-4000-8000-000000000001',
        storeId: store1.id,
        name: 'Audífonos Studio ANC Pro',
        slug: 'audifonos-studio-anc-pro',
        description: 'Audífonos inalámbricos con cancelación activa de ruido híbrida y 40 horas de batería.',
        price: new Prisma.Decimal('429000.00'),
        compareAtPrice: new Prisma.Decimal('499000.00'),
        stock: 14,
        images: [],
        categoryId: catAudio.id,
        isActive: true,
      },
    });
    const prod2 = await tx.product.create({
      data: {
        id: '40000000-0000-4000-8000-000000000002',
        storeId: store1.id,
        name: 'Teclado Mecánico Compacto 75%',
        slug: 'teclado-mecanico-compacto-75',
        description: 'Chasis de aluminio anodizado, switches lineales silenciosos y conectividad inalámbrica.',
        price: new Prisma.Decimal('359000.00'),
        compareAtPrice: null,
        stock: 9,
        images: [],
        categoryId: catDesk.id,
        isActive: true,
      },
    });
    const prod3 = await tx.product.create({
      data: {
        id: '40000000-0000-4000-8000-000000000003',
        storeId: store2.id,
        name: 'Oversized Heavy Hoodie Black',
        slug: 'oversized-heavy-hoodie-black',
        description: 'Hoodie de algodón peinado 450GSM con corte oversize y capucha de doble panel.',
        price: new Prisma.Decimal('220000.00'),
        compareAtPrice: new Prisma.Decimal('260000.00'),
        stock: 25,
        images: [],
        categoryId: catUrban.id,
        isActive: true,
      },
    });
    const prod4 = await tx.product.create({
      data: {
        id: '40000000-0000-4000-8000-000000000004',
        storeId: store2.id,
        name: 'Sneakers Chunky Runner White',
        slug: 'sneakers-chunky-runner-white',
        description: 'Tenis urbanos de diseño chunky con suela ultraligera y amortiguación reforzada.',
        price: new Prisma.Decimal('389000.00'),
        compareAtPrice: null,
        stock: 12,
        images: [],
        categoryId: catSneakers.id,
        isActive: true,
      },
    });

    const zoneBogota = await tx.shippingZone.create({
      data: {
        id: '30000000-0000-4000-8000-000000000001',
        storeId: store1.id,
        department: 'Bogotá D.C.',
        city: 'Bogotá',
        cost: new Prisma.Decimal('12000.00'),
        estimatedDays: '1-2 días hábiles',
        isActive: true,
      },
    });
    await tx.shippingZone.create({
      data: {
        id: '30000000-0000-4000-8000-000000000002',
        storeId: store1.id,
        department: 'Antioquia',
        city: 'Medellín',
        cost: new Prisma.Decimal('15000.00'),
        estimatedDays: '2-3 días hábiles',
        isActive: true,
      },
    });
    const zoneCali = await tx.shippingZone.create({
      data: {
        id: '30000000-0000-4000-8000-000000000003',
        storeId: store2.id,
        department: 'Valle del Cauca',
        city: 'Cali',
        cost: new Prisma.Decimal('14000.00'),
        estimatedDays: '2-3 días hábiles',
        isActive: true,
      },
    });

    const historicalTemplates = [
      { daysAgo: 13, storeId: store1.id, zoneId: zoneBogota.id, prodId: prod1.id, qty: 1, unit: 429000, ship: 12000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Laura Gómez' },
      { daysAgo: 12, storeId: store2.id, zoneId: zoneCali.id, prodId: prod3.id, qty: 2, unit: 220000, ship: 14000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Mateo Díaz' },
      { daysAgo: 11, storeId: store1.id, zoneId: zoneBogota.id, prodId: prod2.id, qty: 1, unit: 359000, ship: 12000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Sofía Castro' },
      { daysAgo: 10, storeId: store2.id, zoneId: zoneCali.id, prodId: prod4.id, qty: 1, unit: 389000, ship: 14000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Andrés Morales' },
      { daysAgo: 9, storeId: store1.id, zoneId: zoneBogota.id, prodId: prod1.id, qty: 2, unit: 429000, ship: 12000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Valentina Ruiz' },
      { daysAgo: 8, storeId: store2.id, zoneId: zoneCali.id, prodId: prod3.id, qty: 1, unit: 220000, ship: 14000, status: OrderStatus.DELIVERED, pay: PaymentStatus.APPROVED, name: 'Diego Herrera' },
      { daysAgo: 7, storeId: store1.id, zoneId: zoneBogota.id, prodId: prod2.id, qty: 2, unit: 359000, ship: 12000, status: OrderStatus.SHIPPED, pay: PaymentStatus.APPROVED, name: 'Mariana Silva' },
      { daysAgo: 6, storeId: store2.id, zoneId: zoneCali.id, prodId: prod4.id, qty: 2, unit: 389000, ship: 14000, status: OrderStatus.SHIPPED, pay: PaymentStatus.APPROVED, name: 'Sebastián Ortiz' },
      { daysAgo: 5, storeId: store1.id, zoneId: zoneBogota.id, prodId: prod1.id, qty: 1, unit: 429000, ship: 12000, status: OrderStatus.SHIPPED, pay: PaymentStatus.APPROVED, name: 'Isabella Vargas' },
      { daysAgo: 4, storeId: store2.id, zoneId: zoneCali.id, prodId: prod3.id, qty: 3, unit: 220000, ship: 14000, status: OrderStatus.PROCESSING, pay: PaymentStatus.APPROVED, name: 'Nicolás Rojas' },
      { daysAgo: 3, storeId: store1.id, zoneId: zoneBogota.id, prodId: prod2.id, qty: 1, unit: 359000, ship: 12000, status: OrderStatus.PROCESSING, pay: PaymentStatus.APPROVED, name: 'Paula Jiménez' },
      { daysAgo: 2, storeId: store2.id, zoneId: zoneCali.id, prodId: prod4.id, qty: 1, unit: 389000, ship: 14000, status: OrderStatus.PROCESSING, pay: PaymentStatus.APPROVED, name: 'Felipe Navarro' },
      { daysAgo: 1, storeId: store1.id, zoneId: zoneBogota.id, prodId: prod1.id, qty: 2, unit: 429000, ship: 12000, status: OrderStatus.NEW, pay: PaymentStatus.APPROVED, name: 'Daniela Pineda' },
      { daysAgo: 0, storeId: store1.id, zoneId: zoneBogota.id, prodId: prod1.id, qty: 1, unit: 429000, ship: 12000, status: OrderStatus.NEW, pay: PaymentStatus.PENDING, name: 'Camila Mendoza' },
      { daysAgo: 0, storeId: store2.id, zoneId: zoneCali.id, prodId: prod4.id, qty: 1, unit: 389000, ship: 14000, status: OrderStatus.NEW, pay: PaymentStatus.APPROVED, name: 'Camilo Torres' },
    ];

    let orderNum = 1001;
    for (const tpl of historicalTemplates) {
      const createdDate = new Date(now.getTime() - tpl.daysAgo * 86_400_000 - 3600_000);
      const subtotal = tpl.qty * tpl.unit;
      const total = subtotal + tpl.ship;
      const order = await tx.order.create({
        data: {
          id: crypto.randomUUID(),
          storeId: tpl.storeId,
          orderNumber: orderNum++,
          shippingZoneId: tpl.zoneId,
          guestInfo: {
            fullName: tpl.name,
            email: `${tpl.name.toLowerCase().replace(/\s+/g, '.')}@ejemplo.com`,
            phone: '+57 312 456 7890',
            address: 'Calle 93 #14-20',
            city: tpl.storeId === store1.id ? 'Bogotá, Bogotá D.C.' : 'Cali, Valle del Cauca',
          },
          subtotal: new Prisma.Decimal(subtotal.toFixed(2)),
          shippingCost: new Prisma.Decimal(tpl.ship.toFixed(2)),
          total: new Prisma.Decimal(total.toFixed(2)),
          paymentMethod: PaymentMethod.TRANSFER,
          paymentStatus: tpl.pay,
          orderStatus: tpl.status,
          createdAt: createdDate,
          updatedAt: createdDate,
          items: {
            create: [
              {
                productId: tpl.prodId,
                quantity: tpl.qty,
                unitPrice: new Prisma.Decimal(tpl.unit.toFixed(2)),
              },
            ],
          },
        },
      });

      await tx.orderAuditLog.create({
        data: {
          orderId: order.id,
          previousStatus: 'NONE',
          newStatus: `ORDER:${tpl.status}|PAYMENT:${tpl.pay}`,
          notes: 'Orden semilla histórica',
          ipAddress: '127.0.0.1',
          createdAt: createdDate,
        },
      });
    }
  });

  return { seeded: true, demoSeeded: true };
}

if (require.main === module) {
  const prisma = new PrismaClient();
  ensureSeeded(prisma)
    .then((res) => {
      console.log(res.seeded ? '[Seed] Base de datos sembrada correctamente.' : '[Seed] Datos ya existentes, omitido.');
    })
    .catch((err) => {
      console.error('[Seed] Error al sembrar base de datos:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
