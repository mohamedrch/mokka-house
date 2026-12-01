import { useId } from 'react';
import { Icon, type IconName } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { useI18n } from '../../i18n/I18nProvider';
import { formatTime, weekdayName } from '../../lib/format';
import type { Settings } from '../../lib/types';
import { OpenStatusChip } from './Masthead';

const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

function todayIn(tz: string) {
  try {
    const wd = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(new Date());
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd);
  } catch {
    return new Date().getDay();
  }
}

function ContactLink({ href, icon, label, value }: { href: string; icon: IconName; label: string; value: string }) {
  const external = href.startsWith('http');
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="flex items-center gap-3 rounded-xl px-1 py-2.5 transition hover:bg-sand/60"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-espresso">
        <Icon name={icon} size={18} />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-muted">{label}</span>
        <span className="block truncate text-sm font-semibold" dir="ltr">
          {value}
        </span>
      </span>
    </a>
  );
}

export function InfoSheet({ open, onClose, settings }: { open: boolean; onClose: () => void; settings: Settings }) {
  const id = useId();
  const { t, tl, lang } = useI18n();
  const today = todayIn(settings.timezone);
  const byDay = new Map(settings.hours.map((h) => [h.day, h]));
  const digits = settings.whatsapp.replace(/[^\d]/g, '');
  const socials = (['instagram', 'facebook', 'tiktok'] as const).filter((k) => settings.social[k]);

  return (
    <Sheet open={open} onClose={onClose} labelledBy={id}>
      <div className="flex items-center justify-between border-b border-line px-6 py-4 sm:px-8">
        <h2 id={id} className="font-display text-2xl font-medium">
          {t('info.title')}
        </h2>
        <button
          type="button"
          onClick={onClose}
          data-autofocus
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand"
          aria-label={t('product.close')}
        >
          <Icon name="x" size={20} />
        </button>
      </div>
      <div className="overflow-y-auto overscroll-contain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-8">
        <OpenStatusChip settings={settings} />

        <section className="mt-6">
          <h3 className="kicker">{t('info.hours')}</h3>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {MONDAY_FIRST.map((d) => {
                const h = byDay.get(d);
                const isToday = d === today;
                return (
                  <tr key={d} className={`border-b border-line/70 last:border-0 ${isToday ? 'font-semibold' : ''}`}>
                    <th scope="row" className="py-2.5 text-start font-normal capitalize">
                      <span className={isToday ? 'font-semibold' : ''}>{weekdayName(d, lang)}</span>
                      {isToday && <span className="ms-2 rounded-full bg-mint-light px-2 py-0.5 text-[11px] text-mint">{t('info.today')}</span>}
                    </th>
                    <td className="py-2.5 text-end tabular-nums" dir="ltr">
                      {!h || h.closed ? t('info.closedDay') : `${formatTime(h.open, lang)} – ${formatTime(h.close, lang)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="mt-7">
          <h3 className="kicker">{t('info.address')}</h3>
          <p className="mt-2 text-[15px] leading-relaxed">
            {tl(settings.address)}
            <br />
            {settings.city}
          </p>
          {settings.mapUrl && (
            <a
              href={settings.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary mt-3"
            >
              <Icon name="pin" size={16} />
              {t('info.directions')}
              <Icon name="external" size={14} className="opacity-60" />
            </a>
          )}
        </section>

        <section className="mt-7">
          <h3 className="kicker">{t('info.contact')}</h3>
          <div className="mt-2 grid gap-1 sm:grid-cols-2">
            {settings.phone && <ContactLink href={`tel:${settings.phone.replace(/\s/g, '')}`} icon="phone" label={t('info.call')} value={settings.phone} />}
            {digits && <ContactLink href={`https://wa.me/${digits}`} icon="chat" label={t('info.whatsapp')} value={settings.whatsapp} />}
            {settings.email && <ContactLink href={`mailto:${settings.email}`} icon="mail" label={t('info.email')} value={settings.email} />}
            {settings.wifi && (
              <div className="flex items-center gap-3 px-1 py-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream">
                  <Icon name="wifi" size={18} />
                </span>
                <span>
                  <span className="block text-xs text-muted">{t('info.wifi')}</span>
                  <span className="block text-sm font-semibold" dir="ltr">
                    {settings.wifi}
                  </span>
                </span>
              </div>
            )}
          </div>
        </section>

        {socials.length > 0 && (
          <section className="mt-7">
            <h3 className="kicker">{t('info.follow')}</h3>
            <div className="mt-3 flex gap-2">
              {socials.map((k) => (
                <a
                  key={k}
                  href={settings.social[k]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={k}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white hover:border-crema"
                >
                  <Icon name={k} size={19} />
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </Sheet>
  );
}
