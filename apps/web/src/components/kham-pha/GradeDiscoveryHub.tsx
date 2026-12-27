import { useEffect, useMemo, useState } from 'react';
import type { DiscoveryFormat, GradeDiscoveryCatalog } from '../../lib/kham-pha/schema';
import { getGradeGameRoutes } from '../../lib/kham-pha/grade-games';
import type { GradeManipulativeEntry } from '../../lib/kham-pha/manipulatives';
import {
  DISCOVERY_PROGRESS_EVENT,
  completeDiscoveryFormat,
  getGradeFormatStatus,
  isDiscoveryCompleted,
  readDiscoveryProgress,
  writeLastVisitedGrade,
  type DiscoveryProgress,
} from '../../lib/kham-pha/passport';
import { useDiscoveryCloudSync } from '../../lib/kham-pha/passport-sync';
import ManipulativeHost from '../hoc-toan/manipulatives/ManipulativeHost';
import '../hoc-toan/hoc-toan-h1.css';
import { DiscoveryRichCard, type DiscoveryCardData } from './DiscoveryRichCard';
import { VisualGallery } from './VisualGallery';

export interface GradeLabMeta {
  id: string;
  title: string;
  summary: string;
  href: string;
  estimatedMinutes?: number;
}

type HubTab = 'chapters' | 'visual' | 'video' | 'lab' | 'game';

const TAB_LABELS: Record<HubTab, string> = {
  chapters: '📚 Theo chủ đề SGK',
  visual: '🖼️ Hình minh họa',
  video: '🎬 Video',
  lab: '🧪 Mô phỏng & Học cụ',
  game: '🎮 Games',
};

const FORMAT_LABELS: Record<DiscoveryFormat, string> = {
  visual: '🖼️ Hình',
  video: '🎬 Video',
  lab: '🧪 Lab',
  game: '🎮 Game',
};

export function GradeDiscoveryHub({
  catalog,
  labs,
  manipulatives = [],
}: {
  catalog: GradeDiscoveryCatalog;
  labs: readonly GradeLabMeta[];
  manipulatives?: readonly GradeManipulativeEntry[];
}) {
  const [tab, setTab] = useState<HubTab>('chapters');
  const [activeManipIdx, setActiveManipIdx] = useState<number | null>(
    manipulatives.length > 0 ? 0 : null,
  );
  const [progress, setProgress] = useState<DiscoveryProgress>({
    completed: [],
    visualHotspots: {},
    gradeFormats: {},
    badges: [],
  });
  const { cloudSynced } = useDiscoveryCloudSync();

  useEffect(() => {
    writeLastVisitedGrade(catalog.grade);
    const sync = () => setProgress(readDiscoveryProgress());
    sync();
    window.addEventListener(DISCOVERY_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISCOVERY_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [catalog.grade]);

  const formatStatus = useMemo(
    () => getGradeFormatStatus(progress, catalog.grade),
    [progress, catalog.grade],
  );
  const hasExplorerBadge = progress.badges.includes(`kham-pha-lop-${catalog.grade}`);

  const catalogGameCards = useMemo<DiscoveryCardData[]>(
    () =>
      catalog.games.map((game) => ({
        id: game.id,
        grade: catalog.grade,
        type: 'game',
        chapterTitle: game.chapterTitle,
        title: game.title,
        summary: game.summary,
        href: game.href,
        estimatedMinutes: game.estimatedMinutes,
        rewardStars: game.rewardStars,
      })),
    [catalog],
  );

  const allGames = useMemo<DiscoveryCardData[]>(() => {
    const extraRoutes: DiscoveryCardData[] = getGradeGameRoutes(catalog.grade)
      .filter((route) => !catalog.games.some((g) => g.href === route.href))
      .map((route, idx) => ({
        id: `route-${catalog.grade}-${idx}`,
        grade: catalog.grade,
        type: 'game',
        chapterTitle: catalog.chapters[0] ?? `Toán lớp ${catalog.grade}`,
        title: route.title,
        summary: 'Chơi ngay theo đúng nội dung chương trình Toán của lớp.',
        href: route.href,
        estimatedMinutes: 5,
        rewardStars: 3,
      }));
    return [...catalogGameCards, ...extraRoutes];
  }, [catalog, catalogGameCards]);

  const allLabCards = useMemo<DiscoveryCardData[]>(
    () =>
      labs.map((lab) => ({
        id: lab.id,
        grade: catalog.grade,
        type: 'lab',
        chapterTitle:
          catalog.labChapters?.[lab.id] ?? catalog.chapters[0] ?? `Toán lớp ${catalog.grade}`,
        title: lab.title,
        summary: lab.summary,
        href: lab.href,
        estimatedMinutes: lab.estimatedMinutes,
        rewardStars: 3,
      })),
    [labs, catalog],
  );

  const allVideoCards = useMemo<DiscoveryCardData[]>(() => {
    const firstVisualByChapter = new Map<string, (typeof catalog.visuals)[number]>();
    for (const v of catalog.visuals) {
      if (!firstVisualByChapter.has(v.chapterTitle)) {
        firstVisualByChapter.set(v.chapterTitle, v);
      }
    }
    const fallbackVisual = catalog.visuals[0];
    return catalog.videos.map((video) => {
      const matched = firstVisualByChapter.get(video.chapterTitle) ?? fallbackVisual;
      return {
        id: video.id,
        grade: catalog.grade,
        type: 'video',
        chapterTitle: video.chapterTitle,
        title: video.title,
        summary: video.summary,
        href: `/kham-pha/video/${video.slug}/`,
        durationSeconds: video.durationSeconds,
        estimatedMinutes: Math.max(1, Math.ceil(video.durationSeconds / 60)),
        rewardStars: 3,
        ...(matched ? { visualPreview: matched } : {}),
      };
    });
  }, [catalog]);

  const allVisualCards = useMemo<DiscoveryCardData[]>(
    () =>
      catalog.visuals.map((visual) => ({
        id: visual.id,
        grade: catalog.grade,
        type: 'visual',
        chapterTitle: visual.chapterTitle,
        title: visual.title,
        summary: visual.summary,
        href: `/kham-pha/hinh-minh-hoa/${visual.slug}/`,
        visualItem: visual,
        rewardStars: 1,
      })),
    [catalog],
  );

  const recordManipulativePractice = (specId: string) => {
    completeDiscoveryFormat(catalog.grade, 'lab', `manip-${catalog.grade}-${specId}`, {
      stars: 3,
      coins: 15,
    });
  };

  return (
    <div className="container space-y-6" data-grade={catalog.grade}>
      {/* Thanh Hộ chiếu Khám phá Lớp N */}
      <div className="panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <strong>🧭 Hộ chiếu Khám phá Lớp {catalog.grade}:</strong>
          {(['visual', 'video', 'lab', 'game'] as const).map((fmt) => (
            <span key={fmt} className={formatStatus[fmt] ? 'badge badge--accent' : 'badge'}>
              {formatStatus[fmt] ? '✓ ' : ''}
              {FORMAT_LABELS[fmt]}
            </span>
          ))}
        </div>
        <span className={hasExplorerBadge ? 'badge badge--accent' : 'badge badge--success'}>
          {hasExplorerBadge
            ? `🏅 Đã mở khóa: Nhà Thám Hiểm Lớp ${catalog.grade}`
            : `Khám phá đủ 4 định dạng để nhận huy hiệu Lớp ${catalog.grade}`}
        </span>
        {cloudSynced && <span className="badge badge--success">☁️ Đã đồng bộ D1</span>}
      </div>

      {/* 5 Tab chuẩn cảm ứng */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chế độ xem khám phá lớp">
        {(Object.keys(TAB_LABELS) as HubTab[]).map((value) => (
          <button
            type="button"
            className={
              tab === value ? 'btn btn-accent kp-touch-btn' : 'btn btn-secondary kp-touch-btn'
            }
            onClick={() => setTab(value)}
            aria-selected={tab === value}
            role="tab"
            key={value}
          >
            {TAB_LABELS[value]}
          </button>
        ))}
      </div>

      {tab === 'chapters' && (
        <div className="space-y-6">
          {catalog.chapters.map((chapterTitle, chapterIdx) => {
            const chapterVisuals = allVisualCards.filter(
              (item) => item.chapterTitle === chapterTitle,
            );
            const chapterVideos = allVideoCards.filter(
              (item) => item.chapterTitle === chapterTitle,
            );
            const chapterLabs = allLabCards.filter((item) => item.chapterTitle === chapterTitle);
            const chapterGames = catalogGameCards.filter(
              (item) => item.chapterTitle === chapterTitle,
            );
            const combined = [...chapterVisuals, ...chapterVideos, ...chapterLabs, ...chapterGames];

            return (
              <section key={chapterTitle} className="panel p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="m-0 text-lg sm:text-xl font-extrabold">
                    Chủ đề {chapterIdx + 1}: {chapterTitle}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge badge--success">{combined.length} hoạt động</span>
                    {manipulatives.length > 0 && chapterIdx === 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary kp-touch-btn"
                        onClick={() => setTab('lab')}
                      >
                        🧰 {manipulatives.length} học cụ tương tác
                      </button>
                    )}
                  </div>
                </div>
                <div className="discoveries-grid">
                  {combined.map((item) => (
                    <DiscoveryRichCard
                      key={`${item.type}-${item.id}`}
                      item={item}
                      completed={isDiscoveryCompleted(progress, item.type, item.id)}
                      actionLabel={
                        item.type === 'game'
                          ? 'Chơi ngay →'
                          : item.type === 'video'
                            ? 'Xem video & Quiz →'
                            : item.type === 'lab'
                              ? 'Mở Phòng thí nghiệm →'
                              : 'Khám phá →'
                      }
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {tab === 'visual' && (
        <VisualGallery visuals={catalog.visuals} completedIds={progress.completed} />
      )}

      {tab === 'video' && (
        <div className="discoveries-grid">
          {allVideoCards.map((item) => (
            <DiscoveryRichCard
              key={item.id}
              item={item}
              completed={isDiscoveryCompleted(progress, 'video', item.id)}
              actionLabel="Xem video & Quiz →"
            />
          ))}
        </div>
      )}

      {tab === 'lab' && (
        <div className="space-y-6">
          <div className="discoveries-grid">
            {allLabCards.map((item) => (
              <DiscoveryRichCard
                key={item.id}
                item={item}
                completed={isDiscoveryCompleted(progress, 'lab', item.id)}
                actionLabel="Mở Phòng thí nghiệm →"
              />
            ))}
          </div>

          {manipulatives.length > 0 && (
            <div className="panel p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-lg font-extrabold">
                  🧰 Học cụ tương tác nhanh (Lớp {catalog.grade})
                </h2>
                <span className="badge badge--success">{manipulatives.length} học cụ</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {manipulatives.map((entry, idx) => (
                  <button
                    key={`${entry.spec.id}-${idx}`}
                    type="button"
                    className={
                      activeManipIdx === idx
                        ? 'btn btn-primary kp-touch-btn'
                        : 'btn btn-ghost kp-touch-btn'
                    }
                    onClick={() => setActiveManipIdx(idx)}
                  >
                    {entry.spec.title}
                  </button>
                ))}
              </div>

              {activeManipIdx !== null && manipulatives[activeManipIdx] && (
                <div className="learn-shell space-y-3" data-grade={catalog.grade}>
                  <ManipulativeHost spec={manipulatives[activeManipIdx].spec} />
                  <button
                    type="button"
                    className="btn btn-accent kp-touch-btn"
                    onClick={() =>
                      recordManipulativePractice(manipulatives[activeManipIdx]!.spec.id)
                    }
                  >
                    {isDiscoveryCompleted(
                      progress,
                      'lab',
                      `manip-${catalog.grade}-${manipulatives[activeManipIdx]!.spec.id}`,
                    )
                      ? '✓ Đã hoàn thành học cụ (+3 ⭐)'
                      : '⭐ Xác nhận thực hành học cụ (+3 ⭐ · +15 xu)'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'game' && (
        <div className="discoveries-grid">
          {allGames.map((item) => (
            <DiscoveryRichCard
              key={item.id}
              item={item}
              completed={isDiscoveryCompleted(progress, 'game', item.id)}
              actionLabel="Chơi ngay →"
            />
          ))}
        </div>
      )}
    </div>
  );
}
