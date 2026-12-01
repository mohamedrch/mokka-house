import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { useAsync } from '../../hooks';
import { api } from '../../lib/api';
import { ErrorBlock, LoadingBlock, PageHeader, Section } from './components/ui';
import { useToast } from './components/Toast';

const SIZES = [512, 1024, 2048, 4096];

/** Renders the poster SVG to a 2480×3508 PNG (A4 at 300 dpi) in the browser. */
async function posterToPng(): Promise<Blob> {
  const res = await fetch(api.qr.posterUrl(), { credentials: 'include' });
  if (!res.ok) throw new Error('Could not load the poster');
  const svg = await res.text();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not render the poster'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 2480;
    canvas.height = 3508;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

function printPoster() {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  frame.srcdoc = `<!doctype html><html><head><style>@page{size:A4;margin:0}html,body{margin:0;height:100%}img{display:block;width:100%;height:100%;object-fit:contain}</style></head><body><img src="${api.qr.posterUrl()}"></body></html>`;
  frame.onload = () => {
    const img = frame.contentDocument?.querySelector('img');
    const go = () => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      setTimeout(() => frame.remove(), 1000);
    };
    if (img && !img.complete) img.onload = go;
    else go();
  };
  document.body.appendChild(frame);
}

export function QrPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useAsync(() => api.qr.info());
  const [size, setSize] = useState(1024);
  const [exporting, setExporting] = useState(false);

  const downloadPosterPng = async () => {
    setExporting(true);
    try {
      const blob = await posterToPng();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'mokka-house-menu-poster-A4.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setExporting(false);
    }
  };

  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;
  if (!data) return null;

  return (
    <>
      <PageHeader
        title="QR code & poster"
        description="One permanent code for your tables, counter and windows. It points to the menu address, not to its content — update products and prices freely, printed codes keep working."
      />

      {!data.productionReady && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-clay/30 bg-clay/5 p-4 text-sm" role="alert">
          <Icon name="alert" size={20} className="mt-0.5 shrink-0 text-clay" />
          <div>
            <p className="font-semibold text-clay">{data.isLocal ? 'This QR code points to a local development address' : 'Public URL not fully configured'}</p>
            <p className="mt-1 text-espresso-700">
              Codes currently encode <code className="rounded bg-white px-1">{data.url}</code>. Before printing, set <code className="rounded bg-white px-1">PUBLIC_MENU_URL</code>{' '}
              in the server environment to your deployed <strong>https://</strong> menu address and restart the server. In production, the server refuses to start with a
              local address.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Menu QR code" aside={data.productionReady ? <span className="rounded-full bg-mint-light px-2.5 py-1 text-xs font-semibold text-mint">Ready to print</span> : undefined}>
          <div className="flex flex-col items-center">
            <div className="rounded-2xl border border-line bg-white p-4">
              <img src={api.qr.svgUrl()} alt={`QR code linking to ${data.url}`} width={232} height={232} className="h-[232px] w-[232px]" />
            </div>
            <a href={data.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 break-all text-sm font-semibold text-espresso underline decoration-crema underline-offset-4">
              {data.url}
              <Icon name="external" size={14} />
            </a>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="flex gap-2">
              <label className="sr-only" htmlFor="qr-size">
                PNG size
              </label>
              <select id="qr-size" className="input !w-auto" value={size} onChange={(e) => setSize(Number(e.target.value))}>
                {SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s} × {s} px
                  </option>
                ))}
              </select>
              <a className="btn-primary flex-1 sm:flex-none" href={api.qr.pngUrl(size, true)} download>
                <Icon name="download" size={16} />
                PNG
              </a>
            </div>
            <a className="btn-secondary" href={api.qr.svgUrl(true)} download>
              <Icon name="download" size={16} />
              SVG (vector, for print shops)
            </a>
          </div>
        </Section>

        <Section title="Printable poster" description="A4 poster with your logo and a trilingual instruction.">
          <div className="flex justify-center">
            <img src={api.qr.posterUrl()} alt="Poster preview" className="w-full max-w-[260px] rounded-lg border border-line shadow-soft" />
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={printPoster}>
              <Icon name="printer" size={16} />
              Print
            </button>
            <button type="button" className="btn-secondary" onClick={downloadPosterPng} disabled={exporting}>
              <Icon name="download" size={16} />
              {exporting ? 'Exporting…' : 'PNG (A4 · 300 dpi)'}
            </button>
            <a className="btn-secondary" href={api.qr.posterUrl(true)} download>
              <Icon name="download" size={16} />
              SVG
            </a>
          </div>
        </Section>
      </div>

      <Section title="Tips for printing" description="">
        <ul className="grid gap-3 text-sm text-espresso-700 sm:grid-cols-3">
          <li>
            <strong className="block text-espresso">Size</strong>Keep the code at least 3 × 3 cm on table tents; 6 cm+ for windows.
          </li>
          <li>
            <strong className="block text-espresso">Contrast</strong>Print on light, matte paper. Avoid glossy laminate glare under café lights.
          </li>
          <li>
            <strong className="block text-espresso">Test</strong>Scan the printed proof with both an iPhone and an Android phone before printing in bulk.
          </li>
        </ul>
      </Section>
    </>
  );
}
