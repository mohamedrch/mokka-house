import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dictionaries, type MessageKey } from './dictionary';
import { LANGS, type Lang, type Localized } from '../lib/types';
import { formatPrice, pick } from '../lib/format';

const STORAGE_KEY = 'mokka.lang';

interface I18nValue {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  /** true when the visitor explicitly picked a language (persisted). */
  hasPreference: boolean;
  setLang: (lang: Lang, persist?: boolean) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  tl: (value: Localized | undefined | null) => string;
  price: (amount: number, currency?: string) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function readStored(): Lang | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (fromUrl && LANGS.includes(fromUrl as Lang)) return fromUrl as Lang;
    const v = localStorage.getItem(STORAGE_KEY);
    return v && LANGS.includes(v as Lang) ? (v as Lang) : null;
  } catch {
    return null;
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [stored] = useState(readStored);
  const [lang, setLangState] = useState<Lang>(stored ?? 'fr'); // French is the default language
  const [hasPreference, setHasPreference] = useState(Boolean(stored));
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = dir;
  }, [lang, dir]);

  const setLang = useCallback((next: Lang, persist = true) => {
    setLangState(next);
    if (persist) {
      setHasPreference(true);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* storage unavailable (private mode) — preference lasts for this visit */
      }
    }
  }, []);

  const value = useMemo<I18nValue>(() => {
    const dict = dictionaries[lang];
    return {
      lang,
      dir,
      hasPreference,
      setLang,
      t: (key, vars) => {
        let s: string = dict[key] ?? dictionaries.fr[key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
        return s;
      },
      tl: (v) => pick(v, lang),
      price: (amount, currency) => formatPrice(amount, lang, currency),
    };
  }, [lang, dir, hasPreference, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
