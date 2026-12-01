import { Schema, model, type InferSchemaType } from 'mongoose';
import { LANGUAGES, localizedSchema } from './localized.js';

const hoursSchema = new Schema(
  {
    /** 0 = Sunday … 6 = Saturday */
    day: { type: Number, min: 0, max: 6, required: true },
    open: { type: String, default: '08:00' },
    close: { type: String, default: '23:00' },
    closed: { type: Boolean, default: false },
  },
  { _id: false },
);

const settingsSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    name: { type: String, required: true, trim: true },
    tagline: { type: localizedSchema, default: () => ({}) },
    description: { type: localizedSchema, default: () => ({}) },
    logoUrl: { type: String, default: '' },
    address: { type: localizedSchema, default: () => ({}) },
    city: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    whatsapp: { type: String, default: '' },
    mapUrl: { type: String, default: '' },
    wifi: { type: String, default: '' },
    social: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      tiktok: { type: String, default: '' },
    },
    hours: { type: [hoursSchema], default: [] },
    languages: { type: [String], enum: LANGUAGES, default: ['fr', 'en', 'ar'] },
    defaultLanguage: { type: String, enum: LANGUAGES, default: 'fr' },
    currency: { type: String, default: 'MAD', uppercase: true, trim: true },
    timezone: { type: String, default: 'Africa/Casablanca' },
  },
  { timestamps: true },
);

export type SettingsDoc = InferSchemaType<typeof settingsSchema>;
export const Settings = model('Settings', settingsSchema);

export async function getSettings() {
  const existing = await Settings.findOne({ key: 'main' });
  if (existing) return existing;
  return Settings.create({ key: 'main', name: 'Mokka House' });
}
