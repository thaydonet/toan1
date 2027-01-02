import type { DiscoveryFormat, VisualIllustrationItem } from '../../lib/kham-pha/schema';
import { VideoPosterSvg, VisualSvgArt, type VisualArtInput } from './VisualSvgArt';

export type DiscoveryVisualPreview = VisualArtInput & {
  alt?: string;
  assetUrl?: string;
};

export interface DiscoveryCardData {
  id: string;
  grade: number;
  type: DiscoveryFormat;
  chapterTitle: string;
  title: string;
  summary: string;
  href: string;
  estimatedMinutes?: number;
  durationSeconds?: number;
  rewardStars?: number;
  visualItem?: VisualIllustrationItem;
  visualPreview?: DiscoveryVisualPreview;
}

const FORMAT_META: Record<
  DiscoveryFormat,
  { label: string; icon: string; color: string; bg: string }
> = {
  visual: { label: 'Hình minh họa', icon: '🖼️', color: '#0f766e', bg: '#ecfdf5' },
  video: { label: 'Video khám phá', icon: '🎬', color: '#be123c', bg: '#fff1f2' },
  lab: { label: 'Phòng thí nghiệm', icon: '🧪', color: '#1d4ed8', bg: '#eff6ff' },
  game: { label: 'Game khám phá', icon: '🎮', color: '#7c2d12', bg: '#fff7ed' },
};

function getGradeAccent(grade: number): { primary: string; soft: string; accent: string } {
  if (grade <= 5) return { primary: '#0f766e', soft: '#ecfdf5', accent: '#f59e0b' };
  if (grade <= 9) return { primary: '#1d4ed8', soft: '#eff6ff', accent: '#ef4444' };
  return { primary: '#6d28d9', soft: '#f5f3ff', accent: '#ec4899' };
}

export function DiscoveryRichCard({
  item,
  completed = false,
  actionLabel = 'Khám phá →',
  onActionClick,
}: {
  item: DiscoveryCardData;
  completed?: boolean;
  actionLabel?: string;
  onActionClick?: () => void;
}) {
  const meta = FORMAT_META[item.type];
  const palette = getGradeAccent(item.grade);
  const preview = item.visualPreview ?? item.visualItem;

  const renderPreview = () => {
    if (item.type === 'visual' && preview) {
      return <VisualSvgArt item={preview} className="w-full h-full" />;
    }

    if (item.type === 'video') {
      return (
        <VideoPosterSvg
          grade={item.grade}
          title={item.title}
          chapterTitle={item.chapterTitle}
          durationSeconds={
            item.durationSeconds ?? (item.estimatedMinutes ? item.estimatedMinutes * 60 : undefined)
          }
          visualItem={preview}
          compact={true}
          className="w-full h-full"
        />
      );
    }

    return (
      <svg viewBox="0 0 320 200" className="w-full h-full" role="img" aria-label={item.title}>
        <defs>
          <linearGradient id={`kp-card-${item.type}-${item.grade}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.soft} />
            <stop offset="100%" stopColor={meta.bg} />
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill={`url(#kp-card-${item.type}-${item.grade})`} />
        <g stroke={palette.primary} strokeOpacity="0.08" strokeWidth="1">
          <line x1="0" y1="50" x2="320" y2="50" />
          <line x1="0" y1="100" x2="320" y2="100" />
          <line x1="0" y1="150" x2="320" y2="150" />
          <line x1="80" y1="0" x2="80" y2="200" />
          <line x1="160" y1="0" x2="160" y2="200" />
          <line x1="240" y1="0" x2="240" y2="200" />
        </g>
        {item.type === 'lab' ? (
          <path
            d="M 24 148 Q 110 40 165 110 T 296 58"
            fill="none"
            stroke={palette.primary}
            strokeOpacity="0.26"
            strokeWidth="4"
          />
        ) : (
          <>
            <polygon points="255,34 295,88 228,96" fill={palette.accent} fillOpacity="0.16" />
            <rect
              x="28"
              y="128"
              width="52"
              height="44"
              rx="10"
              transform="rotate(-12 54 150)"
              fill={palette.primary}
              fillOpacity="0.14"
            />
          </>
        )}
        <circle
          cx="160"
          cy="84"
          r="38"
          fill="#ffffff"
          stroke={palette.primary}
          strokeOpacity="0.22"
          strokeWidth="2"
        />
        <text x="160" y="96" textAnchor="middle" fontSize="36">
          {meta.icon}
        </text>
        <text
          x="160"
          y="152"
          textAnchor="middle"
          fontSize="13.5"
          fontWeight="800"
          fill={palette.primary}
        >
          {`Lớp ${item.grade} · ${meta.label}`}
        </text>
      </svg>
    );
  };

  return (
    <article className="kp-rich-card" data-grade={item.grade}>
      <div>
        <div className="kp-rich-card__preview">{renderPreview()}</div>
      </div>

      <div className="kp-rich-card__body">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="badge badge--success">
              Lớp {item.grade} · {meta.icon} {meta.label}
            </span>
            {completed && <span className="badge badge--accent">✓ Đã khám phá</span>}
          </div>
          <h3 className="discovery-card__title">{item.title}</h3>
          <p className="discovery-card__summary">{item.summary}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <span className="text-xs text-muted">
            {item.estimatedMinutes ? `~${item.estimatedMinutes} phút` : item.chapterTitle}
            {item.rewardStars ? ` · +${item.rewardStars} ⭐` : ''}
          </span>
          {onActionClick ? (
            <button type="button" className="btn btn-primary kp-touch-btn" onClick={onActionClick}>
              {actionLabel}
            </button>
          ) : (
            <a className="portal-card__cta kp-touch-btn" href={item.href}>
              {actionLabel}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
