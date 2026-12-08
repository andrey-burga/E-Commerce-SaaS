import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { ensureSeeded } from '../src/utils/seed';

const prisma = new PrismaClient();

ensureSeeded(prisma)
  .then((res) => {
    console.log(res.seeded ? '[Prisma Seed] Completado con éxito.' : '[Prisma Seed] Base de datos ya inicializada.');
  })
  .catch((err) => {
    console.error('[Prisma Seed] Error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
