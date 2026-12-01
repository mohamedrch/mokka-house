import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { env } from '../config/env.js';
import { HttpError } from '../utils/http.js';

export const uploadDir = () => path.resolve(env.UPLOAD_DIR);

export interface StoredImage {
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
}

/**
 * Validates and optimizes an uploaded image:
 * - re-encodes to WebP (strips metadata / EXIF location, rejects non-images)
 * - creates a large version (max 1400px) and a square thumbnail (480px)
 * - logos are kept with transparency and not cropped
 */
export async function storeImage(buffer: Buffer, kind: 'product' | 'logo'): Promise<StoredImage> {
  let meta: sharp.Metadata;
  try {
    meta = await sharp(buffer).metadata();
  } catch {
    throw new HttpError(400, 'The file is not a valid image');
  }
  if (!meta.width || !meta.height) throw new HttpError(400, 'The file is not a valid image');
  if (meta.width < 200 || meta.height < 200) throw new HttpError(400, 'Image is too small (min 200×200 px)');

  await fs.mkdir(uploadDir(), { recursive: true });
  const id = `${kind}-${crypto.randomUUID()}`;
  const mainName = `${id}.webp`;
  const thumbName = `${id}-thumb.webp`;

  const max = kind === 'logo' ? 600 : 1400;
  const main = await sharp(buffer)
    .rotate()
    .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 100 })
    .toFile(path.join(uploadDir(), mainName));

  await sharp(buffer)
    .rotate()
    .resize(
      kind === 'logo'
        ? { width: 240, height: 240, fit: 'inside', withoutEnlargement: true }
        : { width: 480, height: 480, fit: 'cover', position: sharp.strategy.attention },
    )
    .webp({ quality: 76 })
    .toFile(path.join(uploadDir(), thumbName));

  return { url: `/uploads/${mainName}`, thumbUrl: `/uploads/${thumbName}`, width: main.width, height: main.height };
}

/** Best-effort removal of a previously uploaded file (only within the upload directory). */
export async function removeStoredImage(url?: string | null): Promise<void> {
  if (!url || !url.startsWith('/uploads/')) return;
  const file = path.join(uploadDir(), path.basename(url));
  await fs.unlink(file).catch(() => undefined);
}

export async function readStoredImage(url: string): Promise<Buffer | null> {
  if (!url.startsWith('/uploads/')) return null;
  return fs.readFile(path.join(uploadDir(), path.basename(url))).catch(() => null);
}
