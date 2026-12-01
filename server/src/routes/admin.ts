import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { getSettings } from '../models/Settings.js';
import { settingsInput } from '../validation/schemas.js';
import { HttpError } from '../utils/http.js';
import { removeStoredImage, storeImage } from '../services/images.js';
import { menuUrl, posterSvg, qrPng, qrSvg } from '../services/qr.js';
import { productsRouter } from './products.js';
import { categoriesRouter } from './categories.js';

export const adminRouter = Router();
adminRouter.use(requireAuth);
adminRouter.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

adminRouter.use('/products', productsRouter);
adminRouter.use('/categories', categoriesRouter);

/* ── Dashboard ─────────────────────────────────────────────── */
adminRouter.get('/stats', async (_req, res) => {
  const live = { archived: false };
  const [totalProducts, available, unavailable, featured, archived, totalCategories, activeCategories, recent] =
    await Promise.all([
      Product.countDocuments(live),
      Product.countDocuments({ ...live, available: true }),
      Product.countDocuments({ ...live, available: false }),
      Product.countDocuments({ ...live, featured: true }),
      Product.countDocuments({ archived: true }),
      Category.countDocuments(),
      Category.countDocuments({ active: true }),
      Product.find()
        .sort({ updatedAt: -1 })
        .limit(6)
        .select('name price available archived updatedAt image category')
        .populate('category', 'name')
        .lean(),
    ]);
  res.json({ totalProducts, available, unavailable, featured, archived, totalCategories, activeCategories, recent });
});

/* ── Settings ──────────────────────────────────────────────── */
adminRouter.get('/settings', async (_req, res) => {
  res.json({ settings: await getSettings() });
});

adminRouter.put('/settings', async (req, res) => {
  const data = settingsInput.parse(req.body);
  const settings = await getSettings();
  const previousLogo = settings.logoUrl;
  settings.set(data);
  await settings.save();
  if (previousLogo && previousLogo !== data.logoUrl) {
    await removeStoredImage(previousLogo);
    await removeStoredImage(previousLogo.replace(/\.webp$/, '-thumb.webp'));
  }
  res.json({ settings });
});

/* ── Image uploads ─────────────────────────────────────────── */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 }, // serverless hosts cap request bodies (~4.5–6 MB)
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|avif)$/.test(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, 'Only JPEG, PNG, WebP or AVIF images are accepted'));
  },
});

adminRouter.post('/uploads', upload.single('image'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'No image received (field name must be "image")');
  const kind = z.enum(['product', 'logo']).catch('product').parse(req.body?.kind);
  const image = await storeImage(req.file.buffer, kind);
  res.status(201).json({ image });
});

/* ── QR codes ──────────────────────────────────────────────── */
adminRouter.get('/qr', (_req, res) => {
  res.json(menuUrl());
});

adminRouter.get('/qr/code.svg', (req, res) => {
  res.type('image/svg+xml');
  if (req.query.download) res.attachment('mokka-house-menu-qr.svg');
  res.send(qrSvg());
});

adminRouter.get('/qr/code.png', async (req, res) => {
  const size = z.coerce.number().int().min(256).max(4096).catch(1024).parse(req.query.size);
  const png = await qrPng(size);
  res.type('image/png');
  if (req.query.download) res.attachment(`mokka-house-menu-qr-${size}.png`);
  res.send(png);
});

adminRouter.get('/qr/poster.svg', async (req, res) => {
  const settings = await getSettings();
  res.type('image/svg+xml');
  if (req.query.download) res.attachment('mokka-house-menu-poster.svg');
  res.send(await posterSvg(settings));
});
