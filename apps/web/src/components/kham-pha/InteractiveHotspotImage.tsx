import { useEffect, useState } from 'react';
import type { VisualIllustrationItem } from '../../lib/kham-pha/schema';
import {
  DISCOVERY_PROGRESS_EVENT,
  isDiscoveryCompleted,
  markHotspot,
  readDiscoveryProgress,
} from '../../lib/kham-pha/passport';
import MathContent from '../hoc-toan/MathContent';
import { VisualSvgArt, renderVisualSvgMarkup } from './VisualSvgArt';

function triggerDownload(href: string, filename: string, revokeAfterMs?: number): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  if (revokeAfterMs !== undefined) {
    window.setTimeout(() => URL.revokeObjectURL(href), revokeAfterMs);
  }
}

function downloadVisual(item: VisualIllustrationItem, format: 'svg' | 'png'): void {
  if (item.assetUrl) {
    triggerDownload(item.assetUrl, `${item.slug}.${format}`);
    return;
  }

  const svg = renderVisualSvgMarkup(item, false);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const blobUrl = URL.createObjectURL(svgBlob);

  if (format === 'svg') {
    triggerDownload(blobUrl, `${item.slug}.svg`, 1500);
    return;
  }

  const image = new Image();
  image.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = item.width * scale;
    canvas.height = item.height * scale;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(scale, scale);
      ctx.drawImage(image, 0, 0, item.width, item.height);
      if (canvas.toBlob) {
        canvas.toBlob((pngBlob) => {
          if (pngBlob) {
            triggerDownload(URL.createObjectURL(pngBlob), `${item.slug}.png`, 1500);
          } else {
            triggerDownload(canvas.toDataURL('image/png'), `${item.slug}.png`);
          }
          URL.revokeObjectURL(blobUrl);
        }, 'image/png');
        return;
      }
      triggerDownload(canvas.toDataURL('image/png'), `${item.slug}.png`);
    }
    URL.revokeObjectURL(blobUrl);
  };
  image.onerror = () => {
    URL.revokeObjectURL(blobUrl);
  };
  image.src = blobUrl;
}

export function InteractiveHotspotImage({ item }: { item: VisualIllustrationItem }) {
  const [selected, setSelected] = useState<string | null>(item.hotspots[0]?.id ?? null);
  const [hidden, setHidden] = useState(false);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const sync = () => {
      const progress = readDiscoveryProgress();
      setSeenIds(progress.visualHotspots[item.id] ?? []);
      setCompleted(isDiscoveryCompleted(progress, 'visual', item.id));
    };
    sync();
    window.addEventListener(DISCOVERY_PROGRESS_EVENT, sync);
    return () => window.removeEventListener(DISCOVERY_PROGRESS_EVENT, sync);
  }, [item.id]);

  const hotspot = item.hotspots.find((value) => value.id === selected);

  const handleSelectHotspot = (pointId: string) => {
    setSelected(pointId);
    const updated = markHotspot(item.id, pointId, item.hotspots.length, undefined, item.grade);
    setSeenIds(updated.visualHotspots[item.id] ?? []);
    setCompleted(isDiscoveryCompleted(updated, 'visual', item.id));
  };

  return (
    <div className="panel p-4" data-grade={item.grade}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="badge badge--success">
          Đã mở {Math.min(seenIds.length, item.hotspots.length)}/{item.hotspots.length} điểm chạm
        </span>
        {completed && <span className="badge badge--accent">✓ Đã nhận thưởng +1 ⭐ · +5 xu</span>}
      </div>

      <div
        className="relative mx-auto"
        style={{ aspectRatio: `${item.width}/${item.height}`, maxWidth: item.width }}
      >
        {item.assetUrl ? (
          <img
            src={item.assetUrl}
            alt={item.alt}
            width={item.width}
            height={item.height}
            className="w-full h-full rounded-lg object-contain"
          />
        ) : (
          <VisualSvgArt item={item} hideLabels={hidden} />
        )}

        {!hidden &&
          item.hotspots.map((point, index) => {
            const isSeen = seenIds.includes(point.id);
            const isActive = selected === point.id;
            return (
              <button
                type="button"
                key={point.id}
                aria-label={point.label}
                aria-pressed={isActive}
                className="kp-hotspot-dot absolute text-white"
                style={{
                  left: `${point.xPct}%`,
                  top: `${point.yPct}%`,
                  transform: 'translate(-50%, -50%)',
                  background: isActive
                    ? '#dc2626'
                    : isSeen
                      ? '#059669'
                      : 'var(--kp-accent, #1d4ed8)',
                }}
                onClick={() => handleSelectHotspot(point.id)}
              >
                {index + 1}
              </button>
            );
          })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 items-start">
        <button
          className="btn btn-secondary kp-touch-btn"
          type="button"
          onClick={() => setHidden(!hidden)}
        >
          {hidden ? '👀 Hiện nhãn để xem' : '🙈 Ẩn nhãn để tự ôn'}
        </button>
        {item.downloadable && (
          <>
            <button
              className="btn btn-secondary kp-touch-btn"
              type="button"
              onClick={() => downloadVisual(item, 'png')}
            >
              ⬇️ Tải PNG
            </button>
            <button
              className="btn btn-secondary kp-touch-btn"
              type="button"
              onClick={() => downloadVisual(item, 'svg')}
            >
              ⬇️ Tải SVG
            </button>
          </>
        )}
      </div>

      {hotspot && (
        <div className="panel p-4 mt-4" role="region" aria-live="polite">
          <div className="font-bold text-base mb-1">{hotspot.label}</div>
          <MathContent content={hotspot.detail} className="text-sm" />
        </div>
      )}
    </div>
  );
}
