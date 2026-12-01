/**
 * Seed script.
 *   npm run seed              → reset demo menu + create/update admin
 *   npm run seed:keep         → only add missing demo records, keep existing data
 *   npm run seed:admin        → only create/update the admin account
 *
 * Remote database (e.g. MongoDB Atlas): put MONGODB_URI etc. in server/.env.remote (git-ignored), then
 *   npm run seed:remote         → load the demo menu into that database
 *   npm run seed:remote:admin   → create the admin; asks for email + password (hidden) if not in env
 */
import readline from 'node:readline';
import { connectDatabase, disconnectDatabase } from '../db/connect.js';
import { ensureAdmin, seedDatabase } from './seed.js';

const args = new Set(process.argv.slice(2));

function ask(question: string, hidden = false): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
  let muted = false;
  out._writeToOutput = (s: string) => {
    if (!muted) out.output.write(s);
    else if (s.includes('\n') || s.includes('\r')) out.output.write('\n');
    else out.output.write('*'.repeat(s.length));
  };
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
    muted = hidden;
  });
}

async function promptCredentials() {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) return {};
  if (!process.stdin.isTTY) return {};
  console.log('\nCreate the admin account (the password is not shown while typing).');
  const email = process.env.ADMIN_EMAIL || (await ask('Admin email: '));
  for (;;) {
    const password = await ask('Admin password (min 12 characters): ', true);
    if (password.length < 12) {
      console.log('  Too short — use at least 12 characters.');
      continue;
    }
    const confirm = await ask('Confirm password: ', true);
    if (confirm !== password) {
      console.log('  Passwords do not match, try again.');
      continue;
    }
    return { email, password };
  }
}

async function run() {
  if (args.has('--admin')) {
    const creds = await promptCredentials();
    await connectDatabase();
    const admin = await ensureAdmin(creds);
    console.log(admin ? `[seed] admin ready: ${admin.email}` : '[seed] nothing done');
  } else {
    await connectDatabase();
    await seedDatabase({ reset: !args.has('--keep') });
  }
  await disconnectDatabase();
}

run().catch(async (err) => {
  console.error('[seed] failed:', err instanceof Error ? err.message : err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
