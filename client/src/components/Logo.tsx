import { assetUrl } from '../lib/api';

/** Mokka House monogram: a coffee bean inside a fine ring. Uses the uploaded logo when one exists. */
export function Logo({ src, size = 44, className = '', alt = '' }: { src?: string; size?: number; className?: string; alt?: string }) {
  if (src) {
    return (
      <img
        src={assetUrl(src)}
        alt={alt}
        width={size}
        height={size}
        className={`object-contain ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="1" />
      <g transform="rotate(-28 50 50)">
        <ellipse cx="50" cy="50" rx="15.5" ry="23" fill="currentColor" />
        <path d="M50 28 C 41 41, 59 59, 50 72" fill="none" stroke="#F4EDE2" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}
