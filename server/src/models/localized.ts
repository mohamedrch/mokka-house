import { Schema } from 'mongoose';

export const LANGUAGES = ['fr', 'en', 'ar'] as const;
export type Language = (typeof LANGUAGES)[number];

export interface Localized {
  fr: string;
  en: string;
  ar: string;
}

/** Structured translation model: every translatable field stores one value per language. */
export const localizedSchema = new Schema<Localized>(
  {
    fr: { type: String, default: '', trim: true },
    en: { type: String, default: '', trim: true },
    ar: { type: String, default: '', trim: true },
  },
  { _id: false },
);

export const emptyLocalized = (): Localized => ({ fr: '', en: '', ar: '' });
