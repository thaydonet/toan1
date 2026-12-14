import { useEffect, useMemo, useState } from 'react';
import type { PublicExamSummary } from '@toan1/shared';
import {
  Calendar,
  Clock3,
  Eye,
  ListChecks,
  LockKeyhole,
  Play,
  RefreshCw,
  Search,
  UserRound,
} from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { buildCommunityContextUrl } from '../../lib/community/api';
import { getAuthorToneKey, getCardThemeKey, getGradeToneKey } from '../../lib/exam/exam-card-theme';
import { DEFAULT_RECENT_EXAMS_LIMIT, selectRecentExams } from '../../lib/exam/recent-exams';

const SOURCE_LABELS: Record<string, string> = {
  bank: 'Ngân hàng',
  json: 'JSON',
  latex: 'LaTeX',
  word: 'Word',
  pdf: 'PDF',
  ai: 'AI',
  manual: 'Thủ công',
};

function formatExamDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN').format(date);
}

export function OnlineExamList() {
  const [exams, setExams] = useState<PublicExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);

  const loadExams = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ items: PublicExamSummary[] }>('/api/v1/exams', {
        token: null,
      });
      setExams(res.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách đề thi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadExams();
  }, []);

  const grades = useMemo(() => {
    const set = new Set<string>();
    for (const exam of exams) {
      if (exam.grade) set.add(exam.grade);
    }
    return ['all', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }))];
  }, [exams]);

  const { items: visibleExams, totalMatched } = useMemo(
    () =>
      selectRecentExams(exams, {
        gradeFilter,
        search,
        limit: DEFAULT_RECENT_EXAMS_LIMIT,
        showAll,
      }),
    [exams, gradeFilter, search, showAll],
  );

  const handleGradeChange = (nextGrade: string) => {
    setGradeFilter(nextGrade);
    setShowAll(false);
  };

  const handleSearchChange = (nextSearch: string) => {
    setSearch(nextSearch);
    setShowAll(false);
  };

  return (
    <section className="thi-exams-shell">
      <div className="thi-exams-head">
        <div>
          <span className="thi-head-badge">✨ KHO ĐỀ THI TRỰC TUYẾN · MỚI NHẤT</span>
          <h1 className="thi-exams-title">10 Đề Thi Mới Nhất</h1>
          <p className="thi-exams-sub">
            Tuyển chọn 10 đề thi mới xuất bản gần nhất (Trắc nghiệm, Đúng/Sai, Trả lời ngắn, Tự
            luận).
          </p>
        </div>

        <div className="thi-exams-actions">
          <a href="/thao-luan/" className="thi-btn-secondary">
            💬 Thảo luận &amp; Bài tập
          </a>
          <button type="button" className="thi-btn-secondary" onClick={() => void loadExams()}>
            <RefreshCw size={15} /> Làm mới
          </button>
        </div>
      </div>

      <div className="thi-exams-toolbar">
        <div className="thi-search-box">
          <Search size={16} />
          <input
            type="search"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Tìm theo tên đề, lớp, giáo viên..."
            aria-label="Tìm đề thi"
          />
        </div>

        <div className="thi-grade-pills" role="tablist" aria-label="Lọc theo lớp">
          {grades.map((g) => (
            <button
              key={g}
              type="button"
              className={`thi-grade-pill ${gradeFilter === g ? 'is-active' : ''}`}
              onClick={() => handleGradeChange(g)}
            >
              {g === 'all' ? 'Tất cả lớp' : g}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="thi-exams-state">
          <div className="thi-spinner" />
          <p>Đang tải danh sách đề thi từ D1...</p>
        </div>
      )}

      {!loading && error && (
        <div className="thi-exams-state is-error" role="alert">
          <p>
            <strong>Chưa kết nối được danh sách đề thi:</strong> {error}
          </p>
          <button type="button" className="thi-btn-secondary" onClick={() => void loadExams()}>
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && visibleExams.length === 0 && (
        <div className="thi-exams-state">
          <p>
            {exams.length === 0
              ? 'Chưa có đề thi nào được xuất bản.'
              : 'Không tìm thấy đề thi phù hợp bộ lọc.'}
          </p>
        </div>
      )}

      {!loading && !error && visibleExams.length > 0 && (
        <>
          <div className="thi-exams-summary">
            <span>
              Hiển thị <strong>{visibleExams.length}</strong> / <strong>{totalMatched}</strong> đề
              thi mới nhất
            </span>
          </div>

          <div className="thi-exam-grid">
            {visibleExams.map((exam, index) => {
              const cardTheme = getCardThemeKey(index);
              const gradeTone = getGradeToneKey(exam.grade);
              const authorTone = getAuthorToneKey(exam.createdByName);

              return (
                <article key={exam.id} className="thi-exam-card" data-card-theme={cardTheme}>
                  <div className="thi-exam-card__top">
                    <span className="thi-badge-grade" data-grade-tone={gradeTone}>
                      {exam.grade}
                    </span>
                    <span
                      className={`thi-badge-mode ${exam.isOfficialExam ? 'is-official' : 'is-practice'}`}
                    >
                      {exam.isOfficialExam ? 'Ca thi chính thức' : 'Thực hành tự do'}
                    </span>
                    <span className="thi-badge-source">
                      {SOURCE_LABELS[exam.sourceType] ?? exam.sourceType}
                    </span>
                    {exam.hasPassword && (
                      <span className="thi-badge-lock" title="Đề có mật khẩu">
                        <LockKeyhole size={13} /> Mật khẩu
                      </span>
                    )}
                  </div>

                  <h2 className="thi-exam-card__title">{exam.title}</h2>
                  {exam.description && <p className="thi-exam-card__desc">{exam.description}</p>}

                  {(exam.createdByName || exam.createdAt) && (
                    <div className="thi-exam-card__author-row">
                      {exam.createdByName && (
                        <span className="thi-badge-author" data-author-tone={authorTone}>
                          <UserRound size={13} /> {exam.createdByName}
                        </span>
                      )}
                      {exam.createdAt && (
                        <span className="thi-exam-card__date">
                          <Calendar size={13} /> {formatExamDate(exam.createdAt)}
                        </span>
                      )}
                    </div>
                  )}

                  {(exam.mcqCount > 0 ||
                    exam.msqCount > 0 ||
                    exam.saCount > 0 ||
                    exam.tlCount > 0) && (
                    <div className="thi-exam-card__breakdown">
                      {exam.mcqCount > 0 && <span>TN: {exam.mcqCount}</span>}
                      {exam.msqCount > 0 && <span>Đ/S: {exam.msqCount}</span>}
                      {exam.saCount > 0 && <span>TLN: {exam.saCount}</span>}
                      {exam.tlCount > 0 && <span>TL: {exam.tlCount}</span>}
                    </div>
                  )}

                  <div className="thi-exam-card__meta">
                    <span>
                      <ListChecks size={14} /> {exam.questionCount} câu
                    </span>
                    <span>
                      <Clock3 size={14} />{' '}
                      {exam.timeLimitMinutes > 0 ? `${exam.timeLimitMinutes} phút` : 'Tự do'}
                    </span>
                    <span>
                      <Eye size={14} /> {exam.viewCount} lượt
                    </span>
                  </div>

                  <div className="thi-exam-card__footer">
                    <span className="thi-exam-card__attempts">
                      {!exam.isOfficialExam
                        ? 'Không lưu D1 · Tự luyện'
                        : exam.maxAttempts > 0
                          ? `Tối đa ${exam.maxAttempts} lượt thi`
                          : 'Không giới hạn lượt'}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <a
                        href={buildCommunityContextUrl({
                          contextType: 'exam',
                          contextRef: exam.slug,
                          contextTitle: exam.title,
                          grade: exam.grade || 'Chung',
                        })}
                        className="thi-btn-secondary"
                        title="Thảo luận về đề thi này"
                      >
                        💬 Thảo luận
                      </a>
                      <a
                        href={`/thi-toan/lam-bai/?slug=${encodeURIComponent(exam.slug)}`}
                        className="thi-btn-play"
                      >
                        <Play size={15} /> {exam.isOfficialExam ? 'Vào thi' : 'Thực hành'}
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalMatched > DEFAULT_RECENT_EXAMS_LIMIT && (
            <div className="thi-exams-more">
              <button
                type="button"
                className="thi-btn-secondary"
                onClick={() => setShowAll((prev) => !prev)}
              >
                {showAll
                  ? `Thu gọn về ${DEFAULT_RECENT_EXAMS_LIMIT} đề mới nhất`
                  : `Xem tất cả ${totalMatched} đề thi`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
