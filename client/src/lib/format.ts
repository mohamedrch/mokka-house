import type { Lang, Localized, OpeningHours, Product } from './types';

/** Picks the translation for `lang`, falling back to French, then any filled value. */
export function pick(value: Localized | undefined | null, lang: Lang): string {
  if (!value) return '';
  return value[lang]?.trim() || value.fr?.trim() || value.en?.trim() || value.ar?.trim() || '';
}

const LOCALE: Record<Lang, string> = { fr: 'fr-MA', en: 'en-GB', ar: 'ar-MA-u-nu-latn' };
export const localeFor = (lang: Lang) => LOCALE[lang];

export function formatPrice(amount: number, lang: Lang, currency = 'MAD'): string {
  const n = new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 2 }).format(amount);
  if (currency === 'MAD') return lang === 'ar' ? `${n} د.م.` : `${n} MAD`;
  return `${n} ${currency}`;
}

/** Lowest price a customer can pay for the product (base or cheapest size). */
export function startingPrice(p: Pick<Product, 'price' | 'sizes'>): number {
  return p.sizes.length ? Math.min(...p.sizes.map((s) => s.price)) : p.price;
}

export const hasPriceRange = (p: Pick<Product, 'sizes'>) => new Set(p.sizes.map((s) => s.price)).size > 1;

/** Accent- and case-insensitive normalisation for search (also strips Arabic diacritics). */
export function normalize(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[̀-ًͯ-ٰٟ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .toLowerCase()
    .trim();
}

export function weekdayName(day: number, lang: Lang, style: 'long' | 'short' = 'long'): string {
  // 2023-01-01 was a Sunday (day 0)
  const date = new Date(Date.UTC(2023, 0, 1 + day, 12));
  return new Intl.DateTimeFormat(LOCALE[lang], { weekday: style, timeZone: 'UTC' }).format(date);
}

const toMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

function nowIn(timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')) };
}

export type OpenStatus =
  | { open: true; closesAt: string }
  | { open: false; opensAt?: string; opensDay?: number; today?: boolean };

/** Computes open/closed state in the café's timezone, including closing times after midnight. */
export function openStatus(hours: OpeningHours[], timeZone = 'Africa/Casablanca'): OpenStatus | null {
  if (!hours?.length) return null;
  let now: { day: number; minutes: number };
  try {
    now = nowIn(timeZone);
  } catch {
    return null;
  }
  const byDay = new Map(hours.map((h) => [h.day, h]));

  const yesterday = byDay.get((now.day + 6) % 7);
  if (yesterday && !yesterday.closed) {
    const o = toMinutes(yesterday.open);
    const c = toMinutes(yesterday.close);
    if (c <= o && now.minutes < c) return { open: true, closesAt: yesterday.close };
  }

  const today = byDay.get(now.day);
  if (today && !today.closed) {
    const o = toMinutes(today.open);
    let c = toMinutes(today.close);
    if (c <= o) c += 24 * 60;
    if (now.minutes >= o && now.minutes < c) return { open: true, closesAt: today.close };
    if (now.minutes < o) return { open: false, opensAt: today.open, today: true };
  }

  for (let i = 1; i <= 7; i++) {
    const d = byDay.get((now.day + i) % 7);
    if (d && !d.closed) return { open: false, opensAt: d.open, opensDay: d.day, today: false };
  }
  return { open: false };
}

export function formatTime(t: string, lang: Lang): string {
  if (lang === 'en') {
    const [h, m] = t.split(':').map(Number);
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2023, 0, 1, h, m)),
    );
  }
  return lang === 'fr' ? t.replace(':', 'h') : t;
}
