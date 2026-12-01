import { Router } from 'express';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { listProductsQuery, objectId, productInput, productPatchInput } from '../validation/schemas.js';
import { HttpError } from '../utils/http.js';
import { uniqueSlug } from '../utils/slug.js';
import { removeStoredImage } from '../services/images.js';

export const productsRouter = Router();

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function assertCategory(id: string) {
  if (!(await Category.exists({ _id: id }))) throw new HttpError(400, 'Category does not exist');
}

productsRouter.get('/', async (req, res) => {
  const q = listProductsQuery.parse(req.query);
  const filter: Record<string, unknown> = {};
  if (q.category) filter.category = q.category;
  if (q.status === 'archived') filter.archived = true;
  else {
    filter.archived = false;
    if (q.status === 'available') filter.available = true;
    if (q.status === 'unavailable') filter.available = false;
    if (q.status === 'featured') filter.featured = true;
  }
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ 'name.fr': rx }, { 'name.en': rx }, { 'name.ar': rx }, { slug: rx }];
  }
  const products = await Product.find(filter)
    .sort({ sortOrder: 1, createdAt: 1 })
    .populate('category', 'name slug order')
    .lean();
  res.json({ products });
});

productsRouter.get('/:id', async (req, res) => {
  const id = objectId.parse(req.params.id);
  const product = await Product.findById(id).lean();
  if (!product) throw new HttpError(404, 'Product not found');
  res.json({ product });
});

productsRouter.post('/', async (req, res) => {
  const data = productInput.parse(req.body);
  await assertCategory(data.category);
  const slug = await uniqueSlug(Product, data.slug || data.name.en || data.name.fr);
  const product = await Product.create({ ...data, slug });
  res.status(201).json({ product });
});

productsRouter.put('/:id', async (req, res) => {
  const id = objectId.parse(req.params.id);
  const data = productInput.parse(req.body);
  await assertCategory(data.category);
  const product = await Product.findById(id);
  if (!product) throw new HttpError(404, 'Product not found');

  const previousImages = [product.image?.url, product.image?.thumbUrl];
  const slug = data.slug ? await uniqueSlug(Product, data.slug, id) : product.slug;
  product.set({ ...data, slug });
  await product.save();

  if (previousImages[0] && previousImages[0] !== data.image.url) {
    await Promise.all(previousImages.map(removeStoredImage));
  }
  res.json({ product });
});

productsRouter.patch('/:id', async (req, res) => {
  const id = objectId.parse(req.params.id);
  const data = productPatchInput.parse(req.body);
  const product = await Product.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true })
    .populate('category', 'name slug order')
    .lean();
  if (!product) throw new HttpError(404, 'Product not found');
  res.json({ product });
});

/** Permanent deletion. Use PATCH { archived: true } to hide a product while keeping it. */
productsRouter.delete('/:id', async (req, res) => {
  const id = objectId.parse(req.params.id);
  const product = await Product.findByIdAndDelete(id).lean();
  if (!product) throw new HttpError(404, 'Product not found');
  await Promise.all([removeStoredImage(product.image?.url), removeStoredImage(product.image?.thumbUrl)]);
  res.status(204).end();
});
