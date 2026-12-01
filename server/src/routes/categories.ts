import { Router } from 'express';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { categoryInput, objectId, reorderInput } from '../validation/schemas.js';
import { HttpError } from '../utils/http.js';
import { uniqueSlug } from '../utils/slug.js';

export const categoriesRouter = Router();

categoriesRouter.get('/', async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ order: 1, createdAt: 1 }).lean(),
    Product.aggregate<{ _id: unknown; total: number; archived: number }>([
      {
        $group: {
          _id: '$category',
          total: { $sum: { $cond: ['$archived', 0, 1] } },
          archived: { $sum: { $cond: ['$archived', 1, 0] } },
        },
      },
    ]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c]));
  res.json({
    categories: categories.map((c) => ({
      ...c,
      productCount: byId.get(String(c._id))?.total ?? 0,
      archivedCount: byId.get(String(c._id))?.archived ?? 0,
    })),
  });
});

categoriesRouter.post('/', async (req, res) => {
  const data = categoryInput.parse(req.body);
  const slug = await uniqueSlug(Category, data.slug || data.name.en || data.name.fr);
  const last = await Category.findOne().sort({ order: -1 }).select('order').lean();
  const category = await Category.create({ ...data, slug, order: data.order ?? (last?.order ?? -1) + 1 });
  res.status(201).json({ category });
});

// Declared before "/:id" so "reorder" is not parsed as an id.
categoriesRouter.put('/reorder', async (req, res) => {
  const { ids } = reorderInput.parse(req.body);
  const existing = await Category.countDocuments({ _id: { $in: ids } });
  if (existing !== ids.length) throw new HttpError(400, 'Unknown category in reorder list');
  await Category.bulkWrite(ids.map((id, order) => ({ updateOne: { filter: { _id: id }, update: { $set: { order } } } })));
  const categories = await Category.find().sort({ order: 1 }).lean();
  res.json({ categories });
});

categoriesRouter.put('/:id', async (req, res) => {
  const id = objectId.parse(req.params.id);
  const data = categoryInput.parse(req.body);
  const category = await Category.findById(id);
  if (!category) throw new HttpError(404, 'Category not found');
  const slug = data.slug ? await uniqueSlug(Category, data.slug, id) : category.slug;
  category.set({ ...data, slug, order: data.order ?? category.order });
  await category.save();
  res.json({ category });
});

categoriesRouter.delete('/:id', async (req, res) => {
  const id = objectId.parse(req.params.id);
  const inUse = await Product.countDocuments({ category: id });
  if (inUse > 0) {
    throw new HttpError(
      409,
      `This category still contains ${inUse} product(s). Move or delete them first, or deactivate the category instead.`,
    );
  }
  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) throw new HttpError(404, 'Category not found');
  res.status(204).end();
});
