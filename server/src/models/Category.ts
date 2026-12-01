import { Schema, model, type InferSchemaType } from 'mongoose';
import { localizedSchema } from './localized.js';

const categorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: localizedSchema, required: true },
    description: { type: localizedSchema, default: () => ({}) },
    order: { type: Number, default: 0, index: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type CategoryDoc = InferSchemaType<typeof categorySchema>;
export const Category = model('Category', categorySchema);
