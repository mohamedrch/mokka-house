import type { ReactNode } from 'react';
import { ProductVisual } from '../../components/ProductVisual';
import { useI18n } from '../../i18n/I18nProvider';
import { hasPriceRange, startingPrice } from '../../lib/format';
import type { Product } from '../../lib/types';

export function PriceLabel({ product, currency, className = '' }: { product: Product; currency: string; className?: string }) {
  const { t, price } = useI18n();
  const value = price(startingPrice(product), currency);
  return (
    <span className={`tabular-nums ${className}`}>{hasPriceRange(product) ? t('product.from', { price: value }) : value}</span>
  );
}

export function Badge({ children, tone = 'clay' }: { children: ReactNode; tone?: 'clay' | 'mint' | 'muted' }) {
  const styles = {
    clay: 'bg-clay/10 text-clay',
    mint: 'bg-mint-light text-mint',
    muted: 'bg-sand text-muted',
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles}`}>{children}</span>;
}

interface Props {
  product: Product;
  categorySlug?: string;
  currency: string;
  onOpen: (p: Product) => void;
}

export function ProductRow({ product, categorySlug, currency, onOpen }: Props) {
  const { t, tl } = useI18n();
  const name = tl(product.name);
  const badge = tl(product.badge);
  return (
    <li className="border-b border-line">
      <button
        type="button"
        onClick={() => onOpen(product)}
        className="group flex w-full items-start gap-4 py-5 text-start"
      >
        <div className={`min-w-0 flex-1 ${product.available ? '' : 'opacity-60'}`}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-display text-[19px] font-medium leading-snug group-hover:text-espresso-600">{name}</h3>
            {badge && <Badge>{badge}</Badge>}
          </div>
          <p className="mt-1 line-clamp-2 text-[14px] leading-relaxed text-muted">{tl(product.description)}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <PriceLabel product={product} currency={currency} className="text-[15px] font-semibold text-espresso" />
            {!product.available && <Badge tone="muted">{t('product.unavailable')}</Badge>}
          </div>
        </div>
        <div className="relative h-[88px] w-[88px] shrink-0 overflow-hidden rounded-2xl bg-sand sm:h-24 sm:w-24">
          <ProductVisual
            image={product.image}
            slug={product.slug}
            categorySlug={categorySlug}
            alt=""
            className={`transition duration-500 group-hover:scale-[1.04] ${product.available ? '' : 'grayscale'}`}
          />
        </div>
      </button>
    </li>
  );
}
