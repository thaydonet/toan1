import { useState, type SyntheticEvent } from 'react';
import type { AdminExamDetail, ExamShowResultsMode } from '@toan1/shared';
import { CheckCircle2, Copy, ExternalLink, X } from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import { sortQuestionsByMode } from '../../../lib/exam/bankRandomBuilder';
import { toExamQuestion, type QuizBankQuestion } from '../../../lib/exam/quizbankApi';

interface QuickCreateExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedQuestions: QuizBankQuestion[];
  defaultTitle: string;
  defaultGrade: string;
  sourceLabel?: string;
}

const GRADE_OPTIONS = [
  'Lớp 12',
  'Lớp 11',
  'Lớp 10',
  'Lớp 9',
  'Lớp 8',
  'Lớp 7',
  'Lớp 6',
  'Lớp 5',
  'Lớp 4',
  'Lớp 3',
  'Lớp 2',
  'Lớp 1',
  'Khác',
];

export function QuickCreateExamModal({
  isOpen,
  onClose,
  selectedQuestions,
  defaultTitle,
  defaultGrade,
  sourceLabel = 'Ngân hàng D1',
}: QuickCreateExamModalProps) {
  const [title, setTitle] = useState(
    defaultTitle || `Đề từ Ngân hàng (${selectedQuestions.length} câu)`,
  );
  const [grade, setGrade] = useState(
    GRADE_OPTIONS.includes(defaultGrade) ? defaultGrade : 'Lớp 12',
  );
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(45);
  const [maxAttempts, setMaxAttempts] = useState(0);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [showResultsMode, setShowResultsMode] = useState<ExamShowResultsMode>('immediate');
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(true);
  const [isOfficialExam, setIsOfficialExam] = useState(false);
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [createdExam, setCreatedExam] = useState<AdminExamDetail | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: SyntheticEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError('Tên đề thi cần ít nhất 3 ký tự.');
      return;
    }
    if (selectedQuestions.length === 0) {
      setError('Chưa có câu hỏi nào được chọn.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const questions = sortQuestionsByMode(
        selectedQuestions.map((q) => toExamQuestion(q, { materializeDynamic: false })),
      );
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: `Tạo từ Ngân hàng ${sourceLabel} (${questions.length} câu)`,
        grade,
        subject: 'Toán',
        sourceType: 'bank',
        timeLimitMinutes,
        maxAttempts,
        shuffleQuestions,
        shuffleOptions,
        showResultsMode,
        showCorrectAnswers,
        isOfficialExam,
        status,
        isPublic: true,
        questions,
        ...(password.trim() ? { password: password.trim() } : {}),
      };

      const res = await apiRequest<{ exam: AdminExamDetail }>('/api/v1/admin/exams', {
        method: 'POST',
        body: payload,
      });
      setCreatedExam(res.exam);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xuất bản đề thi lên D1.');
    } finally {
      setBusy(false);
    }
  };

  const examPath = createdExam
    ? `/thi-toan/lam-bai/?slug=${encodeURIComponent(createdExam.slug)}`
    : '';

  const copyLink = async () => {
    if (!examPath || typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${examPath}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Xuất bản đề thi"
    >
      <div className="admin-modal" style={{ maxWidth: 620 }}>
        <div className="admin-modal__head">
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
              ⚡ Tạo &amp; Xuất bản đề thi online ({selectedQuestions.length} câu)
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
              ID câu hỏi từ Ngân hàng D1 được lưu vào đề thi; các câu hỏi động (
              <code>is_dynamic</code>) sẽ tự động sinh biến số mới mỗi lần học sinh làm bài.
            </p>
          </div>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {createdExam ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div className="admin-alert is-success" style={{ marginBottom: 0 }}>
              <CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Đã tạo đề thi <strong>{createdExam.title}</strong> ({createdExam.questionCount} câu)!
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => void copyLink()}
              >
                <Copy size={14} /> {copied ? 'Đã chép link!' : 'Sao chép link làm bài'}
              </button>
              <a
                href={examPath}
                target="_blank"
                rel="noreferrer"
                className="admin-btn admin-btn-primary"
              >
                <ExternalLink size={14} /> Mở trang làm bài
              </a>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
                Đóng
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
          >
            {error && <div className="admin-alert is-error">{error}</div>}

            <div className="admin-form-grid">
              <label className="admin-field" style={{ gridColumn: '1 / -1' }}>
                Tên đề thi *
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Kiểm tra Chương 1 Toán 12"
                />
              </label>

              <label className="admin-field">
                Khối / Lớp
                <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                Thời gian làm bài (phút)
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={timeLimitMinutes}
                  onChange={(e) => setTimeLimitMinutes(Math.max(1, Number(e.target.value) || 45))}
                />
              </label>

              <label className="admin-field">
                Số lượt làm tối đa (0 = không giới hạn)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(Math.max(0, Number(e.target.value) || 0))}
                />
              </label>

              <label className="admin-field">
                Hiển thị kết quả
                <select
                  value={showResultsMode}
                  onChange={(e) => setShowResultsMode(e.target.value as ExamShowResultsMode)}
                >
                  <option value="immediate">Ngay sau khi nộp bài</option>
                  <option value="after_deadline">Sau hạn đóng ca thi</option>
                  <option value="never">Không hiển thị điểm</option>
                </select>
              </label>

              <label className="admin-field">
                Mật khẩu phòng thi (tuỳ chọn)
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Để trống nếu thi tự do"
                />
              </label>

              <label className="admin-field">
                Trạng thái xuất bản
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                >
                  <option value="published">Công khai ngay (Published)</option>
                  <option value="draft">Lưu nháp (Draft)</option>
                </select>
              </label>
            </div>

            <div className="admin-official-box" style={{ margin: 0 }}>
              <label className="admin-official-toggle">
                <input
                  type="checkbox"
                  checked={isOfficialExam}
                  onChange={(e) => setIsOfficialExam(e.target.checked)}
                />
                <span>
                  <strong>📝 Đề thi (thi lấy kết quả)</strong>
                  <small>
                    Chọn = <strong>Đề thi chính thức</strong> (nhập Họ tên, SBD/Lớp &amp; lưu kết
                    quả). Bỏ chọn = <strong>Chế độ Thực hành</strong> (luyện tập tự do, không lưu
                    kết quả).
                  </small>
                </span>
              </label>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.86rem' }}>
              <label className="qb-check-label">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                />
                Trộn thứ tự câu hỏi
              </label>
              <label className="qb-check-label">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                />
                Trộn đáp án A/B/C/D
              </label>
              <label className="qb-check-label">
                <input
                  type="checkbox"
                  checked={showCorrectAnswers}
                  onChange={(e) => setShowCorrectAnswers(e.target.checked)}
                />
                Cho xem đáp án đúng &amp; lời giải
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
                {busy ? 'Đang lưu lên D1...' : 'Xuất bản đề thi'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
