import type { VisualIllustrationItem } from '../../lib/kham-pha/schema';
import {
  buildPresetBodyMarkup,
  escapeXml,
  getPalette,
  type VisualArtInput,
} from './visual-presets';

export { SUPPORTED_VISUAL_PRESETS, type VisualArtInput } from './visual-presets';

export function renderVisualSvgMarkup(item: VisualIllustrationItem, hideLabels = false): string {
  const pal = getPalette(item.grade);
  const body = buildPresetBodyMarkup(item, hideLabels);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${item.width} ${item.height}" width="${item.width}" height="${item.height}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif"><rect width="100%" height="100%" fill="${pal.bg}"/><rect x="18" y="18" width="${item.width - 36}" height="${item.height - 36}" rx="18" fill="#ffffff" fill-opacity="0.72" stroke="${pal.secondary}" stroke-opacity="0.35" stroke-width="2"/>${body}</svg>`;
}

export function VisualSvgArt({
  item,
  hideLabels = false,
  className = 'w-full h-full rounded-lg',
}: {
  item: VisualArtInput & { alt?: string };
  hideLabels?: boolean;
  className?: string;
}) {
  const pal = getPalette(item.grade);
  const body = buildPresetBodyMarkup(item, hideLabels);
  return (
    <svg
      viewBox={`0 0 ${item.width} ${item.height}`}
      role="img"
      aria-label={item.alt ?? item.title}
      className={className}
    >
      <rect width={item.width} height={item.height} fill={pal.bg} />
      <rect
        x={18}
        y={18}
        width={item.width - 36}
        height={item.height - 36}
        rx={18}
        fill="#ffffff"
        fillOpacity={0.72}
        stroke={pal.secondary}
        strokeOpacity={0.35}
        strokeWidth={2}
      />
      <g dangerouslySetInnerHTML={{ __html: body }} />
    </svg>
  );
}

function formatDurationBadge(totalSeconds?: number): string {
  if (!totalSeconds || totalSeconds <= 0) return 'Video ngắn';
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VideoPosterSvg({
  grade,
  title,
  chapterTitle,
  durationSeconds,
  visualItem,
  compact = false,
  className = 'w-full h-full',
}: {
  grade: number;
  title: string;
  chapterTitle?: string;
  durationSeconds?: number;
  visualItem?: VisualArtInput;
  compact?: boolean;
  className?: string;
}) {
  const pal = getPalette(grade);
  const backdropMarkup = visualItem ? buildPresetBodyMarkup(visualItem, false) : '';
  const durationLabel = formatDurationBadge(durationSeconds);
  const safeTitle = title.length > 44 ? `${title.slice(0, 42)}…` : title;
  const safeChapter =
    chapterTitle && chapterTitle.length > 48 ? `${chapterTitle.slice(0, 46)}…` : chapterTitle;

  return (
    <svg
      viewBox="0 0 800 450"
      role="img"
      aria-label={title}
      className={className}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`kp-vid-bg-${grade}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={pal.primary} />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill={`url(#kp-vid-bg-${grade})`} />

      {backdropMarkup && (
        <g
          transform="translate(240 20) scale(0.65)"
          opacity="0.28"
          dangerouslySetInnerHTML={{ __html: backdropMarkup }}
        />
      )}

      <rect width="800" height="450" fill="#0f172a" fillOpacity={backdropMarkup ? '0.42' : '0.2'} />
      <circle cx="710" cy="70" r="110" fill={pal.accent} fillOpacity="0.16" />
      <circle cx="80" cy="400" r="130" fill={pal.secondary} fillOpacity="0.16" />

      {/* Badge lớp */}
      <rect x="34" y="28" width="132" height="38" rx="19" fill="#ffffff" fillOpacity="0.18" />
      <text
        x="100"
        y="53"
        textAnchor="middle"
        fontSize="18"
        fontWeight="800"
        fill="#ffffff"
      >{`Lớp ${grade}`}</text>

      {/* Duration pill */}
      <rect x="650" y="28" width="116" height="38" rx="19" fill="#0f172a" fillOpacity="0.72" />
      <text
        x="708"
        y="53"
        textAnchor="middle"
        fontSize="18"
        fontWeight="800"
        fill="#fbbf24"
      >
        {escapeXml(durationLabel)}
      </text>

      {/* Play circle center */}
      {compact && (
        <>
          <circle cx="400" cy="195" r="48" fill={pal.accent} />
          <polygon points="388,172 388,218 426,195" fill="#ffffff" />
          <text
            x="400"
            y="296"
            textAnchor="middle"
            fontSize="26"
            fontWeight="800"
            fill="#ffffff"
          >
            {safeTitle}
          </text>
          {safeChapter && (
            <text
              x="400"
              y="336"
              textAnchor="middle"
              fontSize="17"
              fontWeight="600"
              fill="#e2e8f0"
            >
              {safeChapter}
            </text>
          )}
        </>
      )}
    </svg>
  );
}
