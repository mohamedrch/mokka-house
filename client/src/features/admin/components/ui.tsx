import { useId, useRef, useState, type ReactNode } from 'react';
import type { FieldErrors, FieldValues, Path, UseFormRegister } from 'react-hook-form';
import { Icon } from '../../../components/Icon';
import { Sheet } from '../../../components/Sheet';
import { api, ApiError, assetUrl } from '../../../lib/api';
import { LANGS, type Lang } from '../../../lib/types';

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl font-medium tracking-tight sm:text-[34px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Section({ title, description, children, aside }: { title: string; description?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-medium">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Reads a nested react-hook-form error message by dotted path. */
export function errorAt(errors: FieldErrors, path: string): string | undefined {
  const node = path.split('.').reduce<unknown>((acc, key) => (acc as Record<string, unknown> | undefined)?.[key], errors);
  return (node as { message?: string } | undefined)?.message;
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-xs font-medium text-clay" role="alert">
      {message}
    </p>
  );
}

const LANG_LABEL: Record<Lang, string> = { fr: 'FR', en: 'EN', ar: 'AR' };

/** Three inputs (FR / EN / AR) for one translatable field. Arabic inputs are RTL. */
export function LocalizedField<T extends FieldValues>({
  label,
  name,
  register,
  errors,
  multiline,
  required,
  hint,
}: {
  label: string;
  name: string;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  multiline?: boolean;
  required?: boolean;
  hint?: string;
}) {
  const id = useId();
  return (
    <fieldset>
      <legend className="label">
        {label} {required && <span className="text-clay">*</span>}
        {hint && <span className="ms-1 font-normal text-muted">— {hint}</span>}
      </legend>
      <div className="space-y-2">
        {LANGS.map((l) => {
          const path = `${name}.${l}` as Path<T>;
          const err = errorAt(errors as FieldErrors, `${name}.${l}`);
          const common = {
            id: `${id}-${l}`,
            dir: l === 'ar' ? ('rtl' as const) : ('ltr' as const),
            lang: l,
            className: `input ${l === 'ar' ? 'font-arabic text-[15px]' : ''} ${err ? 'input-error' : ''} ps-12`,
            'aria-label': `${label} (${LANG_LABEL[l]})`,
            ...register(path),
          };
          return (
            <div key={l}>
              <div className="relative">
                <span className="pointer-events-none absolute start-2 top-2 rounded bg-sand px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-muted" dir="ltr">
                  {LANG_LABEL[l]}
                </span>
                {multiline ? <textarea rows={2} {...common} /> : <input type="text" {...common} />}
              </div>
              <FieldError message={err} />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className={`flex items-start justify-between gap-4 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-mint peer-focus-visible:ring-2 peer-focus-visible:ring-crema peer-focus-visible:ring-offset-2" />
        <span className="absolute start-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5" />
      </span>
    </label>
  );
}

/** Uploads an image to the API (validated + optimized server-side) and returns its URLs. */
export function ImageUpload({
  value,
  onChange,
  kind,
  label = 'Photo',
}: {
  value: { url: string; thumbUrl: string };
  onChange: (v: { url: string; thumbUrl: string }) => void;
  kind: 'product' | 'logo';
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file?: File) => {
    if (!file) return;
    setError(null);
    if (file.size > 4 * 1024 * 1024) return setError('Image is too large (max 4 MB). Export it smaller, e.g. 2000 px wide.');
    setBusy(true);
    try {
      const { image } = await api.uploadImage(file, kind);
      onChange({ url: image.url, thumbUrl: image.thumbUrl });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div>
      <span className="label">{label}</span>
      <div
        className={`relative flex items-center gap-4 rounded-xl border border-dashed border-line bg-white p-3 ${busy ? 'opacity-70' : ''}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files?.[0]);
        }}
      >
        <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sand ${kind === 'logo' ? 'h-16 w-16' : 'h-24 w-24'}`}>
          {value.url ? (
            <img src={assetUrl(value.thumbUrl || value.url)} alt="" className={`h-full w-full ${kind === 'logo' ? 'object-contain p-1' : 'object-cover'}`} />
          ) : (
            <Icon name="image" size={26} className="text-muted" />
          )}
        </div>
        <div className="min-w-0 flex-1 text-sm">
          <p className="text-muted">
            {busy ? 'Uploading and optimizing…' : 'JPEG, PNG, WebP or AVIF · max 4 MB · min 200 px. Drop a file here or browse.'}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => input.current?.click()} disabled={busy}>
              <Icon name="upload" size={14} />
              {value.url ? 'Replace' : 'Upload'}
            </button>
            {value.url && (
              <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => onChange({ url: '', thumbUrl: '' })} disabled={busy}>
                Remove
              </button>
            )}
          </div>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </div>
      <FieldError message={error ?? undefined} />
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  tone = 'danger',
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  return (
    <Sheet open={open} onClose={onCancel} labelledBy={id} variant="dialog" maxWidth="max-w-md">
      <div className="p-6">
        <h2 id={id} className="font-display text-xl font-medium">
          {title}
        </h2>
        <div className="mt-2 text-sm text-muted">{body}</div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onCancel} data-autofocus>
            Cancel
          </button>
          <button type="button" className={tone === 'danger' ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

export function LoadingBlock({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-sm text-muted" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-espresso" />
      {label}
    </div>
  );
}

export function ErrorBlock({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center" role="alert">
      <Icon name="alert" size={26} className="text-clay" />
      <p className="mt-3 font-semibold">Something went wrong</p>
      <p className="mt-1 text-sm text-muted">{error.message}</p>
      {onRetry && (
        <button type="button" className="btn-secondary mt-5" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

/** Applies server-side validation details (path → message) onto a react-hook-form instance. */
export function applyServerErrors(err: unknown, setError: (name: never, e: { message: string }) => void): string {
  if (err instanceof ApiError) {
    err.details?.forEach((d) => d.path && setError(d.path as never, { message: d.message }));
    return err.message;
  }
  return 'Unexpected error';
}
