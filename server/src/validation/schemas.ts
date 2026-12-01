import { z } from 'zod';
import { Types } from 'mongoose';
import { ALLERGENS } from '../models/Product.js';
import { LANGUAGES } from '../models/localized.js';

const text = (max: number) => z.string().trim().max(max).default('');

/** A translatable field. French is the default language. */
export const localized = (max = 200, { requireFr = false } = {}) =>
  z.object({
    fr: requireFr ? z.string().trim().min(1, 'French text is required').max(max) : text(max),
    en: text(max),
    ar: text(max),
  });

export const objectId = z.string().refine((v) => Types.ObjectId.isValid(v), 'Invalid id');

const price = z.coerce.number().min(0, 'Price must be positive').max(100_000);

const imagePath = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('/api/media/') || /^https:\/\//.test(v), 'Invalid image URL')
  .default('');

export const sizeInput = z.object({
  label: localized(40, { requireFr: true }),
  price,
});

export const choiceInput = z.object({
  label: localized(60, { requireFr: true }),
  priceDelta: price.default(0),
});

export const optionGroupInput = z.object({
  name: localized(60, { requireFr: true }),
  kind: z.enum(['single', 'multiple']).default('multiple'),
  required: z.boolean().default(false),
  choices: z.array(choiceInput).min(1, 'Add at least one choice').max(20),
});

export const productInput = z
  .object({
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]*$/, 'Use lowercase letters, numbers and dashes')
      .max(80)
      .optional(),
    category: objectId,
    name: localized(80, { requireFr: true }),
    description: localized(500).default({}),
    ingredients: localized(300).default({}),
    badge: localized(30).default({}),
    allergens: z.array(z.enum(ALLERGENS)).max(ALLERGENS.length).default([]),
    image: z.object({ url: imagePath, thumbUrl: imagePath }).default({}),
    price,
    sizes: z.array(sizeInput).max(6).default([]),
    optionGroups: z.array(optionGroupInput).max(8).default([]),
    available: z.boolean().default(true),
    featured: z.boolean().default(false),
    seasonal: z.boolean().default(false),
    archived: z.boolean().default(false),
    sortOrder: z.coerce.number().int().default(0),
  })
  .strict();

/** Quick updates from the product list (toggles, price). */
export const productPatchInput = z
  .object({
    available: z.boolean(),
    featured: z.boolean(),
    seasonal: z.boolean(),
    archived: z.boolean(),
    price,
    sortOrder: z.coerce.number().int(),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const categoryInput = z
  .object({
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]*$/, 'Use lowercase letters, numbers and dashes')
      .max(60)
      .optional(),
    name: localized(60, { requireFr: true }),
    description: localized(300).default({}),
    active: z.boolean().default(true),
    order: z.coerce.number().int().optional(),
  })
  .strict();

export const reorderInput = z.object({ ids: z.array(objectId).min(1).max(200) }).strict();

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM');
const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || /^https?:\/\//.test(v), 'Must start with http:// or https://')
  .default('');

export const settingsInput = z
  .object({
    name: z.string().trim().min(1).max(80),
    tagline: localized(120).default({}),
    description: localized(600).default({}),
    logoUrl: imagePath,
    address: localized(200).default({}),
    city: text(80),
    phone: text(40),
    email: z.union([z.literal(''), z.string().trim().email().max(120)]).default(''),
    whatsapp: text(40),
    mapUrl: optionalUrl,
    wifi: text(80),
    social: z
      .object({ instagram: optionalUrl, facebook: optionalUrl, tiktok: optionalUrl })
      .default({}),
    hours: z
      .array(z.object({ day: z.number().int().min(0).max(6), open: time, close: time, closed: z.boolean() }))
      .length(7)
      .refine((h) => new Set(h.map((d) => d.day)).size === 7, 'Each weekday must appear once'),
    languages: z
      .array(z.enum(LANGUAGES))
      .min(1)
      .refine((l) => l.includes('fr'), 'French must stay enabled (default language)'),
    defaultLanguage: z.enum(LANGUAGES).default('fr'),
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code'),
    timezone: z.string().trim().max(60).default('Africa/Casablanca'),
  })
  .strict()
  .refine((s) => s.languages.includes(s.defaultLanguage), {
    message: 'The default language must be one of the enabled languages',
    path: ['defaultLanguage'],
  });

export const loginInput = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(200),
});

export const listProductsQuery = z.object({
  search: z.string().trim().max(80).optional(),
  category: objectId.optional(),
  status: z.enum(['all', 'available', 'unavailable', 'featured', 'archived']).default('all'),
});
