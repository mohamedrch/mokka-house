import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { useAsync, useDebounced } from '../../hooks';
import { api, ApiError, assetUrl } from '../../lib/api';
import { pick } from '../../lib/format';
import type { Product } from '../../lib/types';
import { ConfirmDialog, ErrorBlock, LoadingBlock, PageHeader } from './components/ui';
import { useToast } from './components/Toast';

const STATUSES = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'unavailable', label: 'Unavailable' },
  { value: 'featured', label: 'Featured' },
  { value: 'archived', label: 'Archived' },
];

function PriceInput({ product, onSave }: { product: Product; onSave: (price: number) => Promise<void> }) {
  const [value, setValue] = useState(String(product.price));
  const [saving, setSaving] = useState(false);
  const commit = async () => {
    const n = Number(value.replace(',', '.'));
    if (!Number.isFinite(n) || n < 0) return setValue(String(product.price));
    if (n === product.price) return;
    setSaving(true);
    await onSave(n).catch(() => setValue(String(product.price)));
    setSaving(false);
  };
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Base price for {pick(product.name, 'fr')}</span>
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        className={`w-[72px] rounded-lg border border-transparent bg-transparent px-2 py-1 text-end text-sm font-semibold tabular-nums hover:border-line focus:border-crema focus:bg-white focus:outline-none ${saving ? 'opacity-50' : ''}`}
      />
      <span className="ms-1 text-xs text-muted">MAD</span>
    </label>
  );
}

export function ProductsPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'all';
  const category = params.get('category') ?? '';
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search, 250);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const categories = useAsync(() => api.categories.list());
  const { data, setData, error, loading, reload } = useAsync(
    () => api.products.list({ status, category, search: debounced }),
    [status, category, debounced],
  );

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && value !== 'all') next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const patch = async (p: Product, body: Parameters<typeof api.products.patch>[1], message: string) => {
    try {
      const { product } = await api.products.patch(p._id, body);
      setData((d) => {
        if (!d) return d;
        const stillMatches =
          status === 'all' ? !product.archived
          : status === 'archived' ? product.archived
          : status === 'available' ? product.available && !product.archived
          : status === 'unavailable' ? !product.available && !product.archived
          : status === 'featured' ? product.featured && !product.archived
          : true;
        return { products: stillMatches ? d.products.map((x) => (x._id === p._id ? product : x)) : d.products.filter((x) => x._id !== p._id) };
      });
      toast(message);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Update failed', 'error');
      throw e;
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.products.remove(toDelete._id);
      setData((d) => (d ? { products: d.products.filter((x) => x._id !== toDelete._id) } : d));
      toast(`“${pick(toDelete.name, 'fr')}” deleted`);
      setToDelete(null);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const products = data?.products ?? [];

  return (
    <>
      <PageHeader
        title="Products"
        description="Edit prices inline, toggle availability when something sells out, and feature your best items."
        actions={
          <Link to="/admin/products/new" className="btn-primary">
            <Icon name="plus" size={16} />
            New product
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search products</span>
          <Icon name="search" size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search in any language…" className="input ps-9" />
        </label>
        <select
          value={category}
          onChange={(e) => setParam('category', e.target.value)}
          className="input lg:w-56"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {categories.data?.categories.map((c) => (
            <option key={c._id} value={c._id}>
              {pick(c.name, 'fr')}
            </option>
          ))}
        </select>
      </div>
      <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto" role="tablist" aria-label="Filter by status">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            role="tab"
            aria-selected={status === s.value}
            onClick={() => setParam('status', s.value)}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
              status === s.value ? 'bg-espresso text-paper' : 'text-espresso-700 hover:bg-sand'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <LoadingBlock label="Loading products…" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : products.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <Icon name="cup" size={28} className="text-muted" />
          <p className="mt-3 font-semibold">No products match these filters</p>
          <p className="mt-1 text-sm text-muted">Try another search or status, or create a new product.</p>
        </div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {products.map((p) => {
            const cat = typeof p.category === 'object' ? p.category : null;
            return (
              <li key={p._id} className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:flex-nowrap ${p.archived ? 'bg-sand/30' : ''}`}>
                <Link to={`/admin/products/${p._id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sand">
                    {p.image?.thumbUrl ? (
                      <img src={assetUrl(p.image.thumbUrl)} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <Icon name="cup" size={18} className="text-muted" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{pick(p.name, 'fr')}</span>
                      {p.featured && <Icon name="star" size={14} className="shrink-0 fill-crema text-crema" />}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {cat ? pick(cat.name, 'fr') : '—'}
                      {p.sizes.length > 0 && ` · ${p.sizes.length} sizes`}
                      {p.optionGroups.length > 0 && ` · ${p.optionGroups.length} option groups`}
                      {!p.name.ar && ' · missing AR'}
                      {!p.name.en && ' · missing EN'}
                    </span>
                  </span>
                </Link>

                <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
                  <PriceInput product={p} onSave={(price) => patch(p, { price }, 'Price updated')} />

                  {!p.archived && (
                    <button
                      type="button"
                      onClick={() => patch(p, { available: !p.available }, p.available ? 'Marked as unavailable' : 'Marked as available').catch(() => undefined)}
                      className={`min-w-[104px] rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        p.available ? 'bg-mint-light text-mint hover:bg-mint/20' : 'bg-clay/10 text-clay hover:bg-clay/20'
                      }`}
                      aria-pressed={p.available}
                      title="Toggle availability"
                    >
                      {p.available ? 'Available' : 'Unavailable'}
                    </button>
                  )}

                  <div className="flex items-center">
                    {!p.archived && (
                      <button
                        type="button"
                        onClick={() => patch(p, { featured: !p.featured }, p.featured ? 'Removed from featured' : 'Featured on the menu').catch(() => undefined)}
                        className="rounded-lg p-2 text-muted hover:bg-sand hover:text-espresso"
                        aria-label={p.featured ? 'Unfeature' : 'Feature'}
                        aria-pressed={p.featured}
                        title={p.featured ? 'Unfeature' : 'Feature'}
                      >
                        <Icon name="star" size={17} className={p.featured ? 'fill-crema text-crema' : ''} />
                      </button>
                    )}
                    <Link to={`/admin/products/${p._id}`} className="rounded-lg p-2 text-muted hover:bg-sand hover:text-espresso" aria-label="Edit" title="Edit">
                      <Icon name="edit" size={17} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => patch(p, { archived: !p.archived }, p.archived ? 'Restored to the menu' : 'Archived (hidden from menu)').catch(() => undefined)}
                      className="rounded-lg p-2 text-muted hover:bg-sand hover:text-espresso"
                      aria-label={p.archived ? 'Restore' : 'Archive'}
                      title={p.archived ? 'Restore' : 'Archive (hide without deleting)'}
                    >
                      <Icon name={p.archived ? 'restore' : 'archive'} size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(p)}
                      className="rounded-lg p-2 text-muted hover:bg-clay/10 hover:text-clay"
                      aria-label="Delete permanently"
                      title="Delete permanently"
                    >
                      <Icon name="trash" size={17} />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this product?"
        body={
          <>
            <strong className="text-espresso">{toDelete && pick(toDelete.name, 'fr')}</strong> and its photo will be permanently
            deleted. This cannot be undone. To hide it temporarily, archive it instead.
          </>
        }
        confirmLabel="Delete permanently"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
