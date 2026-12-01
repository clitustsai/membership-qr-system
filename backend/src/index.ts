import { createApp } from './app.js';
import { env } from './config/env.js';
import { getDB } from './db/index.js';
import { runMigrations } from './db/migrations.js';
import { seedDatabase } from './db/seed.js';
import { verifyMailerConnection } from './config/mailer.js';

async function bootstrap() {
  console.log('====================================================');
  console.log('🚀 Starting VietQR Multi-service Membership Backend');
  console.log('====================================================');

  // 1. Initialize DB & Migrations
  const db = getDB();
  await runMigrations(db);

  // 2. Seed Initial Demo Data
  await seedDatabase(db);

  // 3. Check Mailer Connection
  await verifyMailerConnection();

  // 4. Start HTTP Server
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[Server] Backend API listening on port ${env.PORT}`);
    console.log(`[Server] Environment: ${env.NODE_ENV}`);
    console.log(`[Server] Health check: http://localhost:${env.PORT}/health`);
    console.log(`[Server] SePay Webhook: http://localhost:${env.PORT}/api/webhooks/sepay`);
  });

  // Graceful shutdown
  const shutdown = () => {
    console.log('[Server] Gracefully shutting down...');
    server.close(() => {
      console.log('[Server] HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrap().catch((err) => {
  console.error('[Bootstrap] Fatal startup error:', err);
  process.exit(1);
});
