import type { DiscoveryFormat, VisualIllustrationItem } from '../../lib/kham-pha/schema';
import { VisualSvgArt } from './VisualSvgArt';

export interface DiscoveryCardData {
  id: string;
  grade: number;
  type: DiscoveryFormat;
  chapterTitle: string;
  title: string;
  summary: string;
  href: string;
  estimatedMinutes?: number;
  rewardStars?: number;
  visualItem?: VisualIllustrationItem;
}

const FORMAT_META: Record<DiscoveryFormat, { label: string; icon: string; color: string; bg: string }> = {
  visual: { label: 'Hình minh họa', icon: '🖼️', color: '#0f766e', bg: '#ecfdf5' },
  video: { label: 'Video khám phá', icon: '🎬', color: '#be123c', bg: '#fff1f2' },
  lab: { label: 'Phòng thí nghiệm', icon: '🧪', color: '#1d4ed8', bg: '#eff6ff' },
  game: { label: 'Game khám phá', icon: '🎮', color: '#7c2d12', bg: '#fff7ed' },
};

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

  return (
    <article className="kp-rich-card" data-grade={item.grade}>
      <div>
        <div className="kp-rich-card__preview">
          {item.visualItem ? (
            <VisualSvgArt item={item.visualItem} className="w-full h-full" />
          ) : (
            <svg viewBox="0 0 320 200" className="w-full h-full" role="img" aria-label={item.title}>
              <rect width="320" height="200" fill={meta.bg} />
              <circle cx="275" cy="40" r="42" fill={meta.color} fillOpacity="0.1" />
              <circle cx="48" cy="175" r="56" fill={meta.color} fillOpacity="0.08" />
              <text x="160" y="92" textAnchor="middle" fontSize="44">
                {meta.icon}
              </text>
              <text
                x="160"
                y="138"
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                fill={meta.color}
              >
                Lớp {item.grade} · {meta.label}
              </text>
            </svg>
          )}
        </div>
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
            <button
              type="button"
              className="btn btn-primary kp-touch-btn"
              onClick={onActionClick}
            >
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
