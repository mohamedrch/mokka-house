/**
 * Seed script.
 *   npm run seed              → reset demo menu + create/update admin
 *   npm run seed -- --keep    → only add missing demo records, keep existing data
 *   npm run seed -- --admin   → only create/update the admin account
 */
import { connectDatabase, disconnectDatabase } from '../db/connect.js';
import { ensureAdmin, seedDatabase } from './seed.js';

const args = new Set(process.argv.slice(2));

async function run() {
  await connectDatabase();
  if (args.has('--admin')) {
    const admin = await ensureAdmin();
    console.log(admin ? `[seed] admin ready: ${admin.email}` : '[seed] nothing done');
  } else {
    await seedDatabase({ reset: !args.has('--keep') });
  }
  await disconnectDatabase();
}

run().catch(async (err) => {
  console.error('[seed] failed:', err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
