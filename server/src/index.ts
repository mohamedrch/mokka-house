import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './db/connect.js';
import { createApp } from './app.js';
import { seedDatabase } from './seed/seed.js';
import { Category } from './models/Category.js';

async function main() {
  await connectDatabase();

  // Development convenience: populate an empty database with the demo menu.
  if (!env.isProd && (await Category.countDocuments()) === 0) {
    console.log('[seed] empty database detected — loading demonstration menu');
    await seedDatabase({ reset: false });
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[api] Mokka House API listening on http://localhost:${env.port}`);
    console.log(`[qr]  QR codes encode: ${env.publicMenuUrl}`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDatabase().catch(() => undefined);
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
