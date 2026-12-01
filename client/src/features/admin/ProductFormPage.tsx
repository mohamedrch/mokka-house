import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { useAsync } from '../../hooks';
import { api, type ProductPayload } from '../../lib/api';
import { pick } from '../../lib/format';
import { ALLERGENS, type Product } from '../../lib/types';
import { applyServerErrors, ConfirmDialog, errorAt, ErrorBlock, FieldError, ImageUpload, LoadingBlock, LocalizedField, PageHeader, Section, Toggle } from './components/ui';
import { useToast } from './components/Toast';
import { emptyLocalized, GROUP_PRESETS, SIZE_PRESETS } from './presets';

/* ── Validation (mirrors the API's Zod schema) ───────────────── */
const text = (max: number) => z.string().trim().max(max, `Max ${max} characters`);
const loc = (max: number, requireFr = false) =>
  z.object({ fr: requireFr ? text(max).min(1, 'French is required') : text(max), en: text(max), ar: text(max) });
const money = z.coerce
  .number({ invalid_type_error: 'Enter a number' })
  .min(0, 'Must be 0 or more')
  .max(100_000, 'Too high');

const schema = z.object({
  category: z.string().min(1, 'Choose a category'),
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9-]*$/, 'Lowercase letters, numbers and dashes only'),
  name: loc(80, true),
  description: loc(500),
  ingredients: loc(300),
  badge: loc(30),
  price: money,
  sizes: z.array(z.object({ label: loc(40, true), price: money })).max(6, 'Up to 6 sizes'),
  optionGroups: z
    .array(
      z.object({
        name: loc(60, true),
        kind: z.enum(['single', 'multiple']),
        required: z.boolean(),
        choices: z.array(z.object({ label: loc(60, true), priceDelta: money })).min(1, 'Add at least one choice'),
      }),
    )
    .max(8),
  allergens: z.array(z.enum(ALLERGENS)),
  image: z.object({ url: z.string(), thumbUrl: z.string() }),
  available: z.boolean(),
  featured: z.boolean(),
  seasonal: z.boolean(),
  archived: z.boolean(),
  sortOrder: z.coerce.number().int(),
});
type Values = z.infer<typeof schema>;

const ALLERGEN_LABEL: Record<(typeof ALLERGENS)[number], string> = {
  gluten: 'Gluten',
  dairy: 'Milk / dairy',
  eggs: 'Eggs',
  nuts: 'Tree nuts',
  peanuts: 'Peanuts',
  soy: 'Soy',
  sesame: 'Sesame',
  caffeine: 'Caffeine',
};

const blank = (): Values => ({
  category: '',
  slug: '',
  name: emptyLocalized(),
  description: emptyLocalized(),
  ingredients: emptyLocalized(),
  badge: emptyLocalized(),
  price: 0,
  sizes: [],
  optionGroups: [],
  allergens: [],
  image: { url: '', thumbUrl: '' },
  available: true,
  featured: false,
  seasonal: false,
  archived: false,
  sortOrder: 0,
});

const toValues = (p: Product): Values => ({
  category: typeof p.category === 'string' ? p.category : p.category._id,
  slug: p.slug,
  name: { ...emptyLocalized(), ...p.name },
  description: { ...emptyLocalized(), ...p.description },
  ingredients: { ...emptyLocalized(), ...p.ingredients },
  badge: { ...emptyLocalized(), ...p.badge },
  price: p.price,
  sizes: p.sizes.map((s) => ({ label: { ...emptyLocalized(), ...s.label }, price: s.price })),
  optionGroups: p.optionGroups.map((g) => ({
    name: { ...emptyLocalized(), ...g.name },
    kind: g.kind,
    required: g.required,
    choices: g.choices.map((c) => ({ label: { ...emptyLocalized(), ...c.label }, priceDelta: c.priceDelta })),
  })),
  allergens: p.allergens,
  image: { url: p.image?.url ?? '', thumbUrl: p.image?.thumbUrl ?? '' },
  available: p.available,
  featured: p.featured,
  seasonal: p.seasonal,
  archived: Boolean(p.archived),
  sortOrder: p.sortOrder ?? 0,
});

export function ProductFormPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const product = useAsync(() => (isNew ? Promise.resolve(null) : api.products.get(id!).then((r) => r.product)), [id]);
  const categories = useAsync(() => api.categories.list());

  if (product.loading || categories.loading) return <LoadingBlock label="Loading product…" />;
  if (product.error) return <ErrorBlock error={product.error} onRetry={product.reload} />;
  if (categories.error) return <ErrorBlock error={categories.error} onRetry={categories.reload} />;
  return <ProductForm key={id ?? 'new'} product={product.data} categories={categories.data?.categories ?? []} />;
}

function ProductForm({ product, categories }: { product: Product | null; categories: { _id: string; name: Product['name'] }[] }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setError,
    reset,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: product ? toValues(product) : { ...blank(), category: categories[0]?._id ?? '' },
  });
  const sizes = useFieldArray({ control, name: 'sizes' });
  const groups = useFieldArray({ control, name: 'optionGroups' });

  useEffect(() => {
    if (!isDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const payload: ProductPayload = {
      ...values,
      slug: values.slug || undefined,
      // With sizes, the base price is the cheapest size so lists and filters stay consistent.
      price: values.sizes.length ? Math.min(...values.sizes.map((s) => s.price)) : values.price,
    };
    try {
      const { product: saved } = product ? await api.products.update(product._id, payload) : await api.products.create(payload);
      toast(product ? 'Changes saved — live on the menu' : 'Product created');
      reset(toValues(saved));
      if (!product) navigate(`/admin/products/${saved._id}`, { replace: true });
    } catch (e) {
      setServerError(applyServerErrors(e, setError as never));
    }
  });

  const remove = async () => {
    if (!product) return;
    setDeleting(true);
    try {
      await api.products.remove(product._id);
      toast('Product deleted');
      navigate('/admin/products', { replace: true });
    } catch (e) {
      toast((e as Error).message, 'error');
      setDeleting(false);
    }
  };

  const title = product ? pick(product.name, 'fr') : 'New product';
  const basePrice = Number(watch('price')) || 0;

  return (
    <form onSubmit={onSubmit} noValidate>
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-espresso">
        <Icon name="arrowLeft" size={16} />
        All products
      </Link>
      <PageHeader
        title={title}
        description={product ? `Slug: /${product.slug}` : 'French is required; English and Arabic fall back to French when empty.'}
        actions={
          product && (
            <a href={`/?p=${product.slug}`} target="_blank" rel="noopener" className="btn-secondary">
              <Icon name="eye" size={16} />
              Preview
            </a>
          )
        }
      />

      {serverError && (
        <p className="mb-6 rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-sm font-medium text-clay" role="alert">
          {serverError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Section title="Details & translations" description="Shown to customers in French, English and Arabic.">
            <div className="space-y-6">
              <LocalizedField label="Name" name="name" register={register} errors={errors} required />
              <LocalizedField label="Description" name="description" register={register} errors={errors} multiline />
              <LocalizedField label="Ingredients" name="ingredients" register={register} errors={errors} hint="optional" />
              <LocalizedField label="Promotional label" name="badge" register={register} errors={errors} hint="e.g. Nouveau, Signature" />
            </div>
          </Section>

          <Section title="Price & sizes" description="Prices in MAD. Each size has its own full price.">
            {sizes.fields.length === 0 ? (
              <div className="max-w-[200px]">
                <label htmlFor="price" className="label">
                  Price (MAD) <span className="text-clay">*</span>
                </label>
                <input id="price" inputMode="decimal" className={`input ${errors.price ? 'input-error' : ''}`} {...register('price')} />
                <FieldError message={errors.price?.message} />
              </div>
            ) : (
              <ul className="space-y-3">
                {sizes.fields.map((f, i) => (
                  <li key={f.id} className="rounded-xl border border-line bg-white p-3">
                    <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_110px_auto] sm:items-start">
                      {(['fr', 'en', 'ar'] as const).map((l) => (
                        <div key={l}>
                          <input
                            aria-label={`Size ${i + 1} label (${l.toUpperCase()})`}
                            placeholder={l === 'fr' ? 'Libellé (FR) *' : l === 'en' ? 'Label (EN)' : 'الاسم (AR)'}
                            dir={l === 'ar' ? 'rtl' : 'ltr'}
                            className={`input ${errorAt(errors, `sizes.${i}.label.${l}`) ? 'input-error' : ''}`}
                            {...register(`sizes.${i}.label.${l}`)}
                          />
                        </div>
                      ))}
                      <div className="relative">
                        <input
                          aria-label={`Size ${i + 1} price`}
                          inputMode="decimal"
                          className={`input pe-12 ${errorAt(errors, `sizes.${i}.price`) ? 'input-error' : ''}`}
                          {...register(`sizes.${i}.price`)}
                        />
                        <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-muted">MAD</span>
                      </div>
                      <div className="flex">
                        <button type="button" className="rounded-lg p-2 text-muted hover:bg-sand disabled:opacity-30" onClick={() => sizes.move(i, i - 1)} disabled={i === 0} aria-label="Move up">
                          <Icon name="arrowUp" size={16} />
                        </button>
                        <button type="button" className="rounded-lg p-2 text-muted hover:bg-clay/10 hover:text-clay" onClick={() => sizes.remove(i)} aria-label={`Remove size ${i + 1}`}>
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </div>
                    <FieldError message={errorAt(errors, `sizes.${i}.label.fr`) ?? errorAt(errors, `sizes.${i}.price`)} />
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary !py-1.5 text-xs"
                onClick={() => sizes.append({ label: emptyLocalized(), price: basePrice })}
                disabled={sizes.fields.length >= 6}
              >
                <Icon name="plus" size={14} />
                Add size
              </button>
              {sizes.fields.length === 0 &&
                SIZE_PRESETS.map((p) => (
                  <button key={p.id} type="button" className="btn-ghost !py-1.5 text-xs" onClick={() => sizes.replace(p.build(basePrice))}>
                    <Icon name="sparkle" size={14} />
                    {p.label}
                  </button>
                ))}
            </div>
          </Section>

          <Section title="Options & extras" description="Only add what is relevant to this product (milk, syrups, ice, cooking style…).">
            <ul className="space-y-4">
              {groups.fields.map((f, i) => (
                <OptionGroupEditor key={f.id} index={i} control={control} register={register} errors={errors} onRemove={() => groups.remove(i)} />
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary !py-1.5 text-xs"
                onClick={() => groups.append({ name: emptyLocalized(), kind: 'multiple', required: false, choices: [{ label: emptyLocalized(), priceDelta: 0 }] })}
              >
                <Icon name="plus" size={14} />
                Add option group
              </button>
              {GROUP_PRESETS.map((p) => (
                <button key={p.id} type="button" className="btn-ghost !py-1.5 text-xs" onClick={() => groups.append(structuredClone(p.group))}>
                  <Icon name="sparkle" size={14} />
                  {p.label}
                </button>
              ))}
            </div>
          </Section>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <Section title="Visibility">
            <div className="space-y-4">
              <Controller control={control} name="available" render={({ field }) => <Toggle checked={field.value} onChange={field.onChange} label="Available" description="Off = shown as “unavailable today”." />} />
              <Controller control={control} name="featured" render={({ field }) => <Toggle checked={field.value} onChange={field.onChange} label="Featured" description="Shown in the “House favourites” rail." />} />
              <Controller control={control} name="seasonal" render={({ field }) => <Toggle checked={field.value} onChange={field.onChange} label="Seasonal special" description="Shown in the “In season” block." />} />
              <Controller control={control} name="archived" render={({ field }) => <Toggle checked={field.value} onChange={field.onChange} label="Archived" description="Hidden from the menu, kept for later." />} />
            </div>
          </Section>

          <Section title="Organisation">
            <div className="space-y-4">
              <div>
                <label htmlFor="category" className="label">
                  Category <span className="text-clay">*</span>
                </label>
                <select id="category" className={`input ${errors.category ? 'input-error' : ''}`} {...register('category')}>
                  <option value="">Choose…</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {pick(c.name, 'fr')}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.category?.message} />
              </div>
              <div>
                <label htmlFor="slug" className="label">
                  URL slug <span className="font-normal text-muted">— auto if empty</span>
                </label>
                <input id="slug" className={`input ${errors.slug ? 'input-error' : ''}`} placeholder="e.g. spanish-latte" {...register('slug')} />
                <FieldError message={errors.slug?.message} />
              </div>
              <div>
                <label htmlFor="sortOrder" className="label">
                  Position in category
                </label>
                <input id="sortOrder" inputMode="numeric" className="input" {...register('sortOrder')} />
              </div>
            </div>
          </Section>

          <Section title="Photo">
            <Controller control={control} name="image" render={({ field }) => <ImageUpload value={field.value} onChange={field.onChange} kind="product" label="Product photo" />} />
            <p className="mt-2 text-xs text-muted">Without a photo, the menu shows an illustrated placeholder that matches the category.</p>
          </Section>

          <Section title="Allergens">
            <Controller
              control={control}
              name="allergens"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {ALLERGENS.map((a) => {
                    const on = field.value.includes(a);
                    return (
                      <label
                        key={a}
                        className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-crema ${
                          on ? 'border-espresso bg-espresso text-paper' : 'border-line bg-white hover:border-crema'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={on}
                          onChange={() => field.onChange(on ? field.value.filter((x) => x !== a) : [...field.value, a])}
                        />
                        {ALLERGEN_LABEL[a]}
                      </label>
                    );
                  })}
                </div>
              )}
            />
          </Section>

          {product && (
            <button type="button" className="btn-ghost w-full !text-clay hover:!bg-clay/10" onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={16} />
              Delete product
            </button>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-line bg-cream/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <p className="text-sm text-muted">{isDirty ? 'Unsaved changes' : product ? 'All changes saved' : 'Fill in the details, then create'}</p>
          <div className="flex gap-2">
            {isDirty && product && (
              <button type="button" className="btn-ghost" onClick={() => reset(toValues(product))}>
                Discard
              </button>
            )}
            <button type="submit" className="btn-primary" disabled={isSubmitting || (!isDirty && Boolean(product))}>
              {isSubmitting ? 'Saving…' : product ? 'Save changes' : 'Create product'}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this product?"
        body={`“${pick(getValues('name'), 'fr')}” will be permanently removed with its photo. Archive it instead if you may bring it back.`}
        confirmLabel="Delete permanently"
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </form>
  );
}

function OptionGroupEditor({
  index,
  control,
  register,
  errors,
  onRemove,
}: {
  index: number;
  control: Control<Values>;
  register: UseFormRegister<Values>;
  errors: FieldErrors<Values>;
  onRemove: () => void;
}) {
  const choices = useFieldArray({ control, name: `optionGroups.${index}.choices` });
  const base = `optionGroups.${index}`;
  return (
    <li className="rounded-xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold">Option group {index + 1}</p>
        <button type="button" onClick={onRemove} className="rounded-lg p-1.5 text-muted hover:bg-clay/10 hover:text-clay" aria-label={`Remove option group ${index + 1}`}>
          <Icon name="trash" size={16} />
        </button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {(['fr', 'en', 'ar'] as const).map((l) => (
          <input
            key={l}
            aria-label={`Group name (${l.toUpperCase()})`}
            placeholder={l === 'fr' ? 'Nom du groupe (FR) *' : l === 'en' ? 'Group name (EN)' : 'اسم المجموعة (AR)'}
            dir={l === 'ar' ? 'rtl' : 'ltr'}
            className={`input ${errorAt(errors, `${base}.name.${l}`) ? 'input-error' : ''}`}
            {...register(`optionGroups.${index}.name.${l}`)}
          />
        ))}
      </div>
      <FieldError message={errorAt(errors, `${base}.name.fr`)} />
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="inline-flex items-center gap-2">
          <input type="radio" value="single" {...register(`optionGroups.${index}.kind`)} className="accent-espresso" />
          Pick one
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="radio" value="multiple" {...register(`optionGroups.${index}.kind`)} className="accent-espresso" />
          Pick any
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" {...register(`optionGroups.${index}.required`)} className="accent-espresso" />
          Required (pre-selects the first choice)
        </label>
      </div>

      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted">Choices</p>
      <ul className="mt-2 space-y-2">
        {choices.fields.map((c, ci) => (
          <li key={c.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_110px_auto]">
            {(['fr', 'en', 'ar'] as const).map((l) => (
              <input
                key={l}
                aria-label={`Choice ${ci + 1} (${l.toUpperCase()})`}
                placeholder={l === 'fr' ? 'Choix (FR) *' : l === 'en' ? 'Choice (EN)' : 'الخيار (AR)'}
                dir={l === 'ar' ? 'rtl' : 'ltr'}
                className={`input ${errorAt(errors, `${base}.choices.${ci}.label.${l}`) ? 'input-error' : ''}`}
                {...register(`optionGroups.${index}.choices.${ci}.label.${l}`)}
              />
            ))}
            <div className="relative">
              <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-xs text-muted">+</span>
              <input
                aria-label={`Choice ${ci + 1} extra price`}
                inputMode="decimal"
                className={`input pe-12 ps-6 ${errorAt(errors, `${base}.choices.${ci}.priceDelta`) ? 'input-error' : ''}`}
                {...register(`optionGroups.${index}.choices.${ci}.priceDelta`)}
              />
              <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-muted">MAD</span>
            </div>
            <button type="button" onClick={() => choices.remove(ci)} className="rounded-lg p-2 text-muted hover:bg-clay/10 hover:text-clay" aria-label={`Remove choice ${ci + 1}`}>
              <Icon name="x" size={16} />
            </button>
          </li>
        ))}
      </ul>
      <FieldError message={errorAt(errors, `${base}.choices`) ?? errorAt(errors, `${base}.choices.root`)} />
      <button type="button" className="btn-ghost mt-2 !px-2 !py-1 text-xs" onClick={() => choices.append({ label: emptyLocalized(), priceDelta: 0 })}>
        <Icon name="plus" size={14} />
        Add choice
      </button>
    </li>
  );
}
