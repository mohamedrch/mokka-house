import crypto from 'node:crypto';
import sharp from 'sharp';
import { Media } from '../models/Media.js';
import { HttpError } from '../utils/http.js';

export const MEDIA_PREFIX = '/api/media/';

export interface StoredImage {
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
}

const nameFromUrl = (url?: string | null) =>
  url && url.startsWith(MEDIA_PREFIX) ? url.slice(MEDIA_PREFIX.length).replace(/[^a-zA-Z0-9._-]/g, '') : null;

/**
 * Validates and optimizes an uploaded image, then stores it in MongoDB:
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

  const id = `${kind}-${crypto.randomUUID()}`;
  const max = kind === 'logo' ? 600 : 1400;
  const main = await sharp(buffer)
    .rotate()
    .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 100 })
    .toBuffer({ resolveWithObject: true });

  const thumb = await sharp(buffer)
    .rotate()
    .resize(
      kind === 'logo'
        ? { width: 240, height: 240, fit: 'inside', withoutEnlargement: true }
        : { width: 480, height: 480, fit: 'cover', position: sharp.strategy.attention },
    )
    .webp({ quality: 76 })
    .toBuffer();

  await Media.insertMany([
    { name: `${id}.webp`, contentType: 'image/webp', size: main.data.length, data: main.data },
    { name: `${id}-thumb.webp`, contentType: 'image/webp', size: thumb.length, data: thumb },
  ]);

  return {
    url: `${MEDIA_PREFIX}${id}.webp`,
    thumbUrl: `${MEDIA_PREFIX}${id}-thumb.webp`,
    width: main.info.width,
    height: main.info.height,
  };
}

/** Best-effort removal of a previously uploaded image. */
export async function removeStoredImage(url?: string | null): Promise<void> {
  const name = nameFromUrl(url);
  if (name) await Media.deleteOne({ name }).catch(() => undefined);
}

export async function readStoredImage(url: string): Promise<Buffer | null> {
  const name = nameFromUrl(url);
  if (!name) return null;
  const doc = await Media.findOne({ name }).select('data').lean();
  return doc ? Buffer.from(doc.data.buffer ?? doc.data) : null;
}

export async function findMedia(name: string) {
  return Media.findOne({ name: name.replace(/[^a-zA-Z0-9._-]/g, '') }).lean();
}
