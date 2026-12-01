import { useState } from 'react';
import { assetUrl } from '../lib/api';

type Art = 'cup' | 'small-cup' | 'glass' | 'teapot' | 'juice' | 'plate' | 'cake' | 'bean';

const CATEGORY_ART: Record<string, Art> = {
  coffee: 'cup',
  'cold-drinks': 'glass',
  'moroccan-tea': 'teapot',
  'fresh-juices': 'juice',
  'breakfast-brunch': 'plate',
  desserts: 'cake',
};

const TINTS: Record<Art, string> = {
  cup: '#E8D9C4',
  'small-cup': '#E3D2BB',
  glass: '#D9E1DA',
  teapot: '#D5E0D3',
  juice: '#F0DCC0',
  plate: '#EEE1CC',
  cake: '#EAD7CF',
  bean: '#E8D9C4',
};

function artFor(slug: string, categorySlug?: string): Art {
  if (/espresso/.test(slug) && !/iced/.test(slug)) return 'small-cup';
  return (categorySlug && CATEGORY_ART[categorySlug]) || 'bean';
}

/**
 * Illustrated, art-directed fallback used whenever a product has no photo yet,
 * so the menu always looks finished (and costs zero network requests).
 */
function Illustration({ art }: { art: Art }) {
  const ink = '#2B1D16';
  const accent = '#B9875A';
  const common = { fill: 'none', stroke: ink, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (art) {
    case 'cup':
      return (
        <g {...common}>
          <ellipse cx="60" cy="90" rx="36" ry="7" />
          <path d="M33 50h48v14a24 24 0 0 1-24 24v0a24 24 0 0 1-24-24Z" fill="#FBF7F1" />
          <ellipse cx="57" cy="50" rx="24" ry="4" fill={accent} stroke={ink} />
          <path d="M81 56h5a9 9 0 0 1 0 18h-8" />
          <path d="M50 38c-4-5 4-9 0-15M62 38c-4-5 4-9 0-15" strokeOpacity=".55" />
        </g>
      );
    case 'small-cup':
      return (
        <g {...common}>
          <ellipse cx="58" cy="86" rx="28" ry="6" />
          <path d="M40 58h34v8a17 17 0 0 1-17 17v0a17 17 0 0 1-17-17Z" fill="#FBF7F1" />
          <ellipse cx="57" cy="58" rx="17" ry="3" fill={ink} />
          <path d="M74 62h3.5a6 6 0 0 1 0 12H72" />
          <path d="M53 46c-3-4 3-7 0-12M61 46c-3-4 3-7 0-12" strokeOpacity=".55" />
        </g>
      );
    case 'glass':
      return (
        <g {...common}>
          <path d="M66 28l9-14h7" />
          <path d="M40 30h40l-5 58a5 5 0 0 1-5 4.5H50a5 5 0 0 1-5-4.5Z" fill="#FBF7F1" />
          <path d="M42.5 52h35l-3 36a5 5 0 0 1-5 4.5H50.5a5 5 0 0 1-5-4.5Z" fill={accent} fillOpacity=".55" stroke="none" />
          <rect x="49" y="40" width="11" height="11" rx="2" transform="rotate(-12 54 45)" fill="#FBF7F1" />
          <rect x="61" y="47" width="10" height="10" rx="2" transform="rotate(14 66 52)" fill="#FBF7F1" />
        </g>
      );
    case 'teapot':
      return (
        <g {...common}>
          <path d="M36 92h46" />
          <path d="M40 90c-5-16 1-34 19-36 18 2 24 20 19 36Z" fill="#FBF7F1" />
          <path d="M47 55c0-9 24-9 24 0" />
          <path d="M59 46v-3" />
          <circle cx="59" cy="40" r="3" fill={accent} />
          <path d="M78 72c7-3 11-12 18-18" />
          <path d="M41 62c-10 0-12 19 0 21" />
          <path d="M50 70l9 6 9-6" stroke={accent} />
        </g>
      );
    case 'juice':
      return (
        <g {...common}>
          <path d="M55 34l-6-20" />
          <path d="M40 36h38l-4 54H44Z" fill="#FBF7F1" />
          <path d="M41.5 50h35l-3 40H44.5Z" fill="#E0A458" fillOpacity=".75" stroke="none" />
          <circle cx="78" cy="36" r="11" fill="#F2C27B" />
          <path d="M78 25v22M67 36h22M70.5 28.5l15 15M85.5 28.5l-15 15" strokeWidth="1.2" strokeOpacity=".6" />
        </g>
      );
    case 'plate':
      return (
        <g {...common}>
          <ellipse cx="60" cy="74" rx="42" ry="16" fill="#FBF7F1" />
          <ellipse cx="60" cy="72" rx="29" ry="10" strokeOpacity=".35" />
          <path d="M46 70c-5-7 6-12 13-9 8-5 18 2 12 9 4 6-8 10-14 8-7 4-17-1-11-8Z" fill="#FFFFFF" />
          <circle cx="59" cy="69" r="4.5" fill="#E0A458" />
          <path d="M84 40v26M90 40v10a6 6 0 0 1-12 0V40" />
        </g>
      );
    case 'cake':
      return (
        <g {...common}>
          <path d="M28 80 58 48l34 14v24L28 96Z" fill="#FBF7F1" />
          <path d="M28 80l64-18M28 88l64-17" strokeOpacity=".45" />
          <path d="M28 80v16" />
          <circle cx="62" cy="47" r="5" fill="#A4502A" />
          <path d="M62 42c1-5 4-7 8-8" />
        </g>
      );
    default:
      return (
        <g transform="rotate(-28 60 60)">
          <ellipse cx="60" cy="60" rx="18" ry="27" fill={ink} />
          <path d="M60 34c-10 15 10 37 0 52" fill="none" stroke="#F4EDE2" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
  }
}

interface Props {
  image?: { url: string; thumbUrl: string };
  slug: string;
  categorySlug?: string;
  alt: string;
  variant?: 'thumb' | 'large';
  className?: string;
  eager?: boolean;
}

export function ProductVisual({ image, slug, categorySlug, alt, variant = 'thumb', className = '', eager }: Props) {
  const [failed, setFailed] = useState(false);
  const art = artFor(slug, categorySlug);

  if (image?.url && !failed) {
    const src = assetUrl(variant === 'thumb' ? image.thumbUrl || image.url : image.url);
    return (
      <img
        src={src}
        srcSet={variant === 'large' && image.thumbUrl ? `${assetUrl(image.thumbUrl)} 480w, ${assetUrl(image.url)} 1400w` : undefined}
        sizes={variant === 'large' ? '(min-width: 768px) 560px, 100vw' : undefined}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`flex h-full w-full items-center justify-center ${className}`} style={{ background: TINTS[art] }} role="img" aria-label={alt}>
      <svg viewBox="0 0 120 120" className={variant === 'large' ? 'h-3/5 w-3/5' : 'h-[78%] w-[78%]'} aria-hidden="true">
        <Illustration art={art} />
      </svg>
    </div>
  );
}
