import { useMemo, useState } from 'react';
import type {
  AdminExamDetail,
  ExamDifficulty,
  ExamQuestion,
  ExamQuestionType,
  ExamShowResultsMode,
  ExamSourceType,
  ExamStatus,
} from '@toan1/shared';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Edit3,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { validateQuestionIssues } from '../../lib/exam/lenientQuizParser';
import ExamMathContent from '../exam/ExamMathContent';

export interface ExamEditorDraft {
  id?: string;
  slug?: string;
  title: string;
  description: string;
  grade: string;
  sourceType: ExamSourceType;
  timeLimitMinutes: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsMode: ExamShowResultsMode;
  showCorrectAnswers: boolean;
  password: string;
  clearPassword?: boolean;
  status: ExamStatus;
  isPublic: boolean;
  questions: ExamQuestion[];
}

interface ExamDraftEditorProps {
  draft: ExamEditorDraft;
  onChange: (next: ExamEditorDraft) => void;
  mode: 'create' | 'edit';
  onSaved: (exam: AdminExamDetail) => void;
  onCancel?: () => void;
}

const GRADE_OPTIONS = [
  'Lớp 1',
  'Lớp 2',
  'Lớp 3',
  'Lớp 4',
  'Lớp 5',
  'Lớp 6',
  'Lớp 7',
  'Lớp 8',
  'Lớp 9',
  'Lớp 10',
  'Lớp 11',
  'Lớp 12',
  'Khác',
];

function createEmptyQuestion(): ExamQuestion {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'mcq',
    question: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_option: 'A',
    explanation: '',
    difficulty: 'medium',
  };
}

export function ExamDraftEditor({
  draft,
  onChange,
  mode,
  onSaved,
  onCancel,
}: ExamDraftEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedExam, setSavedExam] = useState<AdminExamDetail | null>(null);
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const counts = { mcq: 0, msq: 0, sa: 0, tl: 0, errors: 0, warnings: 0 };
    for (const q of draft.questions) {
      counts[q.type] += 1;
      for (const issue of validateQuestionIssues(q)) {
        if (issue.severity === 'error') counts.errors += 1;
        else counts.warnings += 1;
      }
    }
    return counts;
  }, [draft.questions]);

  const updateQuestion = (index: number, patch: Partial<ExamQuestion>) => {
    const next = [...draft.questions];
    const current = next[index];
    if (!current) return;
    next[index] = { ...current, ...patch };
    onChange({ ...draft, questions: next });
  };

  const moveQuestion = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.questions.length) return;
    const next = [...draft.questions];
    const a = next[index]!;
    const b = next[target]!;
    next[index] = b;
    next[target] = a;
    onChange({ ...draft, questions: next });
    setEditingIndex(target);
  };

  const removeQuestion = (index: number) => {
    const next = draft.questions.filter((_, i) => i !== index);
    onChange({ ...draft, questions: next });
    if (editingIndex === index) setEditingIndex(null);
  };

  const addNewQuestion = () => {
    const next = [...draft.questions, createEmptyQuestion()];
    onChange({ ...draft, questions: next });
    setEditingIndex(next.length - 1);
  };

  const handleExportJson = () => {
    const payload = {
      title: draft.title,
      description: draft.description,
      time_limit_minutes: draft.timeLimitMinutes,
      questions: draft.questions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(draft.title || 'de-thi').replace(/\s+/g, '-').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = async () => {
    setError('');
    setSavedExam(null);

    if (draft.title.trim().length < 3) {
      setError('Vui lòng nhập tên đề thi (tối thiểu 3 ký tự).');
      return;
    }
    if (draft.questions.length === 0) {
      setError('Đề thi chưa có câu hỏi nào.');
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: draft.title.trim(),
        description: draft.description.trim(),
        grade: draft.grade,
        subject: 'Toán',
        sourceType: draft.sourceType,
        timeLimitMinutes: draft.timeLimitMinutes,
        maxAttempts: draft.maxAttempts,
        shuffleQuestions: draft.shuffleQuestions,
        shuffleOptions: draft.shuffleOptions,
        showResultsMode: draft.showResultsMode,
        showCorrectAnswers: draft.showCorrectAnswers,
        status: draft.status,
        isPublic: draft.isPublic,
        questions: draft.questions,
      };

      if (draft.clearPassword) {
        payload.password = null;
      } else if (draft.password.trim()) {
        payload.password = draft.password.trim();
      }

      if (mode === 'edit' && draft.id) {
        const res = await apiRequest<{ exam: AdminExamDetail }>(`/api/v1/admin/exams/${draft.id}`, {
          method: 'PUT',
          body: payload,
        });
        setSavedExam(res.exam);
        onSaved(res.exam);
      } else {
        const res = await apiRequest<{ exam: AdminExamDetail }>('/api/v1/admin/exams', {
          method: 'POST',
          body: payload,
        });
        setSavedExam(res.exam);
        onSaved(res.exam);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu đề thi.');
    } finally {
      setSaving(false);
    }
  };

  const examLink =
    savedExam && typeof window !== 'undefined'
      ? `${window.location.origin}/thi-toan/lam-bai/?slug=${encodeURIComponent(savedExam.slug)}`
      : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="admin-card">
        <div className="admin-q-head" style={{ marginBottom: '0.85rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
              ⚙️ Cấu hình &amp; Xuất bản đề thi ({draft.questions.length} câu)
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
              TN: {stats.mcq} · Đúng/Sai: {stats.msq} · Trả lời ngắn: {stats.sa} · Tự luận:{' '}
              {stats.tl}
              {stats.errors > 0 && ` · ⚠️ ${stats.errors} lỗi cần sửa`}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={handleExportJson}
            >
              <Download size={14} /> Tải JSON
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={addNewQuestion}
            >
              <Plus size={14} /> Thêm câu
            </button>
            {onCancel && (
              <button type="button" className="admin-btn admin-btn-secondary" onClick={onCancel}>
                Đóng
              </button>
            )}
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              <Save size={15} />{' '}
              {saving ? 'Đang lưu...' : mode === 'edit' ? 'Cập nhật đề thi' : 'Xuất bản đề lên D1'}
            </button>
          </div>
        </div>

        {error && <div className="admin-alert is-error">{error}</div>}

        {savedExam && (
          <div className="admin-alert is-success">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
              }}
            >
              <span>
                ✅ Đã lưu đề thi <strong>{savedExam.title}</strong> lên Cloudflare D1!
              </span>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => {
                    void navigator.clipboard?.writeText(examLink);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Đã copy link' : 'Copy link thi'}
                </button>
                <a
                  href={`/thi-toan/lam-bai/?slug=${encodeURIComponent(savedExam.slug)}`}
                  className="admin-btn admin-btn-primary"
                >
                  Mở trang thi
                </a>
              </div>
            </div>
          </div>
        )}

        <div className="admin-form-grid">
          <label className="admin-field">
            Tên đề thi *
            <input
              value={draft.title}
              onChange={(e) => onChange({ ...draft, title: e.target.value })}
              placeholder="Ví dụ: Đề thi thử Toán 12 lần 1"
            />
          </label>

          <label className="admin-field">
            Khối lớp
            <select
              value={draft.grade}
              onChange={(e) => onChange({ ...draft, grade: e.target.value })}
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-field">
            Thời gian (phút, 0 = không giới hạn)
            <input
              type="number"
              min={0}
              max={360}
              value={draft.timeLimitMinutes}
              onChange={(e) =>
                onChange({ ...draft, timeLimitMinutes: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </label>

          <label className="admin-field">
            Số lượt làm tối đa
            <input
              type="number"
              min={1}
              max={20}
              value={draft.maxAttempts}
              onChange={(e) =>
                onChange({
                  ...draft,
                  maxAttempts: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                })
              }
            />
          </label>

          <label className="admin-field">
            Hiển thị kết quả
            <select
              value={draft.showResultsMode}
              onChange={(e) =>
                onChange({ ...draft, showResultsMode: e.target.value as ExamShowResultsMode })
              }
            >
              <option value="immediate">Xem điểm ngay sau khi nộp</option>
              <option value="after_deadline">Sau khi kết thúc</option>
              <option value="never">Ẩn điểm (chỉ lưu bài)</option>
            </select>
          </label>

          <label className="admin-field">
            Trạng thái đề
            <select
              value={draft.status}
              onChange={(e) => onChange({ ...draft, status: e.target.value as ExamStatus })}
            >
              <option value="published">Công khai (Published)</option>
              <option value="draft">Bản nháp (Draft)</option>
              <option value="archived">Lưu trữ (Archived)</option>
            </select>
          </label>

          <label className="admin-field">
            Mật khẩu đề thi (tùy chọn)
            <input
              type="text"
              value={draft.password}
              onChange={(e) =>
                onChange({ ...draft, password: e.target.value, clearPassword: false })
              }
              placeholder={
                mode === 'edit' ? 'Để trống nếu giữ nguyên mật khẩu cũ' : 'Không bắt buộc'
              }
            />
          </label>

          <label className="admin-field">
            Mô tả ngắn
            <input
              value={draft.description}
              onChange={(e) => onChange({ ...draft, description: e.target.value })}
              placeholder="Ghi chú nội dung ôn tập..."
            />
          </label>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            marginTop: '0.85rem',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <input
              type="checkbox"
              checked={draft.shuffleQuestions}
              onChange={(e) => onChange({ ...draft, shuffleQuestions: e.target.checked })}
            />
            Trộn thứ tự câu hỏi
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <input
              type="checkbox"
              checked={draft.shuffleOptions}
              onChange={(e) => onChange({ ...draft, shuffleOptions: e.target.checked })}
            />
            Trộn đáp án A/B/C/D (MCQ)
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <input
              type="checkbox"
              checked={draft.showCorrectAnswers}
              onChange={(e) => onChange({ ...draft, showCorrectAnswers: e.target.checked })}
            />
            Hiện đáp án &amp; lời giải sau khi nộp
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <input
              type="checkbox"
              checked={draft.isPublic}
              onChange={(e) => onChange({ ...draft, isPublic: e.target.checked })}
            />
            Hiển thị trên trang /thi-toan/
          </label>
          {mode === 'edit' && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <input
                type="checkbox"
                checked={Boolean(draft.clearPassword)}
                onChange={(e) =>
                  onChange({ ...draft, clearPassword: e.target.checked, password: '' })
                }
              />
              Xóa mật khẩu đề thi
            </label>
          )}
        </div>
      </div>

      {/* Questions Preview & Inline Editor */}
      {draft.questions.length === 0 ? (
        <div
          className="admin-card"
          style={{ textAlign: 'center', color: '#566f63', padding: '2rem' }}
        >
          Chưa có câu hỏi nào trong bản nháp đề thi. Hãy chọn từ 6 nguồn bên trên hoặc bấm &ldquo;+
          Thêm câu&rdquo;.
        </div>
      ) : (
        <div className="admin-q-list">
          {draft.questions.map((q, index) => {
            const issues = validateQuestionIssues(q);
            const hasError = issues.some((i) => i.severity === 'error');
            const isEditing = editingIndex === index;

            return (
              <article
                key={`${q.id}-${index}`}
                className={`admin-q-item ${hasError ? 'has-error' : ''}`}
              >
                <div className="admin-q-head">
                  <div className="admin-q-badges">
                    <span className="admin-badge">Câu {index + 1}</span>
                    <span className="admin-badge">{q.type.toUpperCase()}</span>
                    {q.correct_option && (
                      <span className="admin-badge">Đáp án: {q.correct_option}</span>
                    )}
                    {issues.map((issue, idx) => (
                      <span
                        key={idx}
                        className={`admin-badge ${issue.severity === 'error' ? 'is-err' : 'is-warn'}`}
                      >
                        <AlertTriangle size={12} /> {issue.message}
                      </span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => moveQuestion(index, -1)}
                      disabled={index === 0}
                      title="Đưa lên"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => moveQuestion(index, 1)}
                      disabled={index === draft.questions.length - 1}
                      title="Đưa xuống"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => setEditingIndex(isEditing ? null : index)}
                    >
                      <Edit3 size={13} /> {isEditing ? 'Xong' : 'Sửa'}
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger"
                      onClick={() => removeQuestion(index)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <div className="admin-form-grid">
                      <label className="admin-field">
                        Loại câu hỏi
                        <select
                          value={q.type}
                          onChange={(e) =>
                            updateQuestion(index, { type: e.target.value as ExamQuestionType })
                          }
                        >
                          <option value="mcq">Trắc nghiệm (MCQ)</option>
                          <option value="msq">Đúng / Sai (MSQ)</option>
                          <option value="sa">Trả lời ngắn (SA)</option>
                          <option value="tl">Tự luận (TL)</option>
                        </select>
                      </label>
                      <label className="admin-field">
                        Độ khó
                        <select
                          value={q.difficulty ?? 'medium'}
                          onChange={(e) =>
                            updateQuestion(index, {
                              difficulty: e.target.value as ExamDifficulty,
                            })
                          }
                        >
                          <option value="easy">Nhận biết (Easy)</option>
                          <option value="medium">Thông hiểu (Medium)</option>
                          <option value="hard">Vận dụng (Hard)</option>
                        </select>
                      </label>
                      <label className="admin-field">
                        Đáp án đúng
                        <input
                          value={q.correct_option ?? ''}
                          onChange={(e) =>
                            updateQuestion(index, { correct_option: e.target.value })
                          }
                          placeholder={
                            q.type === 'mcq'
                              ? 'A, B, C hoặc D'
                              : q.type === 'msq'
                                ? 'Ví dụ: A,C (hoặc trống nếu sai hết)'
                                : 'Đáp án đúng (nhiều đáp án cách nhau bởi ;)'
                          }
                        />
                      </label>
                    </div>

                    <label className="admin-field">
                      Nội dung câu hỏi (hỗ trợ LaTeX $...$ và HTML)
                      <textarea
                        rows={3}
                        value={q.question}
                        onChange={(e) => updateQuestion(index, { question: e.target.value })}
                      />
                    </label>

                    {(q.type === 'mcq' || q.type === 'msq') && (
                      <div className="admin-form-grid">
                        {(['a', 'b', 'c', 'd'] as const).map((letter) => {
                          const field = `option_${letter}` as const;
                          return (
                            <label key={letter} className="admin-field">
                              Phương án {letter.toUpperCase()}
                              <input
                                value={q[field] ?? ''}
                                onChange={(e) => updateQuestion(index, { [field]: e.target.value })}
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}

                    <label className="admin-field">
                      Lời giải chi tiết
                      <textarea
                        rows={2}
                        value={q.explanation ?? ''}
                        onChange={(e) => updateQuestion(index, { explanation: e.target.value })}
                      />
                    </label>
                  </div>
                ) : (
                  <div>
                    <ExamMathContent content={q.question} />
                    {(q.type === 'mcq' || q.type === 'msq') && (
                      <div
                        className="admin-form-grid"
                        style={{ marginTop: '0.5rem', gap: '0.35rem' }}
                      >
                        {(['a', 'b', 'c', 'd'] as const).map((l) => {
                          const text = q[`option_${l}`];
                          if (!text) return null;
                          return (
                            <div
                              key={l}
                              style={{
                                padding: '0.35rem 0.55rem',
                                borderRadius: '0.5rem',
                                background: '#f4faf6',
                                fontSize: '0.86rem',
                              }}
                            >
                              <strong>{q.type === 'msq' ? `${l})` : `${l.toUpperCase()}.`}</strong>{' '}
                              <ExamMathContent content={text} inline />
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {q.explanation && (
                      <details
                        style={{ marginTop: '0.45rem', fontSize: '0.84rem', color: '#435b50' }}
                      >
                        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Lời giải</summary>
                        <ExamMathContent content={q.explanation} />
                      </details>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
