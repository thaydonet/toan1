import { useEffect, useMemo, useState } from 'react';
import type { DiscoveryFormat } from '../../lib/kham-pha/schema';
import {
  DISCOVERY_PROGRESS_EVENT,
  isDiscoveryCompleted,
  readDiscoveryProgress,
  readLastVisitedGrade,
  type DiscoveryProgress,
} from '../../lib/kham-pha/passport';
import { useDiscoveryCloudSync } from '../../lib/kham-pha/passport-sync';
import { DiscoveryRichCard, type DiscoveryCardData } from './DiscoveryRichCard';

type BandFilter = 'all' | 'tieu-hoc' | 'thcs' | 'thpt';
type FormatFilter = 'all' | DiscoveryFormat;

const BANDS: Array<{ id: BandFilter; label: string; grades: number[] }> = [
  { id: 'all', label: 'Tất cả cấp học', grades: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { id: 'tieu-hoc', label: 'Tiểu học (1–5)', grades: [1, 2, 3, 4, 5] },
  { id: 'thcs', label: 'THCS (6–9)', grades: [6, 7, 8, 9] },
  { id: 'thpt', label: 'THPT (10–12)', grades: [10, 11, 12] },
];

const FORMAT_FILTERS: Array<{ id: FormatFilter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'visual', label: '🖼️ Hình minh họa' },
  { id: 'video', label: '🎬 Video' },
  { id: 'lab', label: '🧪 Mô phỏng' },
  { id: 'game', label: '🎮 Games' },
];

function isBandFilter(value: string | null): value is BandFilter {
  return value === 'tieu-hoc' || value === 'thcs' || value === 'thpt';
}

function isFormatFilter(value: string | null): value is FormatFilter {
  return value === 'visual' || value === 'video' || value === 'lab' || value === 'game';
}

function bandForGrade(grade: number): BandFilter {
  if (grade <= 5) return 'tieu-hoc';
  if (grade <= 9) return 'thcs';
  return 'thpt';
}

function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const EMPTY_PROGRESS: DiscoveryProgress = {
  completed: [],
  visualHotspots: {},
  gradeFormats: {},
  badges: [],
};

export function KhamPhaPortal({
  items,
  featured,
}: {
  items: readonly DiscoveryCardData[];
  featured: readonly DiscoveryCardData[];
}) {
  const [band, setBand] = useState<BandFilter>('all');
  const [selectedGrade, setSelectedGrade] = useState<number | 'all'>('all');
  const [format, setFormat] = useState<FormatFilter>('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(12);
  const [hydrated, setHydrated] = useState(false);
  const [progress, setProgress] = useState<DiscoveryProgress>(EMPTY_PROGRESS);
  const [lastGrade, setLastGrade] = useState<number | null>(null);
  const { cloudSynced } = useDiscoveryCloudSync();

  useEffect(() => {
    const syncProgress = () => {
      setProgress(readDiscoveryProgress());
      setLastGrade(readLastVisitedGrade());
    };
    syncProgress();

    const params = new URLSearchParams(window.location.search);
    const capParam = params.get('cap');
    const lopParam = params.get('lop');
    const loaiParam = params.get('loai');
    const qParam = params.get('q');

    if (lopParam) {
      const parsedGrade = Number(lopParam);
      if (Number.isInteger(parsedGrade) && parsedGrade >= 1 && parsedGrade <= 12) {
        setSelectedGrade(parsedGrade);
        setBand(isBandFilter(capParam) ? capParam : bandForGrade(parsedGrade));
      } else if (isBandFilter(capParam)) {
        setBand(capParam);
      }
    } else if (isBandFilter(capParam)) {
      setBand(capParam);
    }

    if (isFormatFilter(loaiParam)) {
      setFormat(loaiParam);
    }
    if (qParam) {
      setQuery(qParam);
    }
    setHydrated(true);

    window.addEventListener(DISCOVERY_PROGRESS_EVENT, syncProgress);
    window.addEventListener('storage', syncProgress);
    return () => {
      window.removeEventListener(DISCOVERY_PROGRESS_EVENT, syncProgress);
      window.removeEventListener('storage', syncProgress);
    };
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (band !== 'all') params.set('cap', band);
    if (selectedGrade !== 'all') params.set('lop', String(selectedGrade));
    if (format !== 'all') params.set('loai', format);
    if (query.trim()) params.set('q', query.trim());
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [hydrated, band, selectedGrade, format, query]);

  const activeGrades = useMemo(
    () => BANDS.find((entry) => entry.id === band)?.grades ?? [],
    [band],
  );

  const filtered = useMemo(() => {
    const q = normalizeVietnamese(query);
    return items.filter((item) => {
      if (!activeGrades.includes(item.grade)) return false;
      if (selectedGrade !== 'all' && item.grade !== selectedGrade) return false;
      if (format !== 'all' && item.type !== format) return false;
      if (!q) return true;
      const haystack = normalizeVietnamese(
        `${item.title} ${item.summary} ${item.chapterTitle} lop ${item.grade}`,
      );
      return haystack.includes(q);
    });
  }, [items, activeGrades, selectedGrade, format, query]);

  const hasActiveFilter =
    band !== 'all' || selectedGrade !== 'all' || format !== 'all' || Boolean(query.trim());

  const resetFilters = () => {
    setBand('all');
    setSelectedGrade('all');
    setFormat('all');
    setQuery('');
    setLimit(12);
  };

  const visibleItems = filtered.slice(0, limit);
  const explorerBadgeCount = progress.badges.filter((b) => b.startsWith('kham-pha-lop-')).length;

  return (
    <div className="space-y-6">
      {/* Hộ chiếu Khám phá tổng quan & Tiếp tục nhanh */}
      <div className="panel p-4 kp-passport-bar">
        <div className="flex flex-wrap items-center gap-3">
          <strong className="text-base">🧭 Hộ chiếu Khám phá của bạn</strong>
          <span className="badge badge--success">
            {progress.completed.length} hoạt động đã xong
          </span>
          <span className="badge badge--accent">
            🏅 {explorerBadgeCount}/12 huy hiệu Nhà Thám Hiểm
          </span>
          {cloudSynced && <span className="badge badge--success">☁️ Đã đồng bộ D1</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {lastGrade !== null ? (
            <a className="btn btn-accent kp-touch-btn" href={`/kham-pha/lop-${lastGrade}/`}>
              Tiếp tục khám phá Lớp {lastGrade} →
            </a>
          ) : (
            <a className="btn btn-secondary kp-touch-btn" href="/hoc-toan/">
              📚 Chuyển sang Học Toán SGK →
            </a>
          )}
        </div>
      </div>

      <div className="panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 text-xl font-extrabold">Bộ lọc 4 Cánh cửa Khám phá</h2>
          <div className="flex flex-wrap items-center gap-3">
            {hasActiveFilter && (
              <button
                type="button"
                className="btn btn-ghost kp-touch-btn"
                onClick={resetFilters}
              >
                ↺ Đặt lại bộ lọc
              </button>
            )}
            <a className="text-sm font-bold text-brand hover:underline" href="/cong-cu/">
              Kho Công cụ &amp; Casio →
            </a>
          </div>
        </div>

        {/* Tầng 1: Chọn Cấp học */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn cấp học">
          {BANDS.map((b) => (
            <button
              key={b.id}
              type="button"
              className={
                band === b.id ? 'btn btn-primary kp-touch-btn' : 'btn btn-ghost kp-touch-btn'
              }
              onClick={() => {
                setBand(b.id);
                setSelectedGrade('all');
                setLimit(12);
              }}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Tầng 2: Chọn Lớp 1–12 */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Chọn lớp học">
          <button
            type="button"
            className={
              selectedGrade === 'all'
                ? 'btn btn-accent kp-touch-btn'
                : 'btn btn-secondary kp-touch-btn'
            }
            onClick={() => {
              setSelectedGrade('all');
              setLimit(12);
            }}
          >
            Tất cả lớp
          </button>
          {activeGrades.map((grade) => (
            <button
              key={grade}
              type="button"
              className={
                selectedGrade === grade
                  ? 'btn btn-accent kp-touch-btn'
                  : 'btn btn-secondary kp-touch-btn'
              }
              onClick={() => {
                setSelectedGrade(grade);
                setLimit(12);
              }}
            >
              Lớp {grade}
            </button>
          ))}
          {selectedGrade !== 'all' && (
            <a className="btn btn-primary kp-touch-btn" href={`/kham-pha/lop-${selectedGrade}/`}>
              Mở trang riêng Lớp {selectedGrade} →
            </a>
          )}
        </div>

        {/* Tầng 3: Định dạng + Tìm kiếm tiếng Việt không dấu */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo định dạng">
            {FORMAT_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={format === f.id}
                className={
                  format === f.id ? 'btn btn-primary kp-touch-btn' : 'btn btn-ghost kp-touch-btn'
                }
                onClick={() => {
                  setFormat(f.id);
                  setLimit(12);
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(12);
            }}
            placeholder="Tìm hình, video, lab (hỗ trợ không dấu)..."
            aria-label="Tìm kiếm nội dung khám phá"
            className="w-full sm:w-72 rounded-xl border border-slate-300 px-4 py-2.5"
            style={{ minHeight: 48 }}
          />
        </div>
      </div>

      {/* Khối Khám phá nổi bật hôm nay */}
      {!hasActiveFilter && (
        <div className="panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="m-0 text-xl font-extrabold">✨ Khám phá nổi bật hôm nay</h2>
            <span className="badge badge--success">1 Hình · 1 Video · 1 Lab · 1 Game</span>
          </div>
          <div className="discoveries-grid">
            {featured.map((item) => (
              <DiscoveryRichCard
                key={`feat-${item.type}-${item.id}`}
                item={item}
                completed={isDiscoveryCompleted(progress, item.type, item.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Danh sách kết quả lọc */}
      <div className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="m-0 text-xl font-extrabold">Kho Khám phá ({filtered.length} nội dung)</h2>
        </div>
        {visibleItems.length > 0 ? (
          <>
            <div className="discoveries-grid">
              {visibleItems.map((item) => (
                <DiscoveryRichCard
                  key={`${item.grade}-${item.type}-${item.id}`}
                  item={item}
                  completed={isDiscoveryCompleted(progress, item.type, item.id)}
                />
              ))}
            </div>
            {filtered.length > visibleItems.length && (
              <div className="mt-5 text-center">
                <button
                  type="button"
                  className="btn btn-secondary kp-touch-btn"
                  onClick={() => setLimit((prev) => prev + 12)}
                >
                  Xem thêm ({filtered.length - visibleItems.length} nội dung còn lại)
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="text-muted mb-0">
            Không tìm thấy nội dung khớp bộ lọc. Hãy thử đổi từ khóa hoặc chọn tất cả định dạng.
          </p>
        )}
      </div>
    </div>
  );
}
