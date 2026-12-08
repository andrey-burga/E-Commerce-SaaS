import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { ensureSeeded } from './utils/seed';

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`API listening on 0.0.0.0:${env.port} (${env.nodeEnv})`);
  if (env.databaseUrl) {
    ensureSeeded(prisma).catch((err) => {
      console.warn('[Startup Seed] Error:', err instanceof Error ? err.message : err);
    });
  }
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
