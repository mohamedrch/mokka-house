import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { AdminUser } from '../models/AdminUser.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Settings } from '../models/Settings.js';
import { seedCategories, seedProducts, seedSettings } from './data.js';

const DEV_DEFAULT_EMAIL = 'admin@mokkahouse.test';
const DEV_DEFAULT_PASSWORD = 'MokkaDemo-2026!';

/** Creates or updates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD. */
export async function ensureAdmin(
  creds: { email?: string; password?: string } = {},
): Promise<{ email: string; created: boolean } | null> {
  const email = (creds.email || process.env.ADMIN_EMAIL || (env.isProd ? '' : DEV_DEFAULT_EMAIL)).trim().toLowerCase();
  const password = creds.password || process.env.ADMIN_PASSWORD || (env.isProd ? '' : DEV_DEFAULT_PASSWORD);
  if (!email || !password) {
    console.warn('[seed] ADMIN_EMAIL / ADMIN_PASSWORD not set — admin account not created.');
    return null;
  }
  if (env.isProd && (password === DEV_DEFAULT_PASSWORD || password.length < 12)) {
    throw new Error('Refusing to create a production admin with the demo or a short (<12 chars) password.');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await AdminUser.findOne({ email });
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.name = process.env.ADMIN_NAME || existing.name;
    await existing.save();
    return { email, created: false };
  }
  await AdminUser.create({ email, passwordHash, name: process.env.ADMIN_NAME || 'Café Manager', role: 'owner' });
  return { email, created: true };
}

/**
 * Loads the demonstration menu.
 * reset=true wipes categories, products and settings first (admin accounts are kept).
 */
export async function seedDatabase({ reset }: { reset: boolean }) {
  if (reset) {
    await Promise.all([Product.deleteMany({}), Category.deleteMany({}), Settings.deleteMany({})]);
  }

  await Settings.findOneAndUpdate({ key: 'main' }, { $setOnInsert: seedSettings }, { upsert: true });

  const categoryIds = new Map<string, unknown>();
  for (const [order, c] of seedCategories.entries()) {
    const doc = await Category.findOneAndUpdate(
      { slug: c.slug },
      { $setOnInsert: { ...c, order, active: true } },
      { upsert: true, new: true },
    );
    categoryIds.set(c.slug, doc._id);
  }

  let created = 0;
  for (const [i, p] of seedProducts.entries()) {
    const exists = await Product.exists({ slug: p.slug });
    if (exists) continue;
    await Product.create({
      ...p,
      category: categoryIds.get(p.category),
      sortOrder: i,
      available: p.available ?? true,
      featured: p.featured ?? false,
      seasonal: p.seasonal ?? false,
    });
    created++;
  }

  const admin = await ensureAdmin();
  console.log(
    `[seed] ${seedCategories.length} categories, ${created} new products` +
      (admin ? `, admin ${admin.created ? 'created' : 'updated'}: ${admin.email}` : ''),
  );
}
