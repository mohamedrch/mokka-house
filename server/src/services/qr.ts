import QRCode from 'qrcode';
import { env, isLocalUrl } from '../config/env.js';
import { readStoredImage } from './images.js';

const INK = '#2B1D16';
const PAPER = '#F4EDE2';

/**
 * The permanent menu URL encoded in every QR code.
 * It only depends on PUBLIC_MENU_URL — never on menu content — so printed codes
 * keep working when products, prices or categories change.
 */
export function menuUrl() {
  const url = env.publicMenuUrl;
  const local = isLocalUrl(url);
  return {
    url,
    configured: env.publicMenuUrlConfigured,
    isLocal: local,
    productionReady: env.publicMenuUrlConfigured && !local && url.startsWith('https://'),
  };
}

const escapeXml = (s: string) =>
  s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);

/** Builds a compact SVG path for the QR modules (row runs merged). */
function modulesPath(text: string) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'Q' });
  const size = qr.modules.size;
  const data = qr.modules.data;
  let d = '';
  for (let r = 0; r < size; r++) {
    let c = 0;
    while (c < size) {
      if (data[r * size + c]) {
        const start = c;
        while (c < size && data[r * size + c]) c++;
        d += `M${start} ${r}h${c - start}v1h${start - c}z`;
      } else c++;
    }
  }
  return { d, size };
}

export function qrSvg(text = menuUrl().url, margin = 4): string {
  const { d, size } = modulesPath(text);
  const full = size + margin * 2;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-margin} ${-margin} ${full} ${full}" width="1024" height="1024" shape-rendering="crispEdges">
<title>QR code — ${escapeXml(text)}</title>
<rect x="${-margin}" y="${-margin}" width="${full}" height="${full}" fill="#FFFFFF"/>
<path fill="${INK}" d="${d}"/>
</svg>`;
}

export function qrPng(size: number, text = menuUrl().url): Promise<Buffer> {
  return QRCode.toBuffer(text, {
    type: 'png',
    width: size,
    margin: 4,
    errorCorrectionLevel: 'Q',
    color: { dark: `${INK}FF`, light: '#FFFFFFFF' },
  });
}

const defaultMark = (x: number, y: number, s: number) => `
<g transform="translate(${x} ${y}) scale(${s / 100})">
  <circle cx="50" cy="50" r="47" fill="none" stroke="${INK}" stroke-width="2.2"/>
  <g transform="rotate(-28 50 50)">
    <ellipse cx="50" cy="50" rx="17" ry="25" fill="${INK}"/>
    <path d="M50 26 C 40 41, 60 59, 50 74" fill="none" stroke="${PAPER}" stroke-width="3.2" stroke-linecap="round"/>
  </g>
</g>`;

/** Printable A-series poster (1240×1754 ≈ A5 @ 212dpi / A4 ratio) with logo, QR and trilingual instruction. */
export async function posterSvg(settings: { name: string; logoUrl?: string | null; city?: string | null }) {
  const { url } = menuUrl();
  const { d, size } = modulesPath(url);
  const W = 1240;
  const H = 1754;
  const qrBox = 620;
  const qrX = (W - qrBox) / 2;
  const qrY = 600;
  const scale = qrBox / size;

  let logo = defaultMark(W / 2 - 70, 150, 140);
  if (settings.logoUrl) {
    const buf = await readStoredImage(settings.logoUrl);
    if (buf) {
      logo = `<image href="data:image/webp;base64,${buf.toString('base64')}" x="${W / 2 - 90}" y="130" width="180" height="180" preserveAspectRatio="xMidYMid meet"/>`;
    }
  }

  const name = escapeXml(settings.name.toUpperCase());
  const place = escapeXml(`Specialty Coffee · ${settings.city || 'Rabat'}`.toUpperCase());
  const displayUrl = escapeXml(url.replace(/^https?:\/\//, '').replace(/\/$/, ''));
  const serif = `'Fraunces', 'Playfair Display', Georgia, 'Times New Roman', serif`;
  const sans = `'Manrope', 'Helvetica Neue', Arial, sans-serif`;
  const arabic = `'Noto Naskh Arabic', 'Noto Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>${name} — menu QR poster</title>
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<rect x="56" y="56" width="${W - 112}" height="${H - 112}" rx="10" fill="none" stroke="${INK}" stroke-opacity="0.28" stroke-width="2"/>
<rect x="72" y="72" width="${W - 144}" height="${H - 144}" rx="6" fill="none" stroke="${INK}" stroke-opacity="0.12" stroke-width="1"/>
${logo}
<text x="${W / 2}" y="418" text-anchor="middle" font-family="${serif}" font-size="86" font-weight="600" letter-spacing="10" fill="${INK}">${name}</text>
<text x="${W / 2}" y="474" text-anchor="middle" font-family="${sans}" font-size="26" font-weight="600" letter-spacing="7" fill="#8A5A3B">${place}</text>
<line x1="${W / 2 - 40}" y1="530" x2="${W / 2 + 40}" y2="530" stroke="#B9875A" stroke-width="2"/>
<rect x="${qrX - 40}" y="${qrY - 40}" width="${qrBox + 80}" height="${qrBox + 80}" rx="28" fill="#FFFFFF"/>
<g transform="translate(${qrX} ${qrY}) scale(${scale})" shape-rendering="crispEdges"><path fill="${INK}" d="${d}"/></g>
<text x="${W / 2}" y="1390" text-anchor="middle" font-family="${serif}" font-style="italic" font-size="54" fill="${INK}">Scannez pour découvrir notre menu</text>
<text x="${W / 2}" y="1456" text-anchor="middle" font-family="${sans}" font-size="32" fill="#5A3A2A">Scan to view our menu</text>
<text x="${W / 2}" y="1522" text-anchor="middle" direction="rtl" font-family="${arabic}" font-size="38" fill="#5A3A2A">امسح الرمز لتصفح قائمتنا</text>
<text x="${W / 2}" y="1626" text-anchor="middle" font-family="${sans}" font-size="24" letter-spacing="2" fill="#8A7566">${displayUrl}</text>
</svg>`;
}
