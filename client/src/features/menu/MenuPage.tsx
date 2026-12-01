import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Logo } from '../../components/Logo';
import { useDebounced, useScrollSpy } from '../../hooks';
import { useI18n } from '../../i18n/I18nProvider';
import { normalize } from '../../lib/format';
import type { Category, MenuData, Product } from '../../lib/types';
import { FeaturedRail, SeasonalBlock } from './Highlights';
import { InfoSheet } from './InfoSheet';
import { Masthead, Ornament } from './Masthead';
import { ProductRow } from './ProductRow';
import { ProductSheet } from './ProductSheet';
import { StickyNav } from './StickyNav';
import { useMenu } from './useMenu';

export default function MenuPage() {
  const { data, error, loading, reload } = useMenu();
  const { t } = useI18n();

  if (!data) {
    if (error && !loading) {
      return (
        <main className="flex min-h-screen items-center justify-center px-6">
          <div className="max-w-sm text-center">
            <Logo size={52} className="mx-auto text-espresso" />
            <h1 className="mt-6 font-display text-2xl font-medium">{t('state.errorTitle')}</h1>
            <p className="mt-2 text-sm text-muted">{t('state.errorBody')}</p>
            <button type="button" onClick={reload} className="btn-primary mt-6">
              {t('state.retry')}
            </button>
          </div>
        </main>
      );
    }
    return <MenuSkeleton />;
  }
  return <Menu data={data} offline={Boolean(error)} />;
}

function Menu({ data, offline }: { data: MenuData; offline: boolean }) {
  const { settings, categories, products } = data;
  const { t, tl, lang, setLang, hasPreference } = useI18n();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);
  const q = normalize(useDebounced(query));

  // Default language comes from the business settings unless the visitor picked one.
  useEffect(() => {
    if (!settings.languages.includes(lang)) setLang(settings.defaultLanguage, false);
    else if (!hasPreference && lang !== settings.defaultLanguage) setLang(settings.defaultLanguage, false);
  }, [settings.defaultLanguage, settings.languages.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.title = `${settings.name} — ${t('nav.menu')}`;
  }, [settings.name, t]);

  const categoryById = useMemo(() => new Map(categories.map((c) => [c._id, c])), [categories]);
  const categoryOf = useCallback(
    (p: Product): Category | undefined => categoryById.get(typeof p.category === 'string' ? p.category : p.category._id),
    [categoryById],
  );
  const categorySlugOf = useCallback((p: Product) => categoryOf(p)?.slug, [categoryOf]);

  const grouped = useMemo(
    () =>
      categories
        .map((c) => ({ category: c, items: products.filter((p) => categoryOf(p)?._id === c._id) }))
        .filter((g) => g.items.length > 0),
    [categories, products, categoryOf],
  );

  const results = useMemo(() => {
    if (!q) return null;
    return products.filter((p) => {
      const hay = normalize(
        [p.name.fr, p.name.en, p.name.ar, p.description[lang], p.ingredients[lang], tl(categoryOf(p)?.name)].join(' '),
      );
      return q.split(/\s+/).every((word) => hay.includes(word));
    });
  }, [q, products, lang, tl, categoryOf]);

  const sectionIds = useMemo(() => grouped.map((g) => `cat-${g.category.slug}`), [grouped]);
  const activeId = useScrollSpy(results ? [] : sectionIds, 90);
  const activeSlug = activeId?.replace(/^cat-/, '') ?? null;

  const openSlug = params.get('p');
  const openProduct = openSlug ? products.find((p) => p.slug === openSlug) ?? null : null;
  const openProductFn = useCallback(
    (p: Product) => {
      const next = new URLSearchParams(params);
      next.set('p', p.slug);
      setParams(next, { replace: false });
    },
    [params, setParams],
  );
  const closeProduct = useCallback(() => {
    const next = new URLSearchParams(params);
    next.delete('p');
    setParams(next, { replace: true });
  }, [params, setParams]);

  const jumpTo = useCallback((slug: string) => {
    document.getElementById(`cat-${slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const featured = products.filter((p) => p.featured);
  const seasonal = products.filter((p) => p.seasonal);

  return (
    <>
      <a href="#menu" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-espresso focus:px-4 focus:py-2 focus:text-paper">
        {t('nav.menu')}
      </a>
      {offline && (
        <p role="status" className="bg-espresso px-5 py-2 text-center text-xs text-paper">
          {t('state.offline')}
        </p>
      )}
      <Masthead settings={settings} onOpenInfo={() => setInfoOpen(true)} />
      <StickyNav categories={grouped.map((g) => g.category)} active={activeSlug} query={query} onQuery={setQuery} onJump={jumpTo} />

      <main id="menu" className="pb-8">
        {results ? (
          <section className="mx-auto max-w-5xl px-5 pt-6 sm:px-8" aria-live="polite">
            {results.length ? (
              <>
                <p className="text-sm text-muted">{t('search.results', { count: results.length, query: query.trim() })}</p>
                <ul className="mt-2 lg:grid lg:grid-cols-2 lg:gap-x-12">
                  {results.map((p) => (
                    <ProductRow key={p._id} product={p} categorySlug={categorySlugOf(p)} currency={settings.currency} onOpen={openProductFn} />
                  ))}
                </ul>
              </>
            ) : (
              <div className="py-16 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sand text-muted">
                  <Icon name="search" size={24} />
                </span>
                <h2 className="mt-5 font-display text-xl font-medium">{t('search.emptyTitle', { query: query.trim() })}</h2>
                <p className="mx-auto mt-2 max-w-xs text-sm text-muted">{t('search.emptyBody')}</p>
                <button type="button" className="btn-secondary mt-6" onClick={() => setQuery('')}>
                  {t('search.clear')}
                </button>
              </div>
            )}
          </section>
        ) : (
          <>
            <FeaturedRail products={featured} categorySlugOf={categorySlugOf} currency={settings.currency} onOpen={openProductFn} />
            <SeasonalBlock products={seasonal} categorySlugOf={categorySlugOf} currency={settings.currency} onOpen={openProductFn} />

            <div className="mx-auto max-w-5xl px-5 sm:px-8">
              {grouped.map(({ category, items }, index) => (
                <section key={category._id} id={`cat-${category.slug}`} aria-labelledby={`h-${category.slug}`} className="scroll-mt-[64px] pt-12">
                  <header className="flex items-baseline gap-4 border-b border-espresso pb-3">
                    <span className="font-display text-sm tabular-nums text-crema-dark" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h2 id={`h-${category.slug}`} className="font-display text-[30px] font-medium leading-tight sm:text-4xl">
                      {tl(category.name)}
                    </h2>
                  </header>
                  {tl(category.description) && <p className="mt-3 text-sm text-muted">{tl(category.description)}</p>}
                  <ul className="mt-1 lg:grid lg:grid-cols-2 lg:gap-x-12">
                    {items.map((p) => (
                      <ProductRow key={p._id} product={p} categorySlug={category.slug} currency={settings.currency} onOpen={openProductFn} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )}
      </main>

      <MenuFooter data={data} onOpenInfo={() => setInfoOpen(true)} />

      <ProductSheet product={openProduct} categorySlug={openProduct ? categorySlugOf(openProduct) : undefined} currency={settings.currency} onClose={closeProduct} />
      <InfoSheet open={infoOpen} onClose={() => setInfoOpen(false)} settings={settings} />
    </>
  );
}

function MenuFooter({ data, onOpenInfo }: { data: MenuData; onOpenInfo: () => void }) {
  const { t, tl } = useI18n();
  const { settings } = data;
  return (
    <footer className="mx-auto max-w-5xl px-5 pb-12 pt-6 sm:px-8">
      <Ornament />
      <div className="mt-10 flex flex-col items-center text-center">
        <Logo src={settings.logoUrl} size={46} className="text-espresso" alt="" />
        <p className="mt-4 font-display text-2xl font-medium">{settings.name}</p>
        <p className="mt-1 text-sm text-muted">
          {tl(settings.address)}, {settings.city}
        </p>
        <button type="button" onClick={onOpenInfo} className="btn-secondary mt-5">
          <Icon name="clock" size={16} />
          {t('info.button')}
        </button>
        <div className="mt-8 max-w-sm space-y-1.5 text-xs leading-relaxed text-muted">
          <p>{t('footer.prices')}</p>
          <p>{t('footer.allergens')}</p>
          <p className="pt-3 italic opacity-80">{t('footer.demo')}</p>
        </div>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="mt-8 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-espresso-700 hover:text-espresso"
        >
          <Icon name="arrowUp" size={14} />
          {t('nav.top')}
        </button>
      </div>
    </footer>
  );
}

function MenuSkeleton() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-5xl px-5 pt-5 sm:px-8" aria-busy="true">
      <span className="sr-only" role="status">
        {t('state.loading')}
      </span>
      <div className="flex items-center justify-between">
        <div className="skeleton h-10 w-10 rounded-full" />
        <div className="skeleton h-8 w-28 rounded-full" />
      </div>
      <div className="skeleton mt-10 h-3 w-40" />
      <div className="skeleton mt-4 h-12 w-64" />
      <div className="skeleton mt-4 h-4 w-full max-w-md" />
      <div className="skeleton mt-2 h-4 w-3/4 max-w-sm" />
      <div className="mt-8 flex gap-2">
        {[80, 110, 96, 120].map((w) => (
          <div key={w} className="skeleton h-9 rounded-full" style={{ width: w }} />
        ))}
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-4 border-b border-line py-5">
          <div className="flex-1 space-y-2">
            <div className="skeleton h-5 w-1/2" />
            <div className="skeleton h-3.5 w-full" />
            <div className="skeleton h-3.5 w-2/3" />
          </div>
          <div className="skeleton h-[88px] w-[88px] rounded-2xl" />
        </div>
      ))}
    </div>
  );
}
