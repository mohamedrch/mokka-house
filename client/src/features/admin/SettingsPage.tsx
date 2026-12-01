import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAsync } from '../../hooks';
import { api } from '../../lib/api';
import { weekdayName } from '../../lib/format';
import { LANGS, type Lang, type Settings } from '../../lib/types';
import { applyServerErrors, errorAt, ErrorBlock, FieldError, ImageUpload, LoadingBlock, LocalizedField, PageHeader, Section } from './components/ui';
import { useToast } from './components/Toast';

const text = (max: number) => z.string().trim().max(max);
const loc = (max: number) => z.object({ fr: text(max), en: text(max), ar: text(max) });
const url = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || /^https?:\/\//.test(v), 'Must start with https://');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:MM');

const schema = z
  .object({
    name: text(80).min(1, 'Required'),
    tagline: loc(120),
    description: loc(600),
    logoUrl: z.string(),
    address: loc(200),
    city: text(80),
    phone: text(40),
    email: z.union([z.literal(''), z.string().trim().email('Invalid email')]),
    whatsapp: text(40),
    mapUrl: url,
    wifi: text(80),
    social: z.object({ instagram: url, facebook: url, tiktok: url }),
    hours: z.array(z.object({ day: z.number(), open: time, close: time, closed: z.boolean() })).length(7),
    languages: z.array(z.enum(['fr', 'en', 'ar'])).min(1).refine((l) => l.includes('fr'), 'French must stay enabled'),
    defaultLanguage: z.enum(['fr', 'en', 'ar']),
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, '3-letter code, e.g. MAD'),
    timezone: z.string(),
  })
  .refine((s) => s.languages.includes(s.defaultLanguage), { message: 'Must be an enabled language', path: ['defaultLanguage'] });
type Values = z.infer<typeof schema>;

const LANG_NAMES: Record<Lang, string> = { fr: 'French', en: 'English', ar: 'Arabic (RTL)' };
const WEEK = [1, 2, 3, 4, 5, 6, 0];

function normalize(s: Settings): Values {
  const loc3 = (v?: { fr?: string; en?: string; ar?: string }) => ({ fr: v?.fr ?? '', en: v?.en ?? '', ar: v?.ar ?? '' });
  const byDay = new Map(s.hours.map((h) => [h.day, h]));
  return {
    name: s.name,
    tagline: loc3(s.tagline),
    description: loc3(s.description),
    logoUrl: s.logoUrl ?? '',
    address: loc3(s.address),
    city: s.city ?? '',
    phone: s.phone ?? '',
    email: s.email ?? '',
    whatsapp: s.whatsapp ?? '',
    mapUrl: s.mapUrl ?? '',
    wifi: s.wifi ?? '',
    social: { instagram: s.social?.instagram ?? '', facebook: s.social?.facebook ?? '', tiktok: s.social?.tiktok ?? '' },
    hours: WEEK.map((day) => byDay.get(day) ?? { day, open: '08:00', close: '22:00', closed: false }),
    languages: s.languages,
    defaultLanguage: s.defaultLanguage,
    currency: s.currency,
    timezone: s.timezone || 'Africa/Casablanca',
  };
}

export function SettingsPage() {
  const { data, error, loading, reload } = useAsync(() => api.settings.get());
  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;
  return <SettingsForm initial={normalize(data!.settings)} />;
}

function SettingsForm({ initial }: { initial: Values }) {
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: initial });

  const submit = handleSubmit(async (v) => {
    setServerError(null);
    try {
      const { settings } = await api.settings.update(v as Settings);
      reset(normalize(settings));
      toast('Business settings saved');
    } catch (e) {
      setServerError(applyServerErrors(e, setError as never));
    }
  });

  const field = (name: keyof Values | `social.${'instagram' | 'facebook' | 'tiktok'}`, label: string, props: Record<string, unknown> = {}) => (
    <div>
      <label htmlFor={`s-${name}`} className="label">
        {label}
      </label>
      <input id={`s-${name}`} className={`input ${errorAt(errors, name) ? 'input-error' : ''}`} {...register(name as never)} {...props} />
      <FieldError message={errorAt(errors, name)} />
    </div>
  );

  const enabled = watch('languages');

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader title="Business settings" description="Identity, contact details, opening hours and languages shown on the public menu." />
      {serverError && (
        <p className="mb-6 rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-sm font-medium text-clay" role="alert">
          {serverError}
        </p>
      )}

      <div className="space-y-6">
        <Section title="Identity">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_280px]">
            <div className="space-y-5">
              {field('name', 'Café name')}
              <LocalizedField label="Tagline" name="tagline" register={register} errors={errors} />
              <LocalizedField label="Short description" name="description" register={register} errors={errors} multiline />
            </div>
            <Controller
              control={control}
              name="logoUrl"
              render={({ field: f }) => (
                <div>
                  <ImageUpload kind="logo" label="Logo" value={{ url: f.value, thumbUrl: f.value ? f.value.replace(/\.webp$/, '-thumb.webp') : '' }} onChange={(v) => f.onChange(v.url)} />
                  <p className="mt-2 text-xs text-muted">Square PNG with transparency works best. Without a logo, the Mokka House monogram is used.</p>
                </div>
              )}
            />
          </div>
        </Section>

        <Section title="Location & contact">
          <div className="space-y-5">
            <LocalizedField label="Street address" name="address" register={register} errors={errors} />
            <div className="grid gap-4 sm:grid-cols-2">
              {field('city', 'City')}
              {field('mapUrl', 'Map link (Google Maps)', { placeholder: 'https://maps.google.com/…' })}
              {field('phone', 'Phone', { type: 'tel' })}
              {field('whatsapp', 'WhatsApp number', { type: 'tel' })}
              {field('email', 'Email', { type: 'email' })}
              {field('wifi', 'Guest Wi-Fi name')}
            </div>
          </div>
        </Section>

        <Section title="Social media" description="Leave empty to hide.">
          <div className="grid gap-4 sm:grid-cols-3">
            {field('social.instagram', 'Instagram URL', { placeholder: 'https://instagram.com/…' })}
            {field('social.facebook', 'Facebook URL', { placeholder: 'https://facebook.com/…' })}
            {field('social.tiktok', 'TikTok URL', { placeholder: 'https://tiktok.com/@…' })}
          </div>
        </Section>

        <Section title="Opening hours" description="Closing after midnight is supported (e.g. 08:00 – 01:00). Times are in the café's timezone.">
          <ul className="divide-y divide-line">
            {WEEK.map((day, i) => {
              const closed = watch(`hours.${i}.closed`);
              return (
                <li key={day} className="grid grid-cols-[110px_1fr] items-center gap-3 py-3 sm:grid-cols-[140px_1fr_auto]">
                  <span className="text-sm font-semibold capitalize">{weekdayName(day, 'en')}</span>
                  <div className={`flex items-center gap-2 ${closed ? 'opacity-40' : ''}`}>
                    <input type="time" aria-label={`${weekdayName(day, 'en')} opening time`} className="input w-[120px]" readOnly={closed} tabIndex={closed ? -1 : undefined} {...register(`hours.${i}.open`)} />
                    <span className="text-muted">–</span>
                    <input type="time" aria-label={`${weekdayName(day, 'en')} closing time`} className="input w-[120px]" readOnly={closed} tabIndex={closed ? -1 : undefined} {...register(`hours.${i}.close`)} />
                  </div>
                  <label className="col-start-2 inline-flex items-center gap-2 text-sm sm:col-start-auto">
                    <input type="checkbox" className="accent-espresso" {...register(`hours.${i}.closed`)} />
                    Closed
                  </label>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section title="Languages & currency">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Controller
              control={control}
              name="languages"
              render={({ field: f }) => (
                <fieldset>
                  <legend className="label">Supported languages</legend>
                  <div className="space-y-2">
                    {LANGS.map((l) => (
                      <label key={l} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="accent-espresso"
                          checked={f.value.includes(l)}
                          disabled={l === 'fr'}
                          onChange={(e) => f.onChange(e.target.checked ? LANGS.filter((x) => x === l || f.value.includes(x)) : f.value.filter((x) => x !== l))}
                        />
                        {LANG_NAMES[l]} {l === 'fr' && <span className="text-xs text-muted">(default, always on)</span>}
                      </label>
                    ))}
                  </div>
                  <FieldError message={errorAt(errors, 'languages')} />
                </fieldset>
              )}
            />
            <div>
              <label htmlFor="s-default" className="label">
                Default language
              </label>
              <select id="s-default" className="input" {...register('defaultLanguage')}>
                {LANGS.filter((l) => enabled.includes(l)).map((l) => (
                  <option key={l} value={l}>
                    {LANG_NAMES[l]}
                  </option>
                ))}
              </select>
              <FieldError message={errors.defaultLanguage?.message} />
              <p className="mt-1.5 text-xs text-muted">Used on first visit. Customers' own choice is remembered on their phone.</p>
            </div>
            <div className="space-y-4">
              {field('currency', 'Currency code', { maxLength: 3, className: 'input uppercase' })}
              {field('timezone', 'Timezone')}
            </div>
          </div>
        </Section>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-line bg-cream/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <p className="text-sm text-muted">{isDirty ? 'Unsaved changes' : 'All changes saved'}</p>
          <div className="flex gap-2">
            {isDirty && (
              <button type="button" className="btn-ghost" onClick={() => reset()}>
                Discard
              </button>
            )}
            <button type="submit" className="btn-primary" disabled={!isDirty || isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
