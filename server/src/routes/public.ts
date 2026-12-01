import { Router } from 'express';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { getSettings } from '../models/Settings.js';
import { findMedia } from '../services/images.js';

export const publicRouter = Router();

/**
 * Everything the customer menu needs in a single request.
 * Only active categories and non-archived products are exposed.
 * Unavailable products are returned (flagged) so customers can see they are temporarily off.
 */
publicRouter.get('/menu', async (_req, res) => {
  const [settings, categories] = await Promise.all([
    getSettings(),
    Category.find({ active: true }).sort({ order: 1, createdAt: 1 }).select('-__v -createdAt').lean(),
  ]);
  const products = await Product.find({ archived: false, category: { $in: categories.map((c) => c._id) } })
    .sort({ sortOrder: 1, createdAt: 1 })
    .select('-__v -archived -createdAt')
    .lean();

  const s = settings.toObject();
  res.set('Cache-Control', 'public, max-age=0, must-revalidate');
  res.json({
    settings: {
      name: s.name,
      tagline: s.tagline,
      description: s.description,
      logoUrl: s.logoUrl,
      address: s.address,
      city: s.city,
      phone: s.phone,
      email: s.email,
      whatsapp: s.whatsapp,
      mapUrl: s.mapUrl,
      wifi: s.wifi,
      social: s.social,
      hours: s.hours,
      languages: s.languages,
      defaultLanguage: s.defaultLanguage,
      currency: s.currency,
      timezone: s.timezone,
    },
    categories,
    products,
  });
});

/** Uploaded images (stored in MongoDB). Names are content-unique, so they are cached forever. */
export const mediaRouter = Router();

mediaRouter.get('/:name', async (req, res) => {
  const media = await findMedia(req.params.name);
  if (!media) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type(media.contentType);
  res.send(Buffer.from((media.data as unknown as { buffer: ArrayBuffer }).buffer ?? media.data));
});
