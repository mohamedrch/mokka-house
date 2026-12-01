import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n/I18nProvider';
import type { Category } from '../../lib/types';

interface Props {
  categories: Category[];
  active: string | null;
  query: string;
  onQuery: (q: string) => void;
  onJump: (slug: string) => void;
}

/** Sticky bar: horizontally scrollable category pills + expandable search. */
export function StickyNav({ categories, active, query, onQuery, onJump }: Props) {
  const { t, tl } = useI18n();
  const [searchOpen, setSearchOpen] = useState(Boolean(query));
  const navRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the active pill visible without disturbing the page's own smooth scroll.
  useEffect(() => {
    const nav = navRef.current;
    const pill = nav?.querySelector<HTMLElement>(`[data-slug="${active}"]`);
    if (!nav || !pill) return;
    const n = nav.getBoundingClientRect();
    const p = pill.getBoundingClientRect();
    const delta = p.left + p.width / 2 - (n.left + n.width / 2);
    if (Math.abs(delta) > 24) nav.scrollBy({ left: delta, behavior: 'smooth' });
  }, [active]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const closeSearch = () => {
    onQuery('');
    setSearchOpen(false);
  };

  return (
    <div className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/85">
      <div className="mx-auto flex h-[60px] max-w-5xl items-center gap-2 px-3 sm:px-6">
        {searchOpen ? (
          <div className="flex flex-1 items-center gap-2 animate-fade-in">
            <label className="relative flex-1">
              <span className="sr-only">{t('search.label')}</span>
              <Icon name="search" size={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                value={query}
                onChange={(e) => onQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && closeSearch()}
                placeholder={t('search.placeholder')}
                className="h-11 w-full rounded-full border border-line bg-paper pe-4 ps-10 text-[15px] placeholder:text-muted/70 focus:border-crema focus:outline-none focus:ring-2 focus:ring-crema/25 [&::-webkit-search-cancel-button]:hidden"
              />
            </label>
            <button
              type="button"
              onClick={closeSearch}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-espresso hover:bg-sand"
              aria-label={t('search.clear')}
            >
              <Icon name="x" size={20} />
            </button>
          </div>
        ) : (
          <>
            <nav ref={navRef} aria-label={t('nav.categories')} className="no-scrollbar -my-2 flex-1 overflow-x-auto py-2">
              <ul className="flex w-max gap-1 px-1">
                {categories.map((c) => {
                  const isActive = c.slug === active;
                  return (
                    <li key={c._id}>
                      <a
                        href={`#cat-${c.slug}`}
                        data-slug={c.slug}
                        aria-current={isActive ? 'true' : undefined}
                        onClick={(e) => {
                          e.preventDefault();
                          onJump(c.slug);
                        }}
                        className={`block whitespace-nowrap rounded-full px-4 py-2 text-[13.5px] font-semibold transition-colors ${
                          isActive ? 'bg-espresso text-paper' : 'text-espresso-700 hover:bg-sand'
                        }`}
                      >
                        {tl(c.name)}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-espresso transition hover:border-crema"
              aria-label={t('search.label')}
            >
              <Icon name="search" size={19} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
