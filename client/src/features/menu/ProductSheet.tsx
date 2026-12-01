import { useId, useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { ProductVisual } from '../../components/ProductVisual';
import { Sheet } from '../../components/Sheet';
import { useI18n } from '../../i18n/I18nProvider';
import type { OptionGroup, Product } from '../../lib/types';
import { Badge } from './ProductRow';

interface Props {
  product: Product | null;
  categorySlug?: string;
  currency: string;
  onClose: () => void;
}

export function ProductSheet({ product, categorySlug, currency, onClose }: Props) {
  const titleId = useId();
  return (
    <Sheet open={Boolean(product)} onClose={onClose} labelledBy={titleId}>
      {product && (
        <ProductDetail key={product._id} product={product} categorySlug={categorySlug} currency={currency} titleId={titleId} onClose={onClose} />
      )}
    </Sheet>
  );
}

function initialSelection(groups: OptionGroup[]): Record<number, number[]> {
  return Object.fromEntries(groups.map((g, i) => [i, g.kind === 'single' && g.required && g.choices.length ? [0] : []]));
}

function ProductDetail({
  product,
  categorySlug,
  currency,
  titleId,
  onClose,
}: Required<Omit<Props, 'product' | 'categorySlug'>> & { product: Product; categorySlug?: string; titleId: string }) {
  const { t, tl, price } = useI18n();
  const [sizeIndex, setSizeIndex] = useState(0);
  const [selected, setSelected] = useState<Record<number, number[]>>(() => initialSelection(product.optionGroups));

  const total = useMemo(() => {
    const base = product.sizes.length ? product.sizes[sizeIndex]?.price ?? product.price : product.price;
    const extras = product.optionGroups.reduce(
      (sum, g, gi) => sum + (selected[gi] ?? []).reduce((s, ci) => s + (g.choices[ci]?.priceDelta ?? 0), 0),
      0,
    );
    return base + extras;
  }, [product, sizeIndex, selected]);

  const toggle = (gi: number, ci: number, group: OptionGroup) => {
    setSelected((prev) => {
      const current = prev[gi] ?? [];
      if (group.kind === 'single') {
        if (current[0] === ci) return group.required ? prev : { ...prev, [gi]: [] };
        return { ...prev, [gi]: [ci] };
      }
      return { ...prev, [gi]: current.includes(ci) ? current.filter((c) => c !== ci) : [...current, ci] };
    });
  };

  const name = tl(product.name);
  const badge = tl(product.badge);
  const ingredients = tl(product.ingredients);

  return (
    <>
      <div className="overflow-y-auto overscroll-contain">
        <div className="relative aspect-[4/3] bg-sand md:aspect-[16/10]">
          <ProductVisual image={product.image} slug={product.slug} categorySlug={categorySlug} alt={name} variant="large" eager />
          <span className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-paper/80 md:hidden" aria-hidden="true" />
          <button
            type="button"
            onClick={onClose}
            data-autofocus
            className="absolute end-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-paper/95 text-espresso shadow-soft transition hover:bg-paper"
            aria-label={t('product.close')}
          >
            <Icon name="x" size={20} />
          </button>
        </div>

        <div className="px-6 pb-6 pt-6 sm:px-8">
          {(badge || product.seasonal || !product.available) && (
            <div className="mb-3 flex flex-wrap gap-2">
              {badge && <Badge>{badge}</Badge>}
              {!product.available && <Badge tone="muted">{t('product.unavailable')}</Badge>}
            </div>
          )}
          <h2 id={titleId} className="font-display text-[28px] font-medium leading-tight sm:text-[32px]">
            {name}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-espresso-700">{tl(product.description)}</p>

          {product.sizes.length > 0 && (
            <fieldset className="mt-7">
              <legend className="kicker mb-3">{t('product.size')}</legend>
              <div className={`grid gap-2 ${product.sizes.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                {product.sizes.map((s, i) => {
                  const active = i === sizeIndex;
                  return (
                    <label
                      key={s._id ?? i}
                      className={`relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border px-2 py-3 text-center transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-crema ${
                        active ? 'border-espresso bg-espresso text-paper' : 'border-line bg-white hover:border-crema'
                      }`}
                    >
                      <input type="radio" name="size" className="sr-only" checked={active} onChange={() => setSizeIndex(i)} />
                      <span className="text-sm font-semibold leading-tight">{tl(s.label)}</span>
                      <span className={`mt-0.5 text-xs tabular-nums ${active ? 'text-paper/75' : 'text-muted'}`}>{price(s.price, currency)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {product.optionGroups.map((g, gi) => (
            <fieldset key={g._id ?? gi} className="mt-7">
              <legend className="mb-3 flex w-full items-baseline justify-between gap-3">
                <span className="kicker">{tl(g.name)}</span>
                <span className="text-xs text-muted">
                  {g.kind === 'single' ? (g.required ? t('product.required') : t('product.optional')) : t('product.optional')}
                </span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {g.choices.map((c, ci) => {
                  const active = (selected[gi] ?? []).includes(ci);
                  return (
                    <label
                      key={c._id ?? ci}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-crema ${
                        active ? 'border-espresso bg-espresso text-paper' : 'border-line bg-white text-espresso hover:border-crema'
                      }`}
                    >
                      <input
                        type={g.kind === 'single' ? 'radio' : 'checkbox'}
                        name={`group-${gi}`}
                        className="sr-only"
                        checked={active}
                        onChange={() => toggle(gi, ci, g)}
                        onClick={() => {
                          // allow un-selecting an optional single choice
                          if (g.kind === 'single' && active && !g.required) toggle(gi, ci, g);
                        }}
                      />
                      {active && <Icon name="check" size={15} />}
                      <span className="font-medium">{tl(c.label)}</span>
                      {c.priceDelta > 0 && (
                        <span className={`tabular-nums text-xs ${active ? 'text-paper/75' : 'text-muted'}`}>+{price(c.priceDelta, currency)}</span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {(ingredients || product.allergens.length > 0) && (
            <div className="mt-8 space-y-5 rounded-2xl bg-cream/70 p-5">
              {ingredients && (
                <div>
                  <h3 className="kicker">{t('product.ingredients')}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-espresso-700">{ingredients}</p>
                </div>
              )}
              {product.allergens.length > 0 && (
                <div>
                  <h3 className="kicker">{t('product.allergens')}</h3>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {product.allergens.map((a) => (
                      <li key={a} className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-medium text-espresso-700">
                        {t(`allergen.${a}` as const)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <footer className="flex items-center justify-between gap-4 border-t border-line bg-paper px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
        <div>
          <p className="kicker">{t('product.total')}</p>
          <p className="font-display text-2xl font-medium tabular-nums" aria-live="polite">
            {price(total, currency)}
          </p>
        </div>
        <p className="max-w-[55%] text-end text-xs leading-relaxed text-muted">{t('product.orderNote')}</p>
      </footer>
    </>
  );
}
