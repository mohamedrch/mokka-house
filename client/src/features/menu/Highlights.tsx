import { ProductVisual } from '../../components/ProductVisual';
import { useI18n } from '../../i18n/I18nProvider';
import type { Product } from '../../lib/types';
import { Badge, PriceLabel } from './ProductRow';

interface Props {
  products: Product[];
  categorySlugOf: (p: Product) => string | undefined;
  currency: string;
  onOpen: (p: Product) => void;
}

/** Horizontal, snap-scrolling rail of featured products. */
export function FeaturedRail({ products, categorySlugOf, currency, onOpen }: Props) {
  const { t, tl } = useI18n();
  if (!products.length) return null;
  return (
    <section aria-labelledby="featured-title" className="pt-10">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <p className="kicker">{t('featured.kicker')}</p>
        <h2 id="featured-title" className="mt-1.5 font-display text-[28px] font-medium leading-tight sm:text-4xl">
          {t('featured.title')}
        </h2>
      </div>
      <ul className="no-scrollbar mx-auto mt-5 flex max-w-5xl snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 sm:scroll-px-8 sm:px-8">
        {products.map((p, i) => (
          <li key={p._id} className="w-[64%] shrink-0 snap-start min-[480px]:w-[44%] sm:w-[232px]">
            <button type="button" onClick={() => onOpen(p)} className="group block w-full text-start">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-sand">
                <ProductVisual
                  image={p.image}
                  slug={p.slug}
                  categorySlug={categorySlugOf(p)}
                  alt=""
                  variant="large"
                  eager={i < 2}
                  className="transition duration-700 group-hover:scale-[1.04]"
                />
                {tl(p.badge) && (
                  <span className="absolute start-3 top-3 rounded-full bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-clay shadow-soft">
                    {tl(p.badge)}
                  </span>
                )}
              </div>
              <h3 className="mt-3 font-display text-lg font-medium leading-snug">{tl(p.name)}</h3>
              <PriceLabel product={p} currency={currency} className="mt-0.5 block text-sm font-semibold text-muted" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Dark editorial block for seasonal specials. */
export function SeasonalBlock({ products, categorySlugOf, currency, onOpen }: Props) {
  const { t, tl } = useI18n();
  if (!products.length) return null;
  return (
    <section aria-labelledby="seasonal-title" className="mt-12 bg-espresso text-paper">
      <div className="mx-auto grid max-w-5xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-[1fr_1.4fr] md:py-16">
        <div>
          <p className="kicker !text-crema-light">{t('seasonal.kicker')}</p>
          <h2 id="seasonal-title" className="mt-2 font-display text-[34px] font-medium italic leading-tight sm:text-5xl">
            {t('seasonal.title')}
          </h2>
          <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-paper/70">{t('seasonal.body')}</p>
        </div>
        <ul className="divide-y divide-paper/15">
          {products.map((p) => (
            <li key={p._id}>
              <button type="button" onClick={() => onOpen(p)} className="group flex w-full items-center gap-4 py-4 text-start">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-espresso-700">
                  <ProductVisual image={p.image} slug={p.slug} categorySlug={categorySlugOf(p)} alt="" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg font-medium leading-snug group-hover:text-crema-light">{tl(p.name)}</h3>
                  <p className="line-clamp-1 text-sm text-paper/60">{tl(p.description)}</p>
                </div>
                <div className="shrink-0 text-end">
                  <PriceLabel product={p} currency={currency} className="text-sm font-semibold" />
                  {!p.available && (
                    <span className="mt-1 block">
                      <Badge tone="muted">{t('product.unavailable')}</Badge>
                    </span>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
