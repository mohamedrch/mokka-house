import { useId, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { useAsync } from '../../hooks';
import { api, ApiError } from '../../lib/api';
import { pick } from '../../lib/format';
import type { Category } from '../../lib/types';
import { applyServerErrors, ConfirmDialog, ErrorBlock, FieldError, LoadingBlock, LocalizedField, PageHeader, Toggle } from './components/ui';
import { useToast } from './components/Toast';
import { emptyLocalized } from './presets';

const text = (max: number) => z.string().trim().max(max);
const schema = z.object({
  name: z.object({ fr: text(60).min(1, 'French name is required'), en: text(60), ar: text(60) }),
  description: z.object({ fr: text(300), en: text(300), ar: text(300) }),
  slug: z.string().trim().max(60).regex(/^[a-z0-9-]*$/, 'Lowercase letters, numbers and dashes only'),
  active: z.boolean(),
});
type Values = z.infer<typeof schema>;

export function CategoriesPage() {
  const toast = useToast();
  const { data, setData, error, loading, reload } = useAsync(() => api.categories.list());
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const categories = data?.categories ?? [];

  const move = async (index: number, dir: -1 | 1) => {
    const next = [...categories];
    const [item] = next.splice(index, 1);
    next.splice(index + dir, 0, item);
    setData({ categories: next });
    try {
      await api.categories.reorder(next.map((c) => c._id));
      toast('Order saved');
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Could not reorder', 'error');
      reload();
    }
  };

  const toggleActive = async (c: Category) => {
    try {
      const { category } = await api.categories.update(c._id, { name: c.name, description: c.description, active: !c.active, slug: c.slug });
      setData({ categories: categories.map((x) => (x._id === c._id ? { ...x, ...category } : x)) });
      toast(category.active ? 'Category visible on the menu' : 'Category hidden from the menu');
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Update failed', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setBusy(true);
    try {
      await api.categories.remove(toDelete._id);
      setData({ categories: categories.filter((c) => c._id !== toDelete._id) });
      toast('Category deleted');
      setToDelete(null);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Delete failed', 'error');
      setToDelete(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        description="The order here is the order on the menu and in the sticky navigation."
        actions={
          <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
            <Icon name="plus" size={16} />
            New category
          </button>
        }
      />
      {loading && !data ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : (
        <ol className="card divide-y divide-line overflow-hidden">
          {categories.map((c, i) => (
            <li key={c._id} className={`flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap ${c.active ? '' : 'bg-sand/30'}`}>
              <div className="flex flex-col">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1 text-muted hover:bg-sand disabled:opacity-25" aria-label={`Move ${pick(c.name, 'fr')} up`}>
                  <Icon name="arrowUp" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === categories.length - 1}
                  className="rounded p-1 text-muted hover:bg-sand disabled:opacity-25"
                  aria-label={`Move ${pick(c.name, 'fr')} down`}
                >
                  <Icon name="arrowDown" size={15} />
                </button>
              </div>
              <span className="w-6 font-display text-sm tabular-nums text-crema-dark">{String(i + 1).padStart(2, '0')}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {pick(c.name, 'fr')}
                  <span className="ms-2 font-normal text-muted">
                    {c.name.en && `· ${c.name.en}`} {c.name.ar && <span lang="ar" dir="rtl">· {c.name.ar}</span>}
                  </span>
                </p>
                <Link to={`/admin/products?category=${c._id}`} className="text-xs text-muted hover:text-espresso hover:underline">
                  {c.productCount ?? 0} products{c.archivedCount ? ` · ${c.archivedCount} archived` : ''}
                </Link>
              </div>
              <div className="flex w-full items-center justify-end gap-1 sm:w-auto">
                <button
                  type="button"
                  onClick={() => toggleActive(c)}
                  aria-pressed={c.active}
                  className={`min-w-[86px] rounded-full px-3 py-1.5 text-xs font-semibold ${c.active ? 'bg-mint-light text-mint' : 'bg-sand text-muted'}`}
                >
                  {c.active ? 'Active' : 'Hidden'}
                </button>
                <button type="button" onClick={() => setEditing(c)} className="rounded-lg p-2 text-muted hover:bg-sand hover:text-espresso" aria-label="Edit">
                  <Icon name="edit" size={17} />
                </button>
                <button type="button" onClick={() => setToDelete(c)} className="rounded-lg p-2 text-muted hover:bg-clay/10 hover:text-clay" aria-label="Delete">
                  <Icon name="trash" size={17} />
                </button>
              </div>
            </li>
          ))}
          {categories.length === 0 && <li className="px-4 py-12 text-center text-sm text-muted">No categories yet.</li>}
        </ol>
      )}

      {editing && (
        <CategoryDialog
          category={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(saved, isNew) => {
            setData({
              categories: isNew ? [...categories, { ...saved, productCount: 0 }] : categories.map((c) => (c._id === saved._id ? { ...c, ...saved } : c)),
            });
            toast(isNew ? 'Category created' : 'Category saved');
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this category?"
        body={
          toDelete?.productCount || toDelete?.archivedCount
            ? `“${pick(toDelete.name, 'fr')}” still contains products, so it can't be deleted. Move or delete them first, or hide the category instead.`
            : `“${toDelete ? pick(toDelete.name, 'fr') : ''}” will be permanently deleted.`
        }
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}

function CategoryDialog({ category, onClose, onSaved }: { category: Category | null; onClose: () => void; onSaved: (c: Category, isNew: boolean) => void }) {
  const titleId = useId();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: category
      ? { name: { ...emptyLocalized(), ...category.name }, description: { ...emptyLocalized(), ...category.description }, slug: category.slug, active: category.active }
      : { name: emptyLocalized(), description: emptyLocalized(), slug: '', active: true },
  });

  const submit = handleSubmit(async (v) => {
    setServerError(null);
    try {
      const body = { ...v, slug: v.slug || undefined };
      const { category: saved } = category ? await api.categories.update(category._id, body) : await api.categories.create(body);
      onSaved(saved, !category);
    } catch (e) {
      setServerError(applyServerErrors(e, setError as never));
    }
  });

  return (
    <Sheet open onClose={onClose} labelledBy={titleId} variant="dialog" maxWidth="max-w-xl">
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id={titleId} className="font-display text-xl font-medium">
            {category ? 'Edit category' : 'New category'}
          </h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-sand" aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="space-y-5 overflow-y-auto px-6 py-5">
          {serverError && <p className="rounded-lg bg-clay/5 px-3 py-2 text-sm text-clay">{serverError}</p>}
          <LocalizedField label="Name" name="name" register={register} errors={errors} required />
          <LocalizedField label="Short description" name="description" register={register} errors={errors} multiline />
          <div>
            <label htmlFor="cat-slug" className="label">
              Slug <span className="font-normal text-muted">— auto if empty</span>
            </label>
            <input id="cat-slug" className="input" {...register('slug')} data-autofocus />
            <FieldError message={errors.slug?.message} />
          </div>
          <Controller control={control} name="active" render={({ field }) => <Toggle checked={field.value} onChange={field.onChange} label="Active" description="Hidden categories (and their products) are not shown on the menu." />} />
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : category ? 'Save' : 'Create'}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
