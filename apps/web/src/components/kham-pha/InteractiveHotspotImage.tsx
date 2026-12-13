import { useState } from 'react';
import type { VisualIllustrationItem } from '../../lib/kham-pha/schema';
import { markHotspot } from '../../lib/kham-pha/passport';

function buildSvg(item: VisualIllustrationItem): string {
  const escape = (value: string) => value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character] ?? character);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${item.width} ${item.height}" width="${item.width}" height="${item.height}"><rect width="100%" height="100%" fill="#eef2ff"/><text x="50%" y="48%" text-anchor="middle" font-family="sans-serif" font-size="32" fill="#172554">${escape(item.title)}</text><text x="50%" y="58%" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#334155">SVG tương tác · ${escape(item.svgPreset ?? 'infographic')}</text></svg>`;
}

function downloadVisual(item: VisualIllustrationItem, format: 'svg' | 'png'): void {
  const svg = buildSvg(item);
  if (format === 'svg') {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = `${item.slug}.svg`; link.click(); URL.revokeObjectURL(url);
    return;
  }
  const image = new Image();
  image.onload = () => { const canvas = document.createElement('canvas'); canvas.width = item.width; canvas.height = item.height; canvas.getContext('2d')?.drawImage(image, 0, 0); const link = document.createElement('a'); link.download = `${item.slug}.png`; link.href = canvas.toDataURL('image/png'); link.click(); URL.revokeObjectURL(image.src); };
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function InteractiveHotspotImage({ item }: { item: VisualIllustrationItem }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const hotspot = item.hotspots.find((value) => value.id === selected);
  return <div className="panel p-4">
    <div className="relative mx-auto" style={{ aspectRatio: `${item.width}/${item.height}`, maxWidth: item.width }}>
      <svg viewBox={`0 0 ${item.width} ${item.height}`} role="img" aria-label={item.alt} className="w-full h-full rounded-lg bg-surface-soft">
        <rect width={item.width} height={item.height} fill="currentColor" opacity=".06" /><text x="50%" y="48%" textAnchor="middle" fill="currentColor" fontSize="32">{item.title}</text><text x="50%" y="58%" textAnchor="middle" fill="currentColor" fontSize="20">SVG tương tác · {item.svgPreset ?? 'infographic'}</text>
      </svg>
      {!hidden && item.hotspots.map((point, index) => <button type="button" key={point.id} aria-label={point.label} className="absolute rounded-full bg-accent text-white font-bold" style={{ left: `${point.xPct}%`, top: `${point.yPct}%`, transform: 'translate(-50%, -50%)', minWidth: 44, minHeight: 44 }} onClick={() => { setSelected(point.id); markHotspot(item.id, point.id, item.hotspots.length); }}>{index + 1}</button>)}
    </div>
    <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-outline-light" type="button" onClick={() => setHidden(!hidden)}>{hidden ? '👀 Hiện nhãn' : '🙈 Ẩn nhãn'}</button>{item.downloadable && <><button className="btn btn-outline-light" type="button" onClick={() => downloadVisual(item, 'png')}>⬇️ Tải PNG</button><button className="btn btn-outline-light" type="button" onClick={() => downloadVisual(item, 'svg')}>⬇️ Tải SVG</button></>}{hotspot && <div className="panel p-3 flex-1"><strong>{hotspot.label}</strong><p className="mb-0">{hotspot.detail}</p></div>}</div>
  </div>;
}
