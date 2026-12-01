import { useI18n } from '../../i18n/I18nProvider';
import { dictionaries } from '../../i18n/dictionary';
import type { Lang } from '../../lib/types';

const SHORT: Record<Lang, string> = { fr: 'FR', en: 'EN', ar: 'ع' };

export function LanguageSwitcher({ languages, tone = 'light' }: { languages: Lang[]; tone?: 'light' | 'dark' }) {
  const { lang, setLang, t } = useI18n();
  if (languages.length < 2) return null;
  return (
    <div
      role="group"
      aria-label={t('lang.label')}
      className={`inline-flex items-center rounded-full border p-0.5 ${tone === 'dark' ? 'border-paper/25' : 'border-line bg-paper/70'}`}
    >
      {languages.map((l) => {
        const active = l === lang;
        return (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={active}
            aria-label={dictionaries[l]['lang.name']}
            onClick={() => setLang(l)}
            className={`min-w-[38px] rounded-full px-2.5 py-1.5 text-xs font-semibold transition ${
              l === 'ar' ? 'font-arabic text-sm leading-none' : 'tracking-wider'
            } ${
              active
                ? tone === 'dark'
                  ? 'bg-paper text-espresso'
                  : 'bg-espresso text-paper'
                : tone === 'dark'
                  ? 'text-paper/80 hover:text-paper'
                  : 'text-espresso-700 hover:bg-sand'
            }`}
          >
            {SHORT[l]}
          </button>
        );
      })}
    </div>
  );
}
