import { Schema, model } from 'mongoose';

/**
 * Optimized images (WebP) stored in MongoDB.
 * Keeps the app stateless so it runs on serverless/ephemeral hosts (Netlify, Vercel, Render free)
 * without losing uploads. Files are small (≤ ~600 KB) and served with a 1-year immutable cache.
 */
const mediaSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const Media = model('Media', mediaSchema);
