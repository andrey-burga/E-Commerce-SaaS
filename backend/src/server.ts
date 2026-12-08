import { app, ensureStartupSeed } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`API listening on 0.0.0.0:${env.port} (${env.nodeEnv})`);
  void ensureStartupSeed();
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
