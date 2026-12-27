import { useEffect, useState } from 'react';
import type { VisualIllustrationItem } from '../../lib/kham-pha/schema';
import {
  DISCOVERY_PROGRESS_EVENT,
  isDiscoveryCompleted,
  markHotspot,
  markSelfQuizCompleted,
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
  const [quizMode, setQuizMode] = useState(false);
  const [revealedInQuiz, setRevealedInQuiz] = useState<string[]>([]);
  const [presenterOpen, setPresenterOpen] = useState(false);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);
  const [selfQuizDone, setSelfQuizDone] = useState(false);

  useEffect(() => {
    const sync = () => {
      const progress = readDiscoveryProgress();
      setSeenIds(progress.visualHotspots[item.id] ?? []);
      setCompleted(isDiscoveryCompleted(progress, 'visual', item.id));
      setSelfQuizDone(progress.completed.includes(`selfquiz:${item.id}`));
    };
    sync();
    window.addEventListener(DISCOVERY_PROGRESS_EVENT, sync);
    return () => window.removeEventListener(DISCOVERY_PROGRESS_EVENT, sync);
  }, [item.id]);

  useEffect(() => {
    if (!presenterOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresenterOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presenterOpen]);

  const hotspot = item.hotspots.find((value) => value.id === selected);
  const allQuizRevealed =
    quizMode && item.hotspots.length > 0 && revealedInQuiz.length >= item.hotspots.length;

  const handleSelectHotspot = (pointId: string) => {
    setSelected(pointId);
    const updated = markHotspot(item.id, pointId, item.hotspots.length, undefined, item.grade);
    setSeenIds(updated.visualHotspots[item.id] ?? []);
    setCompleted(isDiscoveryCompleted(updated, 'visual', item.id));

    if (quizMode && !revealedInQuiz.includes(pointId)) {
      const next = [...revealedInQuiz, pointId];
      setRevealedInQuiz(next);
      if (next.length >= item.hotspots.length) {
        markSelfQuizCompleted(item.id, item.grade);
        setSelfQuizDone(true);
      }
    }
  };

  const toggleQuizMode = () => {
    if (!quizMode) {
      setQuizMode(true);
      setRevealedInQuiz([]);
      setSelected(null);
    } else {
      setQuizMode(false);
      setSelected(item.hotspots[0]?.id ?? null);
    }
  };

  const renderStage = (large = false) => (
    <div
      className="relative mx-auto"
      style={{
        aspectRatio: `${item.width}/${item.height}`,
        maxWidth: large ? 'min(1100px, 100%)' : item.width,
        width: '100%',
      }}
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
        <VisualSvgArt item={item} hideLabels={quizMode} />
      )}

      {item.hotspots.map((point, index) => {
        const isSeen = seenIds.includes(point.id);
        const isRevealed = revealedInQuiz.includes(point.id);
        const isActive = selected === point.id;

        const buttonClass = quizMode
          ? isRevealed
            ? 'kp-hotspot-dot kp-hotspot-dot--revealed absolute text-white'
            : 'kp-hotspot-dot kp-hotspot-dot--quiz absolute text-white'
          : 'kp-hotspot-dot absolute text-white';

        const bg = isActive
          ? '#dc2626'
          : quizMode
            ? isRevealed
              ? '#059669'
              : '#7c3aed'
            : isSeen
              ? '#059669'
              : 'var(--kp-accent, #1d4ed8)';

        const symbol = quizMode ? (isRevealed ? '✓' : '?') : String(index + 1);

        return (
          <button
            type="button"
            key={point.id}
            aria-label={quizMode && !isRevealed ? `Mở đáp án điểm ${index + 1}` : point.label}
            aria-pressed={isActive}
            className={buttonClass}
            style={{
              left: `${point.xPct}%`,
              top: `${point.yPct}%`,
              transform: 'translate(-50%, -50%)',
              background: bg,
            }}
            onClick={() => handleSelectHotspot(point.id)}
          >
            {symbol}
          </button>
        );
      })}
    </div>
  );

  const renderDetailBox = (large = false) => {
    if (quizMode && !hotspot) {
      return (
        <div className="panel p-4 mt-4 kp-quiz-hint" role="region" aria-live="polite">
          <div className={`font-bold ${large ? 'text-lg' : 'text-base'}`}>
            🙈 Chế độ Tự ôn Flashcard ({revealedInQuiz.length}/{item.hotspots.length})
          </div>
          <p className={`mb-0 mt-1 text-muted ${large ? 'text-base' : 'text-sm'}`}>
            Hãy tự nhẩm tên gọi và công thức trước, rồi bấm vào từng dấu <strong>?</strong> trên
            hình để lật mở đáp án!
          </p>
        </div>
      );
    }

    if (!hotspot) return null;

    return (
      <div className="panel p-4 mt-4" role="region" aria-live="polite">
        <div className={`font-bold mb-1 ${large ? 'text-xl' : 'text-base'}`}>
          {quizMode && revealedInQuiz.includes(hotspot.id) ? '✅ Đáp án: ' : ''}
          {hotspot.label}
        </div>
        <MathContent content={hotspot.detail} className={large ? 'text-base' : 'text-sm'} />
      </div>
    );
  };

  return (
    <>
      <div className="panel p-4" data-grade={item.grade}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge--success">
              {quizMode
                ? `Tự ôn: ${revealedInQuiz.length}/${item.hotspots.length} điểm đã lật`
                : `Đã mở ${Math.min(seenIds.length, item.hotspots.length)}/${item.hotspots.length} điểm chạm`}
            </span>
            {completed && <span className="badge badge--accent">✓ Khám phá (+1 ⭐)</span>}
            {selfQuizDone && (
              <span className="badge badge--accent">✓ Tự ôn xuất sắc (+1 ⭐ · +5 xu)</span>
            )}
          </div>
          {allQuizRevealed && (
            <span className="text-sm font-bold text-green-700">
              🎉 Bạn đã lật mở hết các điểm tự ôn!
            </span>
          )}
        </div>

        {renderStage(false)}

        <div className="mt-4 flex flex-wrap gap-2 items-center">
          <button
            className={
              quizMode ? 'btn btn-accent kp-touch-btn' : 'btn btn-secondary kp-touch-btn'
            }
            type="button"
            onClick={toggleQuizMode}
          >
            {quizMode ? '👀 Hiện nhãn để xem' : '🙈 Ẩn nhãn để tự ôn'}
          </button>
          <button
            className="btn btn-secondary kp-touch-btn"
            type="button"
            onClick={() => setPresenterOpen(true)}
          >
            ⛶ Chiếu toàn màn hình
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

        {renderDetailBox(false)}
      </div>

      {presenterOpen && (
        <div
          className="kp-presenter-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Trình chiếu: ${item.title}`}
          data-grade={item.grade}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPresenterOpen(false);
          }}
        >
          <div className="kp-presenter-dialog">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <span className="badge badge--success">
                  Chế độ chiếu lớp học · Lớp {item.grade}
                </span>
                <h3 className="m-0 mt-1 text-lg sm:text-xl font-extrabold">{item.title}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={
                    quizMode ? 'btn btn-accent kp-touch-btn' : 'btn btn-secondary kp-touch-btn'
                  }
                  onClick={toggleQuizMode}
                >
                  {quizMode ? '👀 Hiện nhãn' : '🙈 Tự ôn'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost kp-touch-btn"
                  onClick={() => setPresenterOpen(false)}
                >
                  ✕ Thoát chiếu
                </button>
              </div>
            </div>
            {renderStage(true)}
            {renderDetailBox(true)}
          </div>
        </div>
      )}
    </>
  );
}
