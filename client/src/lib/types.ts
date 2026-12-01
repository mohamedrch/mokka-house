export type Lang = 'fr' | 'en' | 'ar';
export const LANGS: Lang[] = ['fr', 'en', 'ar'];

export interface Localized {
  fr: string;
  en: string;
  ar: string;
}

export const ALLERGENS = ['gluten', 'dairy', 'eggs', 'nuts', 'peanuts', 'soy', 'sesame', 'caffeine'] as const;
export type Allergen = (typeof ALLERGENS)[number];

export interface Category {
  _id: string;
  slug: string;
  name: Localized;
  description: Localized;
  order: number;
  active: boolean;
  productCount?: number;
  archivedCount?: number;
}

export interface SizeOption {
  _id?: string;
  label: Localized;
  price: number;
}

export interface Choice {
  _id?: string;
  label: Localized;
  priceDelta: number;
}

export interface OptionGroup {
  _id?: string;
  name: Localized;
  kind: 'single' | 'multiple';
  required: boolean;
  choices: Choice[];
}

export interface Product {
  _id: string;
  slug: string;
  category: string | Pick<Category, '_id' | 'name' | 'slug'>;
  name: Localized;
  description: Localized;
  ingredients: Localized;
  allergens: Allergen[];
  image: { url: string; thumbUrl: string };
  price: number;
  sizes: SizeOption[];
  optionGroups: OptionGroup[];
  badge: Localized;
  available: boolean;
  featured: boolean;
  seasonal: boolean;
  archived?: boolean;
  sortOrder: number;
  updatedAt?: string;
}

export interface OpeningHours {
  day: number;
  open: string;
  close: string;
  closed: boolean;
}

export interface Settings {
  name: string;
  tagline: Localized;
  description: Localized;
  logoUrl: string;
  address: Localized;
  city: string;
  phone: string;
  email: string;
  whatsapp: string;
  mapUrl: string;
  wifi: string;
  social: { instagram: string; facebook: string; tiktok: string };
  hours: OpeningHours[];
  languages: Lang[];
  defaultLanguage: Lang;
  currency: string;
  timezone: string;
}

export interface MenuData {
  settings: Settings;
  categories: Category[];
  products: Product[];
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface DashboardStats {
  totalProducts: number;
  available: number;
  unavailable: number;
  featured: number;
  archived: number;
  totalCategories: number;
  activeCategories: number;
  recent: (Pick<Product, '_id' | 'name' | 'price' | 'available' | 'archived' | 'updatedAt' | 'image'> & {
    category: Pick<Category, '_id' | 'name'> | null;
  })[];
}

export interface QrInfo {
  url: string;
  configured: boolean;
  isLocal: boolean;
  productionReady: boolean;
}
