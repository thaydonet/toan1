import { useMemo, useState } from 'react';
import type {
  AdminExamDetail,
  ExamBankImportSummary,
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
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Edit3,
  Plus,
  RefreshCw,
  Save,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import {
  hasDynamicTemplateTokens,
  processDynamicQuestion,
} from '../../lib/exam/dynamicQuestionEngine';
import { fromVietnamDateTimeLocalInput } from '../../lib/exam/formatters';
import { validateQuestionIssues } from '../../lib/exam/lenientQuizParser';
import { clearQuizBankCache } from '../../lib/exam/quizbankApi';
import ExamMathContent from '../exam/ExamMathContent';

export interface JsonBankImportDraft {
  enabled: boolean;
  grade: string;
  chapter: string;
  lesson: string;
  questionType: string;
  source?: string;
}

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
  isOfficialExam: boolean;
  openAt: string;
  closeAt: string;
  mcqPoints: number;
  saPoints: number;
  maxScore: number;
  randomPick: {
    mcq: string;
    msq: string;
    sa: string;
    tl: string;
  };
  password: string;
  clearPassword?: boolean;
  status: ExamStatus;
  isPublic: boolean;
  questions: ExamQuestion[];
  jsonBankImport?: JsonBankImportDraft;
}

interface QuestionReplacementMeta {
  groupLabel: string;
  remainingCount: number;
}

interface ExamDraftEditorProps {
  draft: ExamEditorDraft;
  onChange: (next: ExamEditorDraft) => void;
  mode: 'create' | 'edit';
  onSaved: (exam: AdminExamDetail) => void;
  onCancel?: () => void;
  getReplacementMeta?: (question: ExamQuestion) => QuestionReplacementMeta | null;
  onReplaceQuestion?: (index: number) => void;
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
  getReplacementMeta,
  onReplaceQuestion,
}: ExamDraftEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [previewSeedTick, setPreviewSeedTick] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedExam, setSavedExam] = useState<AdminExamDetail | null>(null);
  const [savedBankImport, setSavedBankImport] = useState<ExamBankImportSummary | null>(null);
  const [savedBankImportError, setSavedBankImportError] = useState('');
  const [copied, setCopied] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(true);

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
    setSavedBankImport(null);
    setSavedBankImportError('');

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
      const parsePick = (raw: string): number | null => {
        const n = Number.parseInt(raw.trim(), 10);
        return Number.isInteger(n) && n > 0 ? n : null;
      };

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
        isOfficialExam: draft.isOfficialExam,
        openAt: fromVietnamDateTimeLocalInput(draft.openAt),
        closeAt: fromVietnamDateTimeLocalInput(draft.closeAt),
        examConfig: {
          scoring: {
            mcqPoints: draft.mcqPoints > 0 ? draft.mcqPoints : 0.25,
            saPoints: draft.saPoints > 0 ? draft.saPoints : 0.5,
            maxScore: draft.maxScore > 0 ? draft.maxScore : 10,
          },
          randomPick: {
            mcq: parsePick(draft.randomPick.mcq),
            msq: parsePick(draft.randomPick.msq),
            sa: parsePick(draft.randomPick.sa),
            tl: parsePick(draft.randomPick.tl),
          },
        },
        status: draft.status,
        isPublic: draft.isPublic,
        questions: draft.questions,
      };

      if (draft.sourceType === 'json') {
        const bankOpts = draft.jsonBankImport;
        const enabled = bankOpts ? bankOpts.enabled : true;
        const resolvedSource = (bankOpts?.source?.trim() || draft.title.trim()).slice(0, 200);
        payload.bankImport = enabled
          ? {
              enabled: true,
              grade: bankOpts?.grade?.trim() || '',
              chapter: bankOpts?.chapter?.trim() || '',
              lesson: bankOpts?.lesson?.trim() || '',
              questionType: bankOpts?.questionType?.trim() || '',
              ...(resolvedSource ? { source: resolvedSource } : {}),
            }
          : { enabled: false };
      }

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
        const res = await apiRequest<{
          exam: AdminExamDetail;
          bankImport?: ExamBankImportSummary;
          bankImportError?: string;
        }>('/api/v1/admin/exams', {
          method: 'POST',
          body: payload,
        });
        if (res.bankImport && res.bankImport.insertedCount > 0) {
          clearQuizBankCache();
        }
        setSavedExam(res.exam);
        setSavedBankImport(res.bankImport ?? null);
        setSavedBankImportError(res.bankImportError ?? '');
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
                {savedBankImport && savedBankImport.insertedCount > 0 && (
                  <span style={{ display: 'block', marginTop: '0.25rem', fontSize: '0.84rem' }}>
                    {savedBankImport.scope === 'teacher'
                      ? `👩‍🏫 Đã ghi ${savedBankImport.insertedCount} câu hỏi từ JSON vào Ngân hàng GV (cá nhân)`
                      : `☁️ Đã ghi ${savedBankImport.insertedCount} câu hỏi từ JSON vào Ngân hàng D1`}
                    {' ('}
                    {[
                      savedBankImport.grade,
                      savedBankImport.chapter,
                      savedBankImport.lesson,
                      savedBankImport.questionType,
                    ]
                      .filter(Boolean)
                      .join(' › ')}
                    {').'}
                  </span>
                )}
                {savedBankImportError && (
                  <span
                    style={{
                      display: 'block',
                      marginTop: '0.25rem',
                      fontSize: '0.84rem',
                      color: '#b45309',
                    }}
                  >
                    ⚠️ Đề thi đã tạo nhưng ghi vào Ngân hàng D1 gặp lỗi: {savedBankImportError}
                  </span>
                )}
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
            Mô tả ngắn
            <input
              value={draft.description}
              onChange={(e) => onChange({ ...draft, description: e.target.value })}
              placeholder="Ghi chú nội dung ôn tập..."
            />
          </label>
        </div>

        {/* Official Exam vs Practice Mode + Schedule + Visibility (matching reference UI) */}
        <div className="admin-official-box">
          <label className="admin-official-toggle">
            <input
              type="checkbox"
              checked={draft.isOfficialExam}
              onChange={(e) => onChange({ ...draft, isOfficialExam: e.target.checked })}
            />
            <span>
              <strong>
                📝 Tổ chức Ca thi chính thức (Lấy điểm, điền SBD/Lớp, lưu kết quả &amp; giám sát
                chuyển tab)
              </strong>
              <small>
                Bỏ chọn = <strong>Chế độ Luyện tập tự do</strong> (không điền thông tin học sinh,
                chỉ hiện điểm cho học sinh xem, không lưu vào D1). Khi bật = yêu cầu Họ tên, SBD,
                Lớp và lưu bảng điểm CSV.
              </small>
            </span>
          </label>

          <div className="admin-official-grid">
            <label className="admin-field">
              🔒 Mật khẩu đề thi (tùy chọn)
              <input
                type="text"
                value={draft.password}
                onChange={(e) =>
                  onChange({ ...draft, password: e.target.value, clearPassword: false })
                }
                placeholder={mode === 'edit' ? 'Giữ nguyên nếu để trống' : 'Để trống = không khóa'}
              />
            </label>

            <label className="admin-field">
              🟢 Giờ mở ca thi (tùy chọn)
              <input
                type="datetime-local"
                value={draft.openAt}
                onChange={(e) => onChange({ ...draft, openAt: e.target.value })}
              />
            </label>

            <label className="admin-field">
              🔴 Giờ đóng ca thi (tùy chọn)
              <input
                type="datetime-local"
                value={draft.closeAt}
                onChange={(e) => onChange({ ...draft, closeAt: e.target.value })}
              />
            </label>

            <label className="admin-field">
              🔁 Giới hạn lượt thi / HS
              <input
                type="number"
                min={0}
                max={100}
                value={draft.maxAttempts === 0 ? '' : draft.maxAttempts}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  onChange({
                    ...draft,
                    maxAttempts: raw === '' ? 0 : Math.max(0, Math.min(100, Number(raw) || 0)),
                  });
                }}
                placeholder="Không giới hạn"
              />
            </label>
          </div>

          <label className="admin-field admin-official-visibility">
            👁️ Chế độ công bố đáp án &amp; lời giải sau khi học sinh nộp bài
            <select
              value={`${draft.showResultsMode}:${draft.showCorrectAnswers ? '1' : '0'}`}
              onChange={(e) => {
                const [nextMode, nextCorrect] = e.target.value.split(':') as [
                  ExamShowResultsMode,
                  string,
                ];
                onChange({
                  ...draft,
                  showResultsMode: nextMode,
                  showCorrectAnswers: nextCorrect === '1',
                });
              }}
            >
              <option value="immediate:1">
                ✅ Xem đáp án &amp; lời giải chi tiết ngay sau khi nộp bài (Mặc định)
              </option>
              <option value="immediate:0">
                📊 Chỉ xem điểm ngay sau khi nộp (ẩn đáp án &amp; lời giải)
              </option>
              <option value="after_deadline:1">
                ⏳ Xem điểm ngay, mở đáp án sau khi hết giờ đóng ca thi
              </option>
              <option value="never:0">🙈 Ẩn toàn bộ kết quả (chỉ giáo viên xem)</option>
            </select>
          </label>
        </div>

        {/* Collapsible Scoring Scale & Random K-Question Draw */}
        <div className="admin-advanced-box">
          <button
            type="button"
            className="admin-advanced-head"
            onClick={() => setAdvancedOpen((v) => !v)}
            aria-expanded={advancedOpen}
          >
            <span>⚙️ CẤU HÌNH THANG ĐIỂM (TỰ ĐỘNG THEO MÔN) &amp; BỐC NGẪU NHIÊN CÂU HỎI</span>
            {advancedOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {advancedOpen && (
            <div className="admin-advanced-body">
              <div className="admin-score-box">
                <div className="admin-score-head">
                  <strong>🏆 CẤU HÌNH ĐIỂM SỐ</strong>
                  <span>Đúng/Sai 4 ý: 1 ý = 0.1đ · 2 ý = 0.25đ · 3 ý = 0.5đ · 4 ý = 1.0đ</span>
                </div>
                <div className="admin-score-grid">
                  <label className="admin-field">
                    Điểm mỗi câu MCQ / câu con
                    <input
                      type="number"
                      step="0.05"
                      min="0.05"
                      max="20"
                      value={draft.mcqPoints}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          mcqPoints: Math.max(0.05, Number(e.target.value) || 0.25),
                        })
                      }
                    />
                  </label>
                  <label className="admin-field">
                    Điểm mỗi câu Trả lời ngắn (sa)
                    <input
                      type="number"
                      step="0.05"
                      min="0.05"
                      max="20"
                      value={draft.saPoints}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          saPoints: Math.max(0.05, Number(e.target.value) || 0.5),
                        })
                      }
                    />
                  </label>
                  <label className="admin-field">
                    Thang điểm tối đa toàn bài
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="100"
                      value={draft.maxScore}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          maxScore: Math.max(1, Number(e.target.value) || 10),
                        })
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="admin-random-box">
                <div className="admin-random-head">
                  <strong>
                    🎲 BỐC NGẪU NHIÊN K CÂU TỪ KHO CÂU HỎI CỦA ĐỀ CHO MỖI LƯỢT LÀM BÀI
                  </strong>
                  <button
                    type="button"
                    className="admin-link-btn"
                    onClick={() =>
                      onChange({
                        ...draft,
                        randomPick: { mcq: '', msq: '', sa: '', tl: '' },
                      })
                    }
                  >
                    Xóa trắng
                  </button>
                </div>
                <div className="admin-random-grid">
                  <label className="admin-random-item">
                    <span>TN 4 lựa chọn (mcq)</span>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      placeholder="Tất cả"
                      value={draft.randomPick.mcq}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          randomPick: { ...draft.randomPick, mcq: e.target.value },
                        })
                      }
                    />
                  </label>
                  <label className="admin-random-item">
                    <span>Đúng/Sai 4 ý (msq)</span>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      placeholder="Tất cả"
                      value={draft.randomPick.msq}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          randomPick: { ...draft.randomPick, msq: e.target.value },
                        })
                      }
                    />
                  </label>
                  <label className="admin-random-item">
                    <span>Trả lời ngắn (sa)</span>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      placeholder="Tất cả"
                      value={draft.randomPick.sa}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          randomPick: { ...draft.randomPick, sa: e.target.value },
                        })
                      }
                    />
                  </label>
                  <label className="admin-random-item">
                    <span>Tự luận (tl)</span>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      placeholder="Tất cả"
                      value={draft.randomPick.tl}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          randomPick: { ...draft.randomPick, tl: e.target.value },
                        })
                      }
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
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
            const isDyn = Boolean(q.is_dynamic || hasDynamicTemplateTokens(q));
            const previewed =
              !isEditing && isDyn && hasDynamicTemplateTokens(q)
                ? processDynamicQuestion(
                    {
                      question: q.question,
                      option_a: q.option_a,
                      option_b: q.option_b,
                      option_c: q.option_c,
                      option_d: q.option_d,
                      correct_option: q.correct_option,
                      explanation: q.explanation,
                      isDynamic: true,
                    },
                    { seed: previewSeedTick * 1009 + index + 17 },
                  )
                : null;
            const shownQuestion = previewed?.question ?? q.question;
            const shownCorrect = previewed?.correct_option ?? q.correct_option;
            const shownExplanation = previewed?.explanation ?? q.explanation;
            const replacementMeta =
              onReplaceQuestion && getReplacementMeta ? getReplacementMeta(q) : null;

            return (
              <article
                key={`${q.id}-${index}`}
                className={`admin-q-item ${hasError ? 'has-error' : ''}`}
              >
                <div className="admin-q-head">
                  <div className="admin-q-badges">
                    <span className="admin-badge">Câu {index + 1}</span>
                    <span className="admin-badge">{q.type.toUpperCase()}</span>
                    {isDyn && <span className="admin-badge">✨ Động</span>}
                    {q.bank_question_id && (
                      <span className="admin-badge">Bank #{q.bank_question_id}</span>
                    )}
                    {shownCorrect && <span className="admin-badge">Đáp án: {shownCorrect}</span>}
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
                    {replacementMeta && onReplaceQuestion && (
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary"
                        disabled={replacementMeta.remainingCount === 0}
                        onClick={() => {
                          if (editingIndex === index) setEditingIndex(null);
                          onReplaceQuestion(index);
                        }}
                        title={
                          replacementMeta.remainingCount > 0
                            ? `Lấy ngẫu nhiên câu khác cùng nhóm "${replacementMeta.groupLabel}" (còn ${replacementMeta.remainingCount} câu)`
                            : `Không còn câu khác cùng loại trong nhóm "${replacementMeta.groupLabel}"`
                        }
                      >
                        <Shuffle size={13} /> Thay câu khác
                      </button>
                    )}
                    {isDyn && !isEditing && (
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary"
                        onClick={() => setPreviewSeedTick((t) => t + 1)}
                        title="Sinh biến số thử khác"
                      >
                        <RefreshCw size={13} /> Sinh biến mới
                      </button>
                    )}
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
                    <ExamMathContent content={shownQuestion} />
                    {(q.type === 'mcq' || q.type === 'msq') && (
                      <div
                        className="admin-form-grid"
                        style={{ marginTop: '0.5rem', gap: '0.35rem' }}
                      >
                        {(['a', 'b', 'c', 'd'] as const).map((l) => {
                          const field = `option_${l}` as const;
                          const text = previewed?.[field] ?? q[field];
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
                    {shownExplanation && (
                      <details
                        style={{ marginTop: '0.45rem', fontSize: '0.84rem', color: '#435b50' }}
                      >
                        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Lời giải</summary>
                        <ExamMathContent content={shownExplanation} />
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
