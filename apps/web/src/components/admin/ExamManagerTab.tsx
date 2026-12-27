import { useEffect, useMemo, useState } from 'react';
import type { AdminExamDetail, AdminExamSummary } from '@toan1/shared';
import { Check, Copy, Edit3, ExternalLink, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { toVietnamDateTimeLocalInput } from '../../lib/exam/formatters';
import { ADMIN_PAGE_SIZE, AdminPagination, paginateItems } from './AdminPagination';
import { ExamDraftEditor, type ExamEditorDraft } from './ExamDraftEditor';

export function ExamManagerTab() {
  const [exams, setExams] = useState<AdminExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState<ExamEditorDraft | null>(null);

  const loadExams = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ items: AdminExamSummary[] }>('/api/v1/admin/exams');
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return exams;
    return exams.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.grade.toLowerCase().includes(q) ||
        e.slug.toLowerCase().includes(q),
    );
  }, [exams, search]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const pagination = useMemo(
    () => paginateItems(filtered, page, ADMIN_PAGE_SIZE),
    [filtered, page],
  );

  const handleDelete = async (exam: AdminExamSummary) => {
    if (!window.confirm(`Bạn có chắc muốn xóa đề "${exam.title}" và toàn bộ bài nộp liên quan?`)) {
      return;
    }
    try {
      await apiRequest(`/api/v1/admin/exams/${exam.id}`, { method: 'DELETE' });
      setExams((prev) => prev.filter((item) => item.id !== exam.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xóa được đề thi.');
    }
  };

  const openEditor = async (examSummary: AdminExamSummary) => {
    setError('');
    setLoadingEditId(examSummary.id);
    try {
      const res = await apiRequest<{ exam: AdminExamDetail }>(
        `/api/v1/admin/exams/${encodeURIComponent(examSummary.id)}`,
      );
      const exam = res.exam;
      const scoring = exam.examConfig?.scoring;
      const pick = exam.examConfig?.randomPick;
      setEditingDraft({
        id: exam.id,
        slug: exam.slug,
        title: exam.title,
        description: exam.description ?? '',
        grade: exam.grade,
        sourceType: exam.sourceType,
        timeLimitMinutes: exam.timeLimitMinutes,
        maxAttempts: exam.maxAttempts,
        shuffleQuestions: exam.shuffleQuestions,
        shuffleOptions: exam.shuffleOptions,
        showResultsMode: exam.showResultsMode,
        showCorrectAnswers: exam.showCorrectAnswers,
        isOfficialExam: exam.isOfficialExam ?? true,
        openAt: toVietnamDateTimeLocalInput(exam.openAt),
        closeAt: toVietnamDateTimeLocalInput(exam.closeAt),
        mcqPoints: scoring?.mcqPoints ?? 0.25,
        saPoints: scoring?.saPoints ?? 0.5,
        maxScore: scoring?.maxScore ?? 10,
        randomPick: {
          mcq: pick?.mcq ? String(pick.mcq) : '',
          msq: pick?.msq ? String(pick.msq) : '',
          sa: pick?.sa ? String(pick.sa) : '',
          tl: pick?.tl ? String(pick.tl) : '',
        },
        password: '',
        clearPassword: false,
        status: exam.status,
        isPublic: exam.isPublic,
        questions: exam.questions ?? [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được chi tiết đề thi để chỉnh sửa.');
    } finally {
      setLoadingEditId(null);
    }
  };

  return (
    <div className="admin-card">
      <div className="admin-q-head" style={{ marginBottom: '0.85rem' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>📚 Quản lý Đề thi ({exams.length})</h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
            Chỉnh sửa câu hỏi, cài đặt thời gian, mật khẩu, hoặc copy link gửi học sinh làm bài.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => void loadExams()}
        >
          <RefreshCw size={14} /> Làm mới
        </button>
      </div>

      {error && <div className="admin-alert is-error">{error}</div>}

      <label className="admin-field" style={{ maxWidth: 380, marginBottom: '0.85rem' }}>
        Tìm kiếm đề thi
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tên đề, lớp, slug..."
        />
      </label>

      {loading ? (
        <p style={{ textAlign: 'center', padding: '1.5rem' }}>Đang tải danh sách đề...</p>
      ) : filtered.length === 0 ? (
        <p style={{ textAlign: 'center', padding: '1.5rem', color: '#5c756a' }}>
          Chưa có đề thi nào.
        </p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên đề thi</th>
                <th>Lớp / Nguồn</th>
                <th>Số câu</th>
                <th>Thời gian</th>
                <th>Bài nộp</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {pagination.items.map((exam) => {
                const examUrl =
                  typeof window !== 'undefined'
                    ? `${window.location.origin}/thi-toan/lam-bai/?slug=${encodeURIComponent(exam.slug)}`
                    : `/thi-toan/lam-bai/?slug=${encodeURIComponent(exam.slug)}`;

                return (
                  <tr key={exam.id}>
                    <td>
                      <strong>{exam.title}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#5c756a' }}>
                        {exam.hasPassword ? '🔒 Có mật khẩu · ' : ''}
                        {exam.viewCount} lượt xem
                      </div>
                    </td>
                    <td>
                      <span className="admin-badge">{exam.grade}</span>{' '}
                      <span className="admin-badge">{exam.sourceType}</span>
                    </td>
                    <td>{exam.questionCount} câu</td>
                    <td>{exam.timeLimitMinutes > 0 ? `${exam.timeLimitMinutes} phút` : 'Tự do'}</td>
                    <td>{exam.submissionCount ?? 0}</td>
                    <td>
                      <span
                        className={`admin-badge ${exam.status === 'published' ? '' : 'is-warn'}`}
                      >
                        {exam.status === 'published' ? 'Công khai' : exam.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          title="Copy link thi"
                          onClick={() => {
                            void navigator.clipboard?.writeText(examUrl);
                            setCopiedId(exam.id);
                            window.setTimeout(() => setCopiedId(null), 1800);
                          }}
                        >
                          {copiedId === exam.id ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                        <a
                          href={`/thi-toan/lam-bai/?slug=${encodeURIComponent(exam.slug)}`}
                          className="admin-btn admin-btn-secondary"
                          title="Mở trang thi"
                        >
                          <ExternalLink size={13} />
                        </a>
                        <a
                          href={`/dau-truong-toan/phong/?host=1&examId=${encodeURIComponent(exam.id)}`}
                          className="admin-btn admin-btn-secondary"
                          title="Mở phòng Game Show PIN 6 số từ đề này"
                        >
                          🎮 Game Show PIN
                        </a>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          disabled={loadingEditId === exam.id}
                          onClick={() => void openEditor(exam)}
                        >
                          <Edit3 size={13} /> {loadingEditId === exam.id ? 'Đang tải...' : 'Sửa'}
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger"
                          onClick={() => void handleDelete(exam)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <AdminPagination
        page={pagination.page}
        totalItems={filtered.length}
        pageSize={ADMIN_PAGE_SIZE}
        itemLabel="đề thi"
        onPageChange={setPage}
      />

      {editingDraft && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Sửa đề thi"
        >
          <div className="admin-modal">
            <div className="admin-modal__head">
              <h3 style={{ margin: 0 }}>✏️ Chỉnh sửa đề thi</h3>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setEditingDraft(null)}
              >
                Đóng ×
              </button>
            </div>
            <ExamDraftEditor
              draft={editingDraft}
              onChange={setEditingDraft}
              mode="edit"
              onCancel={() => setEditingDraft(null)}
              onSaved={(updated) => {
                setExams((prev) =>
                  prev.map((e) =>
                    e.id === updated.id ? { ...updated, submissionCount: e.submissionCount } : e,
                  ),
                );
                setEditingDraft(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
