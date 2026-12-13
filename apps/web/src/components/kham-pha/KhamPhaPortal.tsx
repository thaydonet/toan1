import { useEffect, useMemo, useState } from 'react';
import type { DiscoveryFormat } from '../../lib/kham-pha/schema';
import {
  DISCOVERY_PROGRESS_EVENT,
  isDiscoveryCompleted,
  readDiscoveryProgress,
} from '../../lib/kham-pha/passport';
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

function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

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
  const [completed, setCompleted] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setCompleted(readDiscoveryProgress().completed);
    sync();
    window.addEventListener(DISCOVERY_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISCOVERY_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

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

  const visibleItems = filtered.slice(0, limit);

  return (
    <div className="space-y-6">
      <div className="panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 text-xl font-extrabold">Bộ lọc 4 Cánh cửa Khám phá</h2>
          <a className="text-sm font-bold text-brand hover:underline" href="/hoc-toan/">
            Chuyển sang Học Toán SGK →
          </a>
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
      {band === 'all' && selectedGrade === 'all' && format === 'all' && !query.trim() && (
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
                completed={isDiscoveryCompleted(
                  { completed, visualHotspots: {}, gradeFormats: {}, badges: [] },
                  item.type,
                  item.id,
                )}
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
                  completed={isDiscoveryCompleted(
                    { completed, visualHotspots: {}, gradeFormats: {}, badges: [] },
                    item.type,
                    item.id,
                  )}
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
