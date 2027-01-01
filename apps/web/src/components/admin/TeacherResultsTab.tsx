import { useEffect, useMemo, useState } from 'react';
import type {
  AdminExamSummary,
  AdminSubmissionDetail,
  AdminSubmissionSummary,
} from '@toan1/shared';
import { ClipboardCheck, Download, Eye, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import {
  buildResultsCsv,
  buildResultsCsvFilename,
  formatDurationMinSec,
  formatVietnamDateTime,
} from '../../lib/exam/formatters';
import ExamMathContent from '../exam/ExamMathContent';
import EssayAnswerView from '../exam/EssayAnswerView';
import { ADMIN_PAGE_SIZE, AdminPagination, paginateItems } from './AdminPagination';

export function TeacherResultsTab() {
  const [submissions, setSubmissions] = useState<AdminSubmissionSummary[]>([]);
  const [exams, setExams] = useState<AdminExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [examFilter, setExamFilter] = useState('all');
  const [pendingOnly, setPendingOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Grading modal
  const [detail, setDetail] = useState<AdminSubmissionDetail | null>(null);
  const [essayGrades, setEssayGrades] = useState<
    Record<string, { points: string; feedback: string }>
  >({});
  const [gradingBusy, setGradingBusy] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [resRes, exRes] = await Promise.all([
        apiRequest<{ items: AdminSubmissionSummary[] }>('/api/v1/admin/results'),
        apiRequest<{ items: AdminExamSummary[] }>('/api/v1/admin/exams'),
      ]);
      setSubmissions(resRes.items ?? []);
      setExams(exRes.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được kết quả bài thi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      if (examFilter !== 'all' && s.examId !== examFilter) return false;
      if (pendingOnly && s.gradingStatus !== 'pending') return false;
      if (!q) return true;
      return (
        (s.studentCode ?? '').toLowerCase().includes(q) ||
        s.studentName.toLowerCase().includes(q) ||
        s.studentClass.toLowerCase().includes(q) ||
        s.studentEmail.toLowerCase().includes(q) ||
        s.examTitle.toLowerCase().includes(q)
      );
    });
  }, [submissions, examFilter, pendingOnly, search]);

  useEffect(() => {
    setPage(1);
  }, [examFilter, pendingOnly, search]);

  const pagination = useMemo(
    () => paginateItems(filtered, page, ADMIN_PAGE_SIZE),
    [filtered, page],
  );

  const analytics = useMemo(() => {
    const total = filtered.length;
    const avgPct =
      total > 0
        ? Math.round((filtered.reduce((s, r) => s + r.percentage, 0) / total) * 10) / 10
        : 0;
    const maxScore = total > 0 ? Math.max(...filtered.map((r) => r.score)) : 0;
    const pendingCount = filtered.filter((r) => r.gradingStatus === 'pending').length;

    const buckets = [0, 0, 0, 0, 0];
    for (const r of filtered) {
      if (r.percentage <= 20) buckets[0] = (buckets[0] ?? 0) + 1;
      else if (r.percentage <= 40) buckets[1] = (buckets[1] ?? 0) + 1;
      else if (r.percentage <= 60) buckets[2] = (buckets[2] ?? 0) + 1;
      else if (r.percentage <= 80) buckets[3] = (buckets[3] ?? 0) + 1;
      else buckets[4] = (buckets[4] ?? 0) + 1;
    }
    const maxBucket = Math.max(1, ...buckets);
    return { total, avgPct, maxScore, pendingCount, buckets, maxBucket };
  }, [filtered]);

  const openDetailModal = async (attemptId: string) => {
    setError('');
    try {
      const res = await apiRequest<{ detail: AdminSubmissionDetail }>(
        `/api/v1/admin/results/${attemptId}`,
      );
      setDetail(res.detail);
      const initial: Record<string, { points: string; feedback: string }> = {};
      for (const r of res.detail.results) {
        if (r.type === 'tl') {
          initial[r.questionId] = {
            points: r.isCorrect === null ? '' : String(r.pointsEarned),
            feedback: r.teacherFeedback ?? '',
          };
        }
      }
      setEssayGrades(initial);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được chi tiết bài làm.');
    }
  };

  const handleSaveEssayGrades = async () => {
    if (!detail || gradingBusy) return;
    const grades: Record<string, { points: number; feedback?: string }> = {};
    for (const [qId, val] of Object.entries(essayGrades)) {
      if (val.points.trim() === '') continue;
      const num = Number(val.points);
      if (!Number.isFinite(num) || num < 0) continue;
      grades[qId] = { points: num, feedback: val.feedback };
    }
    if (Object.keys(grades).length === 0) {
      setError('Vui lòng nhập điểm hợp lệ cho ít nhất 1 câu tự luận.');
      return;
    }

    setGradingBusy(true);
    setError('');
    try {
      await apiRequest(`/api/v1/admin/results/${detail.submission.id}/grade`, {
        method: 'POST',
        body: { grades },
      });
      await loadAll();
      await openDetailModal(detail.submission.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được điểm tự luận.');
    } finally {
      setGradingBusy(false);
    }
  };

  const handleDeleteResult = async (attemptId: string) => {
    if (!window.confirm('Xóa kết quả bài làm này?')) return;
    try {
      await apiRequest(`/api/v1/admin/results/${attemptId}`, { method: 'DELETE' });
      setSubmissions((prev) => prev.filter((item) => item.id !== attemptId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xóa được kết quả.');
    }
  };

  const handleExportCsv = () => {
    const csv = buildResultsCsv(filtered);
    const selectedExamTitle =
      examFilter !== 'all' ? exams.find((ex) => ex.id === examFilter)?.title : undefined;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildResultsCsvFilename({ selectedExamTitle, rows: filtered });
    a.click();
    URL.revokeObjectURL(url);
  };

  const bucketLabels = ['0–20%', '21–40%', '41–60%', '61–80%', '81–100%'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="admin-card">
        <div className="admin-q-head" style={{ marginBottom: '0.85rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              📈 Kết quả thi &amp; Chấm tự luận (Teacher Results)
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
              Xem chi tiết bài làm của từng học sinh, chấm điểm tự luận và xuất bảng điểm CSV.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={handleExportCsv}
            >
              <Download size={14} /> Xuất CSV
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => void loadAll()}
            >
              <RefreshCw size={14} /> Làm mới
            </button>
          </div>
        </div>

        {error && <div className="admin-alert is-error">{error}</div>}

        <div className="admin-split" style={{ marginBottom: '1rem' }}>
          <div className="admin-kpi-grid" style={{ marginBottom: 0 }}>
            <div className="admin-kpi">
              <span>Tổng bài nộp</span>
              <strong>{analytics.total}</strong>
            </div>
            <div className="admin-kpi">
              <span>Điểm TB (%)</span>
              <strong>{analytics.avgPct}%</strong>
            </div>
            <div className="admin-kpi">
              <span>Điểm cao nhất</span>
              <strong>{analytics.maxScore}</strong>
            </div>
            <div className="admin-kpi">
              <span>Chờ chấm tự luận</span>
              <strong>{analytics.pendingCount}</strong>
            </div>
          </div>

          <div>
            <div
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#355044',
                marginBottom: '0.35rem',
              }}
            >
              Phổ điểm (% đạt được)
            </div>
            <div className="admin-dist-bars">
              {analytics.buckets.map((count, i) => (
                <div key={bucketLabels[i]} className="admin-dist-col">
                  <span style={{ fontSize: '0.72rem' }}>{count}</span>
                  <div
                    className="admin-dist-bar"
                    style={{
                      height: `${Math.max(8, Math.round((count / analytics.maxBucket) * 65))}px`,
                    }}
                  />
                  <span>{bucketLabels[i]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="admin-form-grid" style={{ marginBottom: '0.85rem' }}>
          <label className="admin-field">
            Lọc theo đề thi
            <select value={examFilter} onChange={(e) => setExamFilter(e.target.value)}>
              <option value="all">Tất cả đề thi</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-field">
            Tìm SBD / học sinh / lớp / email
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="015, Nguyễn Văn A, 12A1..."
            />
          </label>

          <label className="admin-field" style={{ justifyContent: 'flex-end' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <input
                type="checkbox"
                checked={pendingOnly}
                onChange={(e) => setPendingOnly(e.target.checked)}
                style={{ width: 'auto' }}
              />
              Chỉ hiện bài chờ chấm tự luận
            </span>
          </label>
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', padding: '1.5rem' }}>Đang tải bảng kết quả...</p>
        ) : filtered.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '1.5rem', color: '#5c756a' }}>
            Chưa có bài nộp phù hợp bộ lọc.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Số báo danh (STT)</th>
                  <th>Học sinh</th>
                  <th>Lớp</th>
                  <th>Đề thi</th>
                  <th>Điểm số</th>
                  <th>Đúng / Sai</th>
                  <th>Chấm điểm</th>
                  <th>Thời gian</th>
                  <th>Nộp lúc</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {pagination.items.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.studentCode || '—'}</strong>
                    </td>
                    <td>
                      <strong>{s.studentName}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#5c756a' }}>{s.studentEmail}</div>
                    </td>
                    <td>{s.studentClass || '—'}</td>
                    <td>{s.examTitle}</td>
                    <td>
                      <strong>
                        {s.score}/{s.totalPoints}
                      </strong>{' '}
                      ({s.percentage}%)
                    </td>
                    <td>
                      ✅ {s.correctCount} · ❌ {s.wrongCount}
                    </td>
                    <td>
                      <span
                        className={`admin-badge ${s.gradingStatus === 'pending' ? 'is-warn' : ''}`}
                      >
                        {s.gradingStatus === 'pending' ? 'Chờ chấm TL' : 'Đã chấm'}
                      </span>
                    </td>
                    <td>{formatDurationMinSec(s.timeSpentSeconds)}</td>
                    <td>{formatVietnamDateTime(s.submittedAt ?? s.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => void openDetailModal(s.id)}
                        >
                          {s.gradingStatus === 'pending' ? (
                            <>
                              <ClipboardCheck size={14} /> Chấm bài
                            </>
                          ) : (
                            <>
                              <Eye size={14} /> Chi tiết
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger"
                          onClick={() => void handleDeleteResult(s.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination
          page={pagination.page}
          totalItems={filtered.length}
          pageSize={ADMIN_PAGE_SIZE}
          itemLabel="bài nộp"
          onPageChange={setPage}
        />
      </div>

      {detail && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Chi tiết bài làm"
        >
          <div className="admin-modal">
            <div className="admin-modal__head">
              <div>
                <h3 style={{ margin: 0 }}>
                  📋 Bài làm: {detail.submission.studentName} (
                  {detail.submission.studentCode ? `SBD: ${detail.submission.studentCode} · ` : ''}
                  {detail.submission.studentClass || '—'})
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
                  {detail.submission.examTitle} · Điểm hiện tại:{' '}
                  <strong>
                    {detail.submission.score}/{detail.submission.totalPoints}
                  </strong>{' '}
                  ({detail.submission.percentage}%) · Thời gian:{' '}
                  <strong>{formatDurationMinSec(detail.submission.timeSpentSeconds)}</strong> · Nộp
                  lúc:{' '}
                  <strong>
                    {formatVietnamDateTime(
                      detail.submission.submittedAt ?? detail.submission.createdAt,
                    )}
                  </strong>
                  {(detail.submission.tabSwitchCount ?? 0) > 0 &&
                    ` · ⚠️ Chuyển tab: ${detail.submission.tabSwitchCount} lần`}
                </p>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setDetail(null)}
              >
                Đóng ×
              </button>
            </div>

            <div className="admin-q-list">
              {detail.questions.map((q, idx) => {
                const grade = detail.results.find((r) => r.questionId === q.id);
                const userAnswer = detail.answers[q.id] ?? '';
                const isEssay = q.type === 'tl';

                return (
                  <div
                    key={q.id}
                    className={`admin-q-item ${grade?.isCorrect === false ? 'has-error' : ''}`}
                  >
                    <div className="admin-q-head">
                      <div className="admin-q-badges">
                        <span className="admin-badge">Câu {idx + 1}</span>
                        <span className="admin-badge">{q.type.toUpperCase()}</span>
                        {grade && (
                          <span
                            className={`admin-badge ${
                              grade.isCorrect === null ? 'is-warn' : grade.isCorrect ? '' : 'is-err'
                            }`}
                          >
                            {grade.isCorrect === null
                              ? 'Chờ chấm'
                              : `${grade.pointsEarned}/${grade.maxPoints}đ`}
                          </span>
                        )}
                      </div>
                    </div>

                    <ExamMathContent content={q.question} />

                    <div
                      style={{
                        marginTop: '0.5rem',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '0.6rem',
                        background: '#f4faf6',
                        fontSize: '0.86rem',
                      }}
                    >
                      <strong>Trả lời của học sinh:</strong>{' '}
                      {isEssay ? (
                        <div style={{ marginTop: '0.35rem' }}>
                          <EssayAnswerView content={userAnswer} />
                        </div>
                      ) : userAnswer ? (
                        <ExamMathContent content={userAnswer} inline />
                      ) : (
                        <em style={{ color: '#64748b' }}>(Bỏ trống)</em>
                      )}
                      {q.correct_option && (
                        <div style={{ marginTop: '0.3rem', color: '#047857' }}>
                          <strong>Đáp án đúng:</strong> {q.correct_option}
                        </div>
                      )}
                    </div>

                    {isEssay && grade && (
                      <div
                        style={{
                          marginTop: '0.6rem',
                          padding: '0.7rem',
                          borderRadius: '0.65rem',
                          background: '#fffbeb',
                          border: '1px solid #fcd34d',
                        }}
                      >
                        <div className="admin-form-grid">
                          <label className="admin-field">
                            Điểm chấm tự luận (tối đa {grade.maxPoints})
                            <input
                              type="number"
                              step="0.25"
                              min={0}
                              max={grade.maxPoints}
                              value={essayGrades[q.id]?.points ?? ''}
                              onChange={(e) =>
                                setEssayGrades((prev) => ({
                                  ...prev,
                                  [q.id]: {
                                    points: e.target.value,
                                    feedback: prev[q.id]?.feedback ?? '',
                                  },
                                }))
                              }
                            />
                          </label>
                          <label className="admin-field">
                            Nhận xét của giáo viên
                            <input
                              value={essayGrades[q.id]?.feedback ?? ''}
                              onChange={(e) =>
                                setEssayGrades((prev) => ({
                                  ...prev,
                                  [q.id]: {
                                    points: prev[q.id]?.points ?? '',
                                    feedback: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Lời phê..."
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {detail.results.some((r) => r.type === 'tl') && (
              <div
                style={{
                  marginTop: '1rem',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.5rem',
                }}
              >
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  disabled={gradingBusy}
                  onClick={() => void handleSaveEssayGrades()}
                >
                  <ClipboardCheck size={15} />{' '}
                  {gradingBusy ? 'Đang lưu điểm...' : 'Lưu điểm tự luận'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
