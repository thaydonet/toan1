import { useEffect, useState } from 'react';
import type { VisualIllustrationItem } from '../../lib/kham-pha/schema';
import { DiscoveryRichCard } from './DiscoveryRichCard';
import { InteractiveHotspotImage } from './InteractiveHotspotImage';

export function VisualGallery({
  visuals,
  completedIds = [],
}: {
  visuals: readonly VisualIllustrationItem[];
  completedIds?: readonly string[];
}) {
  const [lightboxItem, setLightboxItem] = useState<VisualIllustrationItem | null>(null);

  useEffect(() => {
    if (!lightboxItem) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem]);

  return (
    <>
      <div className="discoveries-grid">
        {visuals.map((item) => {
          const isDone =
            completedIds.includes(`visual:${item.id}`) || completedIds.includes(item.id);
          return (
            <div key={item.id} className="flex flex-col gap-2">
              <DiscoveryRichCard
                item={{
                  id: item.id,
                  grade: item.grade,
                  type: 'visual',
                  chapterTitle: item.chapterTitle,
                  title: item.title,
                  summary: item.summary,
                  href: `/kham-pha/hinh-minh-hoa/${item.slug}/`,
                  visualItem: item,
                  rewardStars: 1,
                }}
                completed={isDone}
                actionLabel="Mở trang chi tiết →"
              />
              <button
                type="button"
                className="btn btn-outline-light kp-touch-btn"
                onClick={() => setLightboxItem(item)}
              >
                🔍 Xem nhanh &amp; Chạm Hotspot
              </button>
            </div>
          );
        })}
      </div>

      {lightboxItem && (
        <div
          className="kp-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxItem(null);
          }}
        >
          <div className="kp-lightbox-dialog">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="m-0 text-lg font-bold">{lightboxItem.title}</h3>
              <button
                type="button"
                className="btn btn-ghost kp-touch-btn"
                onClick={() => setLightboxItem(null)}
              >
                ✕ Đóng
              </button>
            </div>
            <InteractiveHotspotImage item={lightboxItem} />
            <div className="mt-4 flex justify-end">
              <a
                className="btn btn-primary kp-touch-btn"
                href={`/kham-pha/hinh-minh-hoa/${lightboxItem.slug}/`}
              >
                Mở trang toàn màn hình →
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
