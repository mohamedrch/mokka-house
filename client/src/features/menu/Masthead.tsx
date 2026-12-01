import { Icon } from '../../components/Icon';
import { Logo } from '../../components/Logo';
import { useI18n } from '../../i18n/I18nProvider';
import { formatTime, openStatus, weekdayName } from '../../lib/format';
import type { Settings } from '../../lib/types';
import { LanguageSwitcher } from './LanguageSwitcher';

export function OpenStatusChip({ settings, className = '' }: { settings: Settings; className?: string }) {
  const { t, lang } = useI18n();
  const status = openStatus(settings.hours, settings.timezone);
  if (!status) return null;
  const detail = status.open
    ? t('status.closesAt', { time: formatTime(status.closesAt, lang) })
    : status.opensAt
      ? status.today
        ? t('status.opensToday', { time: formatTime(status.opensAt, lang) })
        : t('status.opensOn', { day: weekdayName(status.opensDay ?? 0, lang), time: formatTime(status.opensAt, lang) })
      : '';
  return (
    <span className={`inline-flex items-center gap-2 text-sm ${className}`}>
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {status.open && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-40" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${status.open ? 'bg-mint' : 'bg-clay'}`} />
      </span>
      <span className="font-semibold">{status.open ? t('status.open') : t('status.closed')}</span>
      {detail && <span className="text-muted">· {detail}</span>}
    </span>
  );
}

/** Eight-pointed star (khatam) — a quiet Moroccan ornament used as a divider. */
export function Ornament({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 text-crema ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-line" />
      <svg width="14" height="14" viewBox="0 0 20 20">
        <rect x="4" y="4" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <rect x="4" y="4" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.3" transform="rotate(45 10 10)" />
      </svg>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

function Arch() {
  return (
    <svg viewBox="0 0 200 260" className="h-full w-full" aria-hidden="true">
      <path d="M10 258V100a90 90 0 0 1 180 0v158" fill="#EADFCF" />
      <path d="M22 258V102a78 78 0 0 1 156 0v156" fill="none" stroke="#B9875A" strokeWidth="1.2" />
      <g transform="translate(100 168)" fill="none" stroke="#2B1D16" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="0" cy="44" rx="52" ry="10" />
        <path d="M-38-6h70v20a35 35 0 0 1-35 35v0a35 35 0 0 1-35-35Z" fill="#FBF7F1" />
        <ellipse cx="-3" cy="-6" rx="35" ry="5.5" fill="#B9875A" />
        <path d="M32 2h7a12 12 0 0 1 0 24h-11" />
        <path d="M-14-24c-6-7 6-12 0-21M4-24c-6-7 6-12 0-21" strokeOpacity=".5" />
      </g>
    </svg>
  );
}

export function Masthead({ settings, onOpenInfo }: { settings: Settings; onOpenInfo: () => void }) {
  const { tl, t } = useI18n();
  const tagline = tl(settings.tagline);
  return (
    <header className="mx-auto max-w-5xl px-5 pb-6 pt-5 sm:px-8 sm:pt-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-espresso">
          <Logo src={settings.logoUrl} size={38} alt={settings.name} />
          <span className="kicker hidden min-[360px]:inline">{settings.city}</span>
        </div>
        <LanguageSwitcher languages={settings.languages} />
      </div>

      <div className="mt-9 grid items-end gap-8 sm:mt-14 sm:grid-cols-[1fr_200px] lg:grid-cols-[1fr_230px]">
        <div>
          {tagline && <p className="kicker">{tagline}</p>}
          <h1 className="mt-3 font-display text-[44px] font-medium leading-[0.95] tracking-[-0.02em] min-[400px]:text-[52px] sm:text-7xl">
            {settings.name}
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-espresso-700">{tl(settings.description)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <OpenStatusChip settings={settings} />
            <button
              type="button"
              onClick={onOpenInfo}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-espresso underline decoration-crema decoration-2 underline-offset-4 hover:decoration-espresso"
            >
              <Icon name="clock" size={16} />
              {t('info.button')}
            </button>
          </div>
          {tl(settings.address) && (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
              <Icon name="pin" size={15} />
              {tl(settings.address)}, {settings.city}
            </p>
          )}
        </div>
        <div className="hidden h-[250px] sm:block lg:h-[290px]">
          <Arch />
        </div>
      </div>
    </header>
  );
}
