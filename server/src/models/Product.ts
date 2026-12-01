import { Schema, model, type InferSchemaType } from 'mongoose';
import { localizedSchema } from './localized.js';

export const ALLERGENS = ['gluten', 'dairy', 'eggs', 'nuts', 'peanuts', 'soy', 'sesame', 'caffeine'] as const;

const sizeSchema = new Schema({
  label: { type: localizedSchema, required: true },
  price: { type: Number, required: true, min: 0 },
});

const choiceSchema = new Schema({
  label: { type: localizedSchema, required: true },
  priceDelta: { type: Number, default: 0, min: 0 },
});

const optionGroupSchema = new Schema({
  name: { type: localizedSchema, required: true },
  /** single = pick one (e.g. milk), multiple = add any (e.g. extras) */
  kind: { type: String, enum: ['single', 'multiple'], default: 'multiple' },
  required: { type: Boolean, default: false },
  choices: { type: [choiceSchema], default: [] },
});

const productSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    name: { type: localizedSchema, required: true },
    description: { type: localizedSchema, default: () => ({}) },
    ingredients: { type: localizedSchema, default: () => ({}) },
    allergens: { type: [String], enum: ALLERGENS, default: [] },
    image: {
      url: { type: String, default: '' },
      thumbUrl: { type: String, default: '' },
    },
    /** Base price in the café currency. When sizes exist, the first size price is used as "from" price. */
    price: { type: Number, required: true, min: 0 },
    sizes: { type: [sizeSchema], default: [] },
    optionGroups: { type: [optionGroupSchema], default: [] },
    badge: { type: localizedSchema, default: () => ({}) },
    available: { type: Boolean, default: true, index: true },
    featured: { type: Boolean, default: false },
    seasonal: { type: Boolean, default: false },
    archived: { type: Boolean, default: false, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type ProductDoc = InferSchemaType<typeof productSchema>;
export const Product = model('Product', productSchema);
