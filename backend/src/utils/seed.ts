import 'dotenv/config';
import crypto from 'crypto';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

export async function purgeDemoData(prisma: PrismaClient): Promise<{ purgedStores: number; purgedUsers: number }> {
  const adminEmail = process.env.INITIAL_SUPERADMIN_EMAIL?.trim().toLowerCase() || '';

  const demoUsers = await prisma.user.findMany({
    where: {
      AND: [
        { role: { not: Role.SUPERADMIN } },
        adminEmail ? { email: { not: adminEmail } } : {},
      ],
    },
    select: { id: true, email: true },
  });

  const demoUserIds = demoUsers
    .filter((u) => u.email.endsWith('@saas.com') || u.email.endsWith('@urbanstyle.co') || u.email.includes('admin@') || u.email.includes('urban'))
    .map((u) => u.id);

  let purgedUsers = 0;
  if (demoUserIds.length > 0) {
    const res = await prisma.user.deleteMany({
      where: { id: { in: demoUserIds } },
    });
    purgedUsers = res.count;
  }

  const urbanStore = await prisma.store.findUnique({
    where: { slug: 'urban-style' },
    select: { id: true },
  });

  let purgedStores = 0;
  if (urbanStore) {
    await prisma.store.delete({
      where: { id: urbanStore.id },
    });
    purgedStores = 1;
  }

  return { purgedStores, purgedUsers };
}

export async function ensureSeeded(prisma: PrismaClient): Promise<{ seeded: boolean }> {
  const envEmail = process.env.INITIAL_SUPERADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.INITIAL_SUPERADMIN_PASSWORD;
  const hasExplicitSuperadminEnv = Boolean(envEmail && envPassword && envPassword.length > 0);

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
  } else {
    const existingSuperadmin = await prisma.user.findFirst({
      where: { role: Role.SUPERADMIN },
      select: { id: true },
    });
    if (!existingSuperadmin) {
      const defaultEmail = 'superadmin@saas.com';
      const defaultPasswordHash = await bcrypt.hash('SuperAdmin123!', 10);
      await prisma.user.upsert({
        where: { email: defaultEmail },
        update: {
          passwordHash: defaultPasswordHash,
          role: Role.SUPERADMIN,
          storeId: null,
        },
        create: {
          id: crypto.randomUUID(),
          storeId: null,
          email: defaultEmail,
          passwordHash: defaultPasswordHash,
          fullName: 'Superadministrador SaaS',
          phone: null,
          role: Role.SUPERADMIN,
        },
      });
    }
  }

  if (process.env.NODE_ENV === 'production' || process.env.DISABLE_DEMO_SEED === 'true') {
    await purgeDemoData(prisma);
  }

  const storeCount = await prisma.store.count();
  if (storeCount === 0) {
    await prisma.store.create({
      data: {
        name: 'Mi Tienda Principal',
        slug: 'default',
        isActive: true,
        heroTitle: 'Bienvenido a nuestra tienda online',
        heroSubtitle: 'Productos seleccionados con envío nacional y pago seguro.',
        primaryColor: '#0F172A',
        secondaryColor: '#334155',
        accentColor: '#2563EB',
        backgroundColor: '#FFFFFF',
        fontFamily: 'Plus Jakarta Sans',
        currency: 'COP',
        activePaymentMethods: ['TRANSFER'],
      },
    });
  }

  return { seeded: true };
}

if (require.main === module) {
  const prisma = new PrismaClient();
  ensureSeeded(prisma)
    .then((res) => {
      console.log('[Seed] Producción inicializada correctamente.', res);
    })
    .catch((err) => {
      console.error('[Seed] Error al inicializar:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
