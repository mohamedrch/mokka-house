import { Link } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';
import { useAsync } from '../../hooks';
import { api, assetUrl } from '../../lib/api';
import { formatPrice, pick } from '../../lib/format';
import { ErrorBlock, LoadingBlock, PageHeader } from './components/ui';
import { useAuth } from './AuthContext';

function Stat({ label, value, icon, hint, to }: { label: string; value: number; icon: IconName; hint?: string; to?: string }) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-muted">{label}</span>
        <Icon name={icon} size={18} className="text-crema-dark" />
      </div>
      <p className="mt-3 font-display text-4xl font-medium tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  return to ? (
    <Link to={to} className="card block p-5 transition hover:border-crema">
      {body}
    </Link>
  ) : (
    <div className="card p-5">{body}</div>
  );
}

const relative = (iso?: string) => {
  if (!iso) return '';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (diff < 60) return 'just now';
  if (diff < 3600) return rtf.format(-Math.round(diff / 60), 'minute');
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
  return rtf.format(-Math.round(diff / 86400), 'day');
};

export function DashboardPage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.stats());

  return (
    <>
      <PageHeader
        title={`Bonjour, ${user?.name?.split(' ')[0] ?? 'there'}`}
        description="An overview of your menu. Every change is live on the public menu as soon as it is saved."
        actions={
          <Link to="/admin/products/new" className="btn-primary">
            <Icon name="plus" size={16} />
            New product
          </Link>
        }
      />
      {loading && !data ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : data ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Stat label="Total products" value={data.totalProducts} icon="cup" hint={`${data.featured} featured`} to="/admin/products" />
            <Stat label="Categories" value={data.totalCategories} icon="layers" hint={`${data.activeCategories} active`} to="/admin/categories" />
            <Stat label="Available" value={data.available} icon="check" hint="Shown as orderable" to="/admin/products?status=available" />
            <Stat label="Unavailable" value={data.unavailable} icon="alert" hint={`${data.archived} archived`} to="/admin/products?status=unavailable" />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-xl font-medium">Recently updated</h2>
              <ul className="mt-4 divide-y divide-line">
                {data.recent.map((p) => (
                  <li key={p._id}>
                    <Link to={`/admin/products/${p._id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sand">
                        {p.image?.thumbUrl ? <img src={assetUrl(p.image.thumbUrl)} alt="" className="h-full w-full object-cover" /> : <Icon name="cup" size={18} className="text-muted" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{pick(p.name, 'fr')}</span>
                        <span className="block truncate text-xs text-muted">
                          {p.category ? pick(p.category.name, 'fr') : 'No category'} · {relative(p.updatedAt)}
                        </span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums">{formatPrice(p.price, 'fr')}</span>
                      {p.archived ? (
                        <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold text-muted">Archived</span>
                      ) : !p.available ? (
                        <span className="rounded-full bg-clay/10 px-2 py-0.5 text-[11px] font-semibold text-clay">Off</span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card flex flex-col p-5 sm:p-6">
              <h2 className="font-display text-xl font-medium">Quick actions</h2>
              <div className="mt-4 grid gap-2">
                {[
                  { to: '/admin/products?status=unavailable', icon: 'alert' as const, label: 'Review unavailable items' },
                  { to: '/admin/categories', icon: 'layers' as const, label: 'Reorder categories' },
                  { to: '/admin/settings', icon: 'clock' as const, label: 'Edit opening hours' },
                  { to: '/admin/qr', icon: 'qr' as const, label: 'Download QR code & poster' },
                ].map((a) => (
                  <Link key={a.to} to={a.to} className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold hover:border-crema">
                    <Icon name={a.icon} size={18} className="text-crema-dark" />
                    {a.label}
                    <Icon name="chevron" size={16} className="ms-auto text-muted" />
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
