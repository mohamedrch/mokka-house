import fs from 'node:fs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../src/db/connect.js';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seed/seed.js';
import { seedProducts } from '../src/seed/data.js';

let mongo: MongoMemoryServer;
const app = createApp();
const agent = request.agent(app);
const svgText = (res: request.Response) => (res.text || Buffer.from(res.body).toString('utf8'));

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('mokka-test'));
  await seedDatabase({ reset: true });
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo.stop();
  fs.rmSync('.data/test-uploads', { recursive: true, force: true });
});

describe('public menu', () => {
  it('returns settings, active categories and products', async () => {
    const res = await request(app).get('/api/public/menu').expect(200);
    expect(res.body.settings.name).toBe('Mokka House');
    expect(res.body.settings.currency).toBe('MAD');
    expect(res.body.categories).toHaveLength(6);
    expect(res.body.products).toHaveLength(seedProducts.length);
    const espresso = res.body.products.find((p: { slug: string }) => p.slug === 'espresso');
    expect(espresso.price).toBe(18);
    expect(espresso.name).toEqual({ fr: 'Espresso', en: 'Espresso', ar: 'إسبريسو' });
  });

  it('does not expose admin data', async () => {
    const res = await request(app).get('/api/public/menu').expect(200);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });
});

describe('auth & protected routes', () => {
  it('rejects anonymous admin access', async () => {
    await request(app).get('/api/admin/stats').expect(401);
    await request(app).post('/api/admin/products').send({}).expect(401);
    await request(app).get('/api/admin/qr/code.svg').expect(401);
  });

  it('rejects a forged token', async () => {
    await request(app).get('/api/admin/stats').set('Cookie', 'mokka_admin=forged.token.value').expect(401);
  });

  it('rejects wrong credentials', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@mokkahouse.test', password: 'wrong' })
      .expect(401);
  });

  it('logs in with seeded credentials and sets an httpOnly cookie', async () => {
    const res = await agent
      .post('/api/auth/login')
      .send({ email: 'admin@mokkahouse.test', password: 'MokkaDemo-2026!' })
      .expect(200);
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user.email).toBe('admin@mokkahouse.test');
  });
});

describe('admin: products', () => {
  let categoryId = '';
  let productId = '';

  it('reports dashboard stats', async () => {
    const res = await agent.get('/api/admin/stats').expect(200);
    expect(res.body.totalProducts).toBe(seedProducts.length);
    expect(res.body.unavailable).toBe(1);
    expect(res.body.totalCategories).toBe(6);
    const cats = await agent.get('/api/admin/categories').expect(200);
    categoryId = cats.body.categories[0]._id;
  });

  it('validates product input', async () => {
    const res = await agent
      .post('/api/admin/products')
      .send({ category: categoryId, name: { fr: '' }, price: -3 })
      .expect(400);
    expect(res.body.error).toBe('Validation failed');
  });

  it('creates a product with sizes and options', async () => {
    const res = await agent
      .post('/api/admin/products')
      .send({
        category: categoryId,
        name: { fr: 'Cortado', en: 'Cortado', ar: 'كورتادو' },
        description: { fr: 'Espresso et un nuage de lait.' },
        price: 24,
        sizes: [{ label: { fr: 'Unique' }, price: 24 }],
        optionGroups: [
          { name: { fr: 'Lait' }, kind: 'single', choices: [{ label: { fr: 'Avoine' }, priceDelta: 5 }] },
        ],
        allergens: ['dairy'],
      })
      .expect(201);
    productId = res.body.product._id;
    expect(res.body.product.slug).toBe('cortado');
    expect(res.body.product.optionGroups[0].choices[0].priceDelta).toBe(5);

    const menu = await request(app).get('/api/public/menu');
    expect(menu.body.products.some((p: { slug: string }) => p.slug === 'cortado')).toBe(true);
  });

  it('edits a product (price change persists)', async () => {
    const current = (await agent.get(`/api/admin/products/${productId}`).expect(200)).body.product;
    const { _id, __v, createdAt, updatedAt, ...rest } = current;
    const res = await agent
      .put(`/api/admin/products/${productId}`)
      .send({
        ...rest,
        category: String(rest.category),
        price: 26,
        sizes: rest.sizes.map(({ _id: _s, ...s }: { _id: string }) => s),
        optionGroups: rest.optionGroups.map(({ _id: _g, choices, ...g }: { _id: string; choices: { _id: string }[] }) => ({
          ...g,
          choices: choices.map(({ _id: _c, ...c }) => c),
        })),
      })
      .expect(200);
    expect(res.body.product.price).toBe(26);
  });

  it('toggles availability and hides archived products from the public menu', async () => {
    await agent.patch(`/api/admin/products/${productId}`).send({ available: false }).expect(200);
    let menu = await request(app).get('/api/public/menu');
    expect(menu.body.products.find((p: { slug: string }) => p.slug === 'cortado').available).toBe(false);

    await agent.patch(`/api/admin/products/${productId}`).send({ archived: true }).expect(200);
    menu = await request(app).get('/api/public/menu');
    expect(menu.body.products.some((p: { slug: string }) => p.slug === 'cortado')).toBe(false);
  });

  it('uploads and optimizes an image', async () => {
    const png = await sharp({ create: { width: 900, height: 700, channels: 3, background: '#7a4b2a' } }).png().toBuffer();
    const res = await agent.post('/api/admin/uploads').attach('image', png, 'photo.png').field('kind', 'product').expect(201);
    expect(res.body.image.url).toMatch(/^\/uploads\/product-.+\.webp$/);
    const file = await request(app).get(res.body.image.thumbUrl).expect(200);
    expect(file.headers['content-type']).toBe('image/webp');
  });

  it('rejects non-image uploads', async () => {
    await agent
      .post('/api/admin/uploads')
      .attach('image', Buffer.from('not an image'), { filename: 'x.png', contentType: 'image/png' })
      .expect(400);
  });

  it('deletes a product permanently', async () => {
    await agent.delete(`/api/admin/products/${productId}`).expect(204);
    await agent.get(`/api/admin/products/${productId}`).expect(404);
  });
});

describe('admin: categories & settings', () => {
  it('creates, reorders, and refuses to delete a non-empty category', async () => {
    const created = await agent
      .post('/api/admin/categories')
      .send({ name: { fr: 'Viennoiseries', en: 'Pastries', ar: 'معجنات' } })
      .expect(201);
    const all = (await agent.get('/api/admin/categories')).body.categories;
    const ids = all.map((c: { _id: string }) => c._id).reverse();
    const reordered = await agent.put('/api/admin/categories/reorder').send({ ids }).expect(200);
    expect(reordered.body.categories[0]._id).toBe(created.body.category._id);

    await agent.delete(`/api/admin/categories/${all[0]._id}`).expect(409);
    await agent.delete(`/api/admin/categories/${created.body.category._id}`).expect(204);
  });

  it('updates business settings', async () => {
    const { settings } = (await agent.get('/api/admin/settings').expect(200)).body;
    const { _id, __v, key, createdAt, updatedAt, ...rest } = settings;
    rest.phone = '+212 5 37 11 22 33';
    await agent.put('/api/admin/settings').send(rest).expect(200);
    const menu = await request(app).get('/api/public/menu');
    expect(menu.body.settings.phone).toBe('+212 5 37 11 22 33');
  });
});

describe('admin: QR codes', () => {
  it('encodes the canonical PUBLIC_MENU_URL', async () => {
    const res = await agent.get('/api/admin/qr').expect(200);
    expect(res.body.url).toBe('https://menu.mokkahouse.example/');
    expect(res.body.productionReady).toBe(true);
  });

  it('serves PNG, SVG and poster downloads', async () => {
    const png = await agent.get('/api/admin/qr/code.png?size=512&download=1').expect(200);
    expect(png.headers['content-type']).toBe('image/png');
    expect(png.headers['content-disposition']).toContain('attachment');
    const meta = await sharp(png.body).metadata();
    expect(meta.width).toBe(512);

    const svg = await agent.get('/api/admin/qr/code.svg').expect(200);
    expect(svgText(svg)).toContain('<svg');
    const poster = await agent.get('/api/admin/qr/poster.svg').expect(200);
    expect(svgText(poster)).toContain('MOKKA HOUSE');
  });

  it('QR content is unchanged after menu edits', async () => {
    const before = svgText(await agent.get('/api/admin/qr/code.svg'));
    await agent.post('/api/admin/categories').send({ name: { fr: 'Test' } }).expect(201);
    const after = svgText(await agent.get('/api/admin/qr/code.svg'));
    expect(after).toBe(before);
  });

  it('logs out', async () => {
    await agent.post('/api/auth/logout').expect(204);
  });
});
