import { useEffect, useRef, useState } from 'react';
import type {
  ExamDraft,
  PublicExamSummary,
  SubmissionAttempt,
  SubmissionResult,
} from '@toan1/shared';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Flag,
  Info,
  ListChecks,
  LoaderCircle,
  LockKeyhole,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import ExamMathContent from './ExamMathContent';
import EssayAnswerInput from './EssayAnswerInput';
import {
  MAX_TAB_VIOLATIONS,
  type SubmitReason,
  type TabViolationNotice,
} from '../../lib/exam/antiCheat';
import { formatDurationMinSec, formatVietnamDateTime } from '../../lib/exam/formatters';
import {
  answerState,
  groupExamQuestions,
  optionKeys,
  optionText,
  questionKind,
} from '../../lib/exam/examPresentation';
import './examWorkspace.css';

interface ExamWorkspaceProps {
  exam: PublicExamSummary | null;
  attempt: SubmissionAttempt | null;
  draft: ExamDraft;
  result: SubmissionResult | null;
  loading: boolean;
  busy: boolean;
  locked: boolean;
  error: string;
  password: string;
  saveStatus: string;
  remaining: number | null;
  pending: boolean;
  conflict: ExamDraft | null;
  marked: Set<string>;
  tabSwitchCount?: number;
  maxTabViolations?: number;
  antiCheatEnabled?: boolean;
  violationWarning?: TabViolationNotice | null;
  autoSubmitReason?: SubmitReason | null;
  onDismissViolationWarning?: () => void;
  onPassword: (value: string) => void;
  onStudent: (field: 'studentName' | 'studentClass' | 'studentCode', value: string) => void;
  onBegin: (fresh?: boolean) => void;
  onSubmit: () => void;
  onRetry: () => void;
  onConflict: (useLocal: boolean) => void;
  onChoose: (id: string, value: string) => void;
  onTransformAnswer?: (id: string, updater: (current: string) => string) => void;
  onChooseBoolean: (id: string, key: string, value: string) => void;
  onFilePickerActive?: () => void;
  onMark: (id: string) => void;
}

export default function ExamWorkspace(props: ExamWorkspaceProps) {
  const {
    exam,
    attempt,
    draft,
    result,
    loading,
    busy,
    locked,
    error,
    password,
    saveStatus,
    remaining,
    pending,
    conflict,
    marked,
    violationWarning,
    autoSubmitReason,
  } = props;

  const confirmRef = useRef<HTMLDialogElement>(null);
  const violationDialogRef = useRef<HTMLDialogElement>(null);
  const mapRef = useRef<HTMLDetailsElement>(null);
  const [mapOpen, setMapOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth > 760,
  );
  const [uploadingImages, setUploadingImages] = useState(0);
  const groups = groupExamQuestions(attempt?.questions ?? []);
  const questions = groups.flatMap((g) => g.questions);
  const total = questions.length;
  const completed = questions.filter(
    ({ question: q }) => answerState(q, draft.answers[q.id]) === 'complete',
  ).length;
  const partial = questions.filter(
    ({ question: q }) => answerState(q, draft.answers[q.id]) === 'partial',
  ).length;
  const unanswered = total - completed - partial;
  const progress = total ? Math.round((completed / total) * 100) : 0;

  const canSeeGrade = Boolean(result && !result.hidden);
  const resultMap = new Map(
    (!result?.hidden ? (result?.results ?? []) : []).map((g) => [g.questionId, g]),
  );

  const sectionScores = groups.map((group) => ({
    ...group,
    earned: group.questions.reduce(
      (sum, { question }) => sum + Number(resultMap.get(question.id)?.pointsEarned ?? 0),
      0,
    ),
  }));

  const scoreLabel: Record<string, string> = {
    mcq: 'Điểm nhóm Trắc nghiệm',
    msq: 'Điểm nhóm Đúng / Sai',
    sa: 'Điểm nhóm Trả lời ngắn',
    tl: 'Điểm nhóm Tự luận',
  };

  const confirmedAt = result ? formatVietnamDateTime(result.submittedAt || Date.now()) : '';
  const isPracticeMode = Boolean(
    attempt?.practiceMode || result?.practiceMode || exam?.isOfficialExam === false,
  );
  const antiCheatEnabled = props.antiCheatEnabled ?? !isPracticeMode;
  const officialProtected = antiCheatEnabled && Boolean(attempt && !result);
  const periodicGradeMatch = exam?.id?.match(/^periodic-lop-([1-5])-/);
  const backHref = periodicGradeMatch
    ? `/hoc-toan/?lop=${periodicGradeMatch[1]}#de-dinh-ki`
    : '/thi-toan/';
  const backLabel = periodicGradeMatch
    ? `Đề học kì Toán ${periodicGradeMatch[1]}`
    : 'Danh sách đề thi';
  const tabSwitchCount = props.tabSwitchCount ?? 0;
  const maxTabViolations = props.maxTabViolations ?? MAX_TAB_VIOLATIONS;
  const examTitle = attempt?.title || exam?.title || 'Bài thi trực tuyến';
  const remainingViolations = Math.max(0, maxTabViolations - tabSwitchCount);
  const tabStatusClass =
    tabSwitchCount >= maxTabViolations ? 'is-danger' : tabSwitchCount > 0 ? 'is-warning' : '';

  const submitLabel = busy ? 'Đang nộp bài…' : pending ? 'Gửi lại bài' : 'Nộp bài';
  const time =
    remaining === null
      ? 'Không giới hạn'
      : `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;

  useEffect(() => {
    if (result || pending || loading || busy || conflict) {
      confirmRef.current?.close();
    }
  }, [result, pending, loading, busy, conflict]);

  useEffect(() => {
    const dialog = violationDialogRef.current;
    if (!dialog) return;

    const ensureModalOpen = () => {
      if (!dialog.open && document.visibilityState !== 'hidden') {
        try {
          confirmRef.current?.close();
          dialog.showModal();
        } catch {
          /* ignore if already modal or detached */
        }
      }
    };

    if (antiCheatEnabled && violationWarning) {
      ensureModalOpen();
      document.addEventListener('visibilitychange', ensureModalOpen);
      return () => document.removeEventListener('visibilitychange', ensureModalOpen);
    }

    if (dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [antiCheatEnabled, violationWarning]);

  useEffect(() => {
    if (!result) return;
    const frame = requestAnimationFrame(() => {
      const heading = document.getElementById('exam-result-title');
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: 'center' });
    });
    return () => cancelAnimationFrame(frame);
  }, [result]);

  const requestSubmit = () => {
    if (pending) props.onSubmit();
    else confirmRef.current?.showModal();
  };

  const trimmedStudentName = draft.studentName.trim();
  const trimmedStudentClass = draft.studentClass.trim();

  const studentFields = isPracticeMode ? (
    <div className="exam-fields is-practice">
      <label>
        Họ và Tên: <small className="exam-optional-hint">(không bắt buộc)</small>
        <input
          autoComplete="name"
          maxLength={120}
          placeholder="Nhập họ và tên để in lên phiếu kết quả"
          value={draft.studentName}
          disabled={locked}
          onChange={(e) => props.onStudent('studentName', e.target.value)}
        />
      </label>
      <label>
        Lớp: <small className="exam-optional-hint">(không bắt buộc)</small>
        <input
          maxLength={60}
          placeholder="Ví dụ: 12A1"
          value={draft.studentClass}
          disabled={locked}
          onChange={(e) => props.onStudent('studentClass', e.target.value)}
        />
      </label>
    </div>
  ) : (
    <div className="exam-fields">
      <label>
        Họ và tên <span aria-hidden="true">*</span>
        <input
          autoComplete="name"
          required
          maxLength={120}
          placeholder="Nhập họ và tên của bạn"
          value={draft.studentName}
          disabled={locked}
          onChange={(e) => props.onStudent('studentName', e.target.value)}
        />
      </label>
      <label>
        Số báo danh (STT) <span aria-hidden="true">*</span>
        <input
          required
          maxLength={40}
          placeholder="Ví dụ: 015"
          value={draft.studentCode}
          disabled={locked}
          onChange={(e) => props.onStudent('studentCode', e.target.value)}
        />
      </label>
      <label>
        Lớp <span aria-hidden="true">*</span>
        <input
          required
          maxLength={60}
          placeholder="Ví dụ: 12A1"
          value={draft.studentClass}
          disabled={locked}
          onChange={(e) => props.onStudent('studentClass', e.target.value)}
        />
      </label>
    </div>
  );

  if (loading) {
    return (
      <div className="exam-workspace exam-loading" role="status">
        <LoaderCircle className="exam-spin" size={30} />
        <h1>Đang chuẩn bị bài thi</h1>
        <p>Vui lòng đợi trong giây lát…</p>
      </div>
    );
  }

  return (
    <div className={`exam-workspace${officialProtected ? ' is-official-protected' : ''}`}>
      <div className="exam-shell">
        <div className="exam-breadcrumb">
          <a href={backHref}>
            <ArrowLeft size={16} /> {backLabel}
          </a>
          <span>
            <ShieldCheck size={15} />{' '}
            {isPracticeMode
              ? 'Chế độ Luyện tập tự do (không lưu D1)'
              : 'Ca thi chính thức · Lưu kết quả trên D1'}
          </span>
        </div>

        <header className="exam-hero">
          <div className="exam-hero-icon">
            <BookOpen size={26} />
          </div>
          <div className="exam-hero-copy">
            <div className="exam-eyebrow">
              KHÔNG GIAN LÀM BÀI <span>{exam?.grade || 'TOÁN HỌC'}</span>
            </div>
            <h1>{attempt?.title || exam?.title || 'Bài thi trực tuyến'}</h1>
            <div className="exam-meta">
              <span>
                <ListChecks size={16} /> {attempt ? total : (exam?.questionCount ?? '—')} câu hỏi
              </span>
              <span>
                <Clock3 size={16} />{' '}
                {exam?.timeLimitMinutes
                  ? `${exam.timeLimitMinutes} phút`
                  : 'Không giới hạn thời gian'}
              </span>
              {exam?.createdByName && (
                <span>
                  <UserRound size={16} /> {exam.createdByName}
                </span>
              )}
              {exam?.hasPassword && (
                <span>
                  <LockKeyhole size={15} /> Đề có mật khẩu
                </span>
              )}
            </div>
          </div>
          <span className={`exam-session-badge ${result ? 'is-done' : ''}`}>
            <span />
            {result ? 'Đã nộp bài' : attempt ? 'Đang làm bài' : 'Sẵn sàng bắt đầu'}
          </span>
        </header>

        {error && (
          <div className="exam-notice is-error" role="alert">
            <Info size={20} />
            <div>
              <strong>Chưa thể hoàn tất thao tác</strong>
              <p>{error}</p>
              {!attempt && (
                <button type="button" className="exam-text-button" onClick={props.onRetry}>
                  Thử tải lại
                </button>
              )}
            </div>
          </div>
        )}

        {conflict && (
          <div className="exam-notice is-warning" role="alert">
            <Info size={20} />
            <div>
              <strong>Tìm thấy hai bản nháp khác nhau</strong>
              <p>Chọn bản bạn muốn tiếp tục. Bài làm chưa được nộp.</p>
              <div className="exam-actions">
                <button
                  type="button"
                  className="exam-button secondary"
                  onClick={() => props.onConflict(true)}
                >
                  Dùng bản trên thiết bị
                </button>
                <button
                  type="button"
                  className="exam-button secondary"
                  onClick={() => props.onConflict(false)}
                >
                  Dùng bản trên máy chủ
                </button>
              </div>
            </div>
          </div>
        )}

        {!attempt && exam && (
          <div className="exam-start-layout">
            <form
              className="exam-panel exam-start-form"
              onSubmit={(e) => {
                e.preventDefault();
                props.onBegin();
              }}
            >
              <span className="exam-step">
                {isPracticeMode ? '01 / LUYỆN TẬP TỰ DO' : '01 / CHUẨN BỊ'}
              </span>
              <h2>
                {isPracticeMode
                  ? 'Thực hành tự do — Bắt đầu làm bài ngay!'
                  : 'Chào bạn, cùng bắt đầu nhé!'}
              </h2>
              <p className="exam-muted">
                {isPracticeMode
                  ? 'Đề thi ở chế độ thực hành: bạn có thể điền Họ và Tên, Lớp (không bắt buộc) để in lên phiếu kết quả sau khi nộp. Điểm và đáp án chỉ hiển thị cho bạn xem, không lưu vào hệ thống D1.'
                  : 'Điền đầy đủ họ tên, số báo danh (STT) và lớp để giáo viên ghi nhận kết quả bài thi chính thức.'}
              </p>
              {studentFields}
              {exam.hasPassword && (
                <label className="exam-password">
                  Mật khẩu đề thi
                  <input
                    type="password"
                    autoComplete="off"
                    required
                    value={password}
                    disabled={busy}
                    onChange={(e) => props.onPassword(e.target.value)}
                    placeholder="Nhập mật khẩu giáo viên cung cấp"
                  />
                </label>
              )}
              <div className="exam-start-footer">
                <span>
                  <ShieldCheck size={17} />{' '}
                  {isPracticeMode
                    ? 'Chỉ hiển thị điểm cho bạn xem · Không lưu D1'
                    : 'Tự động lưu bản nháp khi làm bài'}
                </span>
                <button type="submit" className="exam-button primary" disabled={busy}>
                  {busy ? (
                    <LoaderCircle className="exam-spin" size={18} />
                  ) : (
                    <ArrowRight size={18} />
                  )}
                  {busy
                    ? 'Đang chuẩn bị…'
                    : isPracticeMode
                      ? 'Bắt đầu thực hành'
                      : 'Bắt đầu làm bài'}
                </button>
              </div>
            </form>

            <aside className="exam-start-guide">
              <span className="exam-step">HƯỚNG DẪN NHANH</span>
              <h2>Tập trung làm bài. Tự tin với kiến thức.</h2>
              <ol>
                <li>
                  <strong>Kiểm tra đồng hồ</strong>
                  <p>Nếu đề có giới hạn thời gian, hệ thống sẽ tự nộp khi hết giờ.</p>
                </li>
                <li>
                  <strong>Làm theo từng phần</strong>
                  <p>Hỗ trợ Trắc nghiệm, Đúng/Sai (tính điểm từng ý), Trả lời ngắn và Tự luận.</p>
                </li>
                <li>
                  <strong>Đánh dấu câu phân vân</strong>
                  <p>Gắn cờ để rà soát nhanh trước khi bấm Nộp bài.</p>
                </li>
                {antiCheatEnabled ? (
                  <li>
                    <strong>Không rời màn hình thi</strong>
                    <p>
                      Hệ thống ghi nhận khi bạn chuyển tab hoặc ứng dụng khác. Vi phạm{' '}
                      {maxTabViolations} lần sẽ tự động nộp bài.
                    </p>
                  </li>
                ) : (
                  <li>
                    <strong>Thoải mái thực hành</strong>
                    <p>
                      Chế độ Thực hành tự do không kiểm tra gian lận, không cảnh báo rời tab và
                      không lưu điểm lên hệ thống.
                    </p>
                  </li>
                )}
              </ol>
            </aside>
          </div>
        )}

        {result && (
          <>
            {antiCheatEnabled &&
              (autoSubmitReason === 'tab_violation' || tabSwitchCount >= maxTabViolations) && (
              <div className="exam-notice is-error" role="alert">
                <ShieldAlert size={20} />
                <div>
                  <strong>
                    Bài thi đã tự động nộp do rời tab {tabSwitchCount}/{maxTabViolations} lần
                  </strong>
                  <p>
                    Hệ thống chống gian lận đã ghi nhận số lần chuyển khỏi màn hình làm bài đạt
                    ngưỡng quy định nên bài làm được khóa và nộp tự động.
                  </p>
                </div>
              </div>
            )}
            <section className="exam-result exam-panel" aria-labelledby="exam-result-title">
              <div className="exam-certificate-border">
                <div className="exam-certificate-heading">
                  <span className="exam-result-check">
                    <Award size={28} />
                  </span>
                  <h2 id="exam-result-title" tabIndex={-1}>
                    KẾT QUẢ BÀI THI
                  </h2>
                </div>
                <p className="exam-certificate-copy">
                  {isPracticeMode
                    ? 'Kết quả luyện tập tự do (không lưu hệ thống D1):'
                    : 'Chứng nhận hoàn thành bài kiểm tra:'}
                </p>
                <h3 className="exam-certificate-quiz-title">{attempt?.title || exam?.title}</h3>
                <strong className="exam-certificate-name">
                  {isPracticeMode
                    ? trimmedStudentName || 'Thí sinh thực hành'
                    : trimmedStudentName || 'Học sinh'}
                </strong>
                {!isPracticeMode ? (
                  <p className="exam-certificate-id">
                    <span>
                      Số báo danh: <b>{draft.studentCode || '—'}</b>
                    </span>
                    <span>
                      Lớp: <b>{trimmedStudentClass || '—'}</b>
                    </span>
                  </p>
                ) : (
                  trimmedStudentClass && (
                    <p className="exam-certificate-id">
                      <span>
                        Lớp: <b>{trimmedStudentClass}</b>
                      </span>
                    </p>
                  )
                )}

                {canSeeGrade ? (
                  <>
                    <div className="exam-certificate-scores">
                      {sectionScores.map((group) => (
                        <p key={group.type}>
                          {scoreLabel[group.type] ||
                            `Điểm ${questionKind(group.questions[0]!.question)}`}
                          :{' '}
                          <strong>
                            {group.earned.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}
                          </strong>
                        </p>
                      ))}
                      <p className="exam-certificate-total">
                        Tổng điểm:{' '}
                        <strong>
                          {Number(result.score).toLocaleString('vi-VN', {
                            maximumFractionDigits: 2,
                          })}
                        </strong>
                        {result.totalPoints > 0 && <small> / {result.totalPoints}</small>} (
                        {result.percentage}%)
                      </p>
                    </div>
                    {result.gradingPending && (
                      <div className="exam-notice" style={{ marginTop: 18 }}>
                        <Info size={20} />
                        <p>
                          Câu tự luận đang chờ giáo viên chấm điểm. Điểm tổng sẽ được cập nhật sau
                          khi giáo viên chấm xong.
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="exam-notice">
                    <Info size={20} />
                    <p>Bài làm của bạn đã được lưu. Giáo viên cài đặt ẩn điểm sau khi nộp.</p>
                  </div>
                )}

                <div className="exam-result-footer">
                  <span className="exam-muted">
                    Nộp lúc {confirmedAt} (UTC+7)
                    {result.timeSpentSeconds !== undefined &&
                      ` · Thời gian: ${formatDurationMinSec(result.timeSpentSeconds)}`}
                    {!isPracticeMode
                      ? ` · ${draft.studentCode ? `SBD: ${draft.studentCode} · ` : ''}Lớp ${trimmedStudentClass || '—'} · Mã #${result.id.slice(0, 8)}`
                      : trimmedStudentClass
                        ? ` · Lớp ${trimmedStudentClass}`
                        : ''}
                  </span>
                  <strong className="exam-certificate-signature">TOAN1.COM</strong>
                </div>
              </div>
            </section>

            <div className="exam-result-actions">
              <button
                type="button"
                className="exam-button secondary"
                disabled={busy}
                onClick={() => props.onBegin(true)}
              >
                <RotateCcw size={16} /> {busy ? 'Đang chuẩn bị…' : 'Làm lượt mới'}
              </button>
              <a href={backHref} className="exam-button secondary">
                <ArrowLeft size={16} /> Về {backLabel.toLowerCase()}
              </a>
            </div>
          </>
        )}

        {attempt && (
          <>
            {!result && (
              <div className="exam-mobile-toolbar">
                <div className="exam-mobile-toolbar-top">
                  <strong className="exam-mobile-title" title={examTitle}>
                    {examTitle}
                  </strong>
                  <button
                    type="button"
                    className="exam-button primary exam-mobile-submit"
                    disabled={busy || Boolean(conflict)}
                    onClick={requestSubmit}
                  >
                    {submitLabel}
                  </button>
                </div>
                <div className="exam-mobile-toolbar-meta">
                  <div
                    className={
                      remaining !== null && remaining <= 300 ? 'exam-time is-urgent' : 'exam-time'
                    }
                  >
                    <Clock3 size={14} />
                    <strong>{time}</strong>
                  </div>
                  <button
                    type="button"
                    className="exam-mobile-map-btn"
                    onClick={() => {
                      setMapOpen((prev) => {
                        const next = !prev;
                        if (next) {
                          requestAnimationFrame(() => {
                            mapRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'nearest',
                            });
                          });
                        }
                        return next;
                      });
                    }}
                  >
                    <ListChecks size={14} />
                    <span>
                      {completed}/{total} câu
                    </span>
                  </button>
                  {antiCheatEnabled && (
                    <div
                      className={`exam-tab-pill ${tabStatusClass}`}
                      title="Số lần rời khỏi tab làm bài"
                    >
                      <AlertTriangle size={13} />
                      <span>
                        Rời tab: {tabSwitchCount}/{maxTabViolations}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
            {!result && (
              <div className="exam-mobile-save" role="status">
                <ShieldCheck size={14} />
                <span>{saveStatus}</span>
              </div>
            )}

            <div className="exam-layout">
              <div className="exam-main">
                {antiCheatEnabled && !result && tabSwitchCount > 0 && (
                  <div
                    className={`exam-notice ${
                      tabSwitchCount >= maxTabViolations ? 'is-error' : 'is-warning'
                    }`}
                    role="status"
                  >
                    <AlertTriangle size={20} />
                    <div>
                      <strong>
                        Cảnh báo rời tab: {tabSwitchCount}/{maxTabViolations} lần
                      </strong>
                      <p>
                        {tabSwitchCount >= maxTabViolations
                          ? 'Bạn đã chạm giới hạn rời tab. Bài làm đang được khóa và nộp tự động.'
                          : `Không chuyển tab hoặc ứng dụng để tra cứu. Còn ${remainingViolations} lần trước khi hệ thống tự động nộp bài.`}
                      </p>
                    </div>
                  </div>
                )}

                {!result && (
                  <details className="exam-student exam-panel">
                    <summary>
                      <span>
                        <UserRound size={18} />
                        <strong>
                          {trimmedStudentName ||
                            (isPracticeMode
                              ? 'Thông tin thí sinh (không bắt buộc)'
                              : 'Thông tin học sinh')}
                        </strong>
                        <span className="exam-muted">
                          {!isPracticeMode && draft.studentCode ? `SBD: ${draft.studentCode} · ` : ''}
                          {trimmedStudentClass
                            ? isPracticeMode
                              ? `Lớp ${trimmedStudentClass}`
                              : trimmedStudentClass
                            : ''}
                        </span>
                      </span>
                      <span className="exam-muted">
                        Chỉnh sửa <ChevronDown size={15} />
                      </span>
                    </summary>
                    <div>{studentFields}</div>
                  </details>
                )}

                <nav className="exam-section-tabs" aria-label="Các phần của bài thi">
                  {groups.map((group, index) => (
                    <a
                      key={group.type}
                      href={`#exam-section-${group.type}`}
                      className={`exam-theme-${group.type}`}
                    >
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      {group.title}
                      <small>{group.questions.length}</small>
                    </a>
                  ))}
                </nav>

                {groups.map((group, sectionIndex) => (
                  <section
                    key={group.type}
                    className={`exam-question-section exam-theme-${group.type}`}
                    aria-labelledby={`exam-section-title-${group.type}`}
                  >
                    <header id={`exam-section-${group.type}`} className="exam-section-heading">
                      <span className="exam-section-number">
                        {String(sectionIndex + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <span className="exam-step">
                          PHẦN {sectionIndex + 1} · {group.questions.length} CÂU HỎI
                        </span>
                        <h2 id={`exam-section-title-${group.type}`}>{group.title}</h2>
                        <p>{group.description}</p>
                      </div>
                    </header>

                    {group.questions.map(({ question: q, number }) => {
                      const id = q.id;
                      const answer = draft.answers[id] ?? '';
                      const state = answerState(q, answer);
                      const grade = resultMap.get(id);
                      const revealAnswer = Boolean(
                        grade &&
                        grade.isCorrect !== null &&
                        result?.showCorrectAnswers &&
                        grade.correctAnswer !== undefined,
                      );
                      const correctLetter = revealAnswer
                        ? (grade?.correctAnswer ?? '').trim().toUpperCase()
                        : '';
                      const trueStatements = new Set(
                        revealAnswer
                          ? (grade?.correctAnswer ?? '')
                              .toLowerCase()
                              .split(',')
                              .map((k) => k.trim())
                          : [],
                      );
                      const boolAnswers: Record<string, string> = {};
                      for (const part of answer.split(',').filter(Boolean)) {
                        const [k, v] = part.split(':');
                        if (k && v) boolAnswers[k] = v;
                      }

                      return (
                        <article
                          key={id}
                          id={`question-${id}`}
                          className={`exam-question exam-panel ${marked.has(id) ? 'is-marked' : ''}`}
                          aria-labelledby={`question-title-${id}`}
                        >
                          <div className="exam-question-top">
                            <div>
                              <h3 id={`question-title-${id}`}>
                                Câu {String(number).padStart(2, '0')}
                              </h3>
                              <span className={`exam-answer-state is-${state}`}>
                                {state === 'complete' ? <Check size={12} /> : null}
                                {state === 'complete'
                                  ? 'Đã trả lời'
                                  : state === 'partial'
                                    ? 'Chưa đủ các ý'
                                    : 'Chưa trả lời'}
                              </span>
                            </div>
                            {!result && (
                              <button
                                type="button"
                                className={`exam-flag ${marked.has(id) ? 'is-active' : ''}`}
                                aria-pressed={marked.has(id)}
                                onClick={() => props.onMark(id)}
                              >
                                <Flag size={15} />
                                <span>{marked.has(id) ? 'Đã đánh dấu' : 'Xem lại'}</span>
                              </button>
                            )}
                          </div>

                          <div className="exam-question-content">
                            <ExamMathContent content={q.question || ''} />
                          </div>

                          {group.type === 'mcq' && (
                            <fieldset className="exam-options" disabled={locked}>
                              <legend className="exam-sr-only">Chọn đáp án câu {number}</legend>
                              {optionKeys.map((key) => {
                                const letter = key.toUpperCase();
                                const selected = answer === letter;
                                const isRight =
                                  correctLetter === letter ||
                                  (selected && grade?.isCorrect === true);
                                const isWrong = selected && grade?.isCorrect === false;
                                const feedback = isRight
                                  ? 'Đáp án đúng'
                                  : isWrong
                                    ? 'Bạn chọn sai'
                                    : '';

                                return (
                                  <label
                                    key={key}
                                    className={`exam-option ${selected ? 'is-selected' : ''} ${
                                      isRight ? 'is-correct' : isWrong ? 'is-incorrect' : ''
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`question-${id}`}
                                      value={letter}
                                      checked={selected}
                                      onChange={() => props.onChoose(id, letter)}
                                    />
                                    <span className="exam-option-letter">{letter}</span>
                                    <div className="exam-option-content">
                                      <ExamMathContent content={optionText(q, key)} />
                                    </div>
                                    {feedback ? (
                                      <span className="exam-option-result" title={feedback}>
                                        {isRight ? <Check size={18} /> : <X size={18} />}
                                      </span>
                                    ) : (
                                      selected && <Check size={18} className="exam-option-check" />
                                    )}
                                  </label>
                                );
                              })}
                            </fieldset>
                          )}

                          {group.type === 'msq' && (
                            <div className="exam-statements">
                              {optionKeys
                                .filter((key) => optionText(q, key).trim())
                                .map((key) => (
                                  <fieldset className="exam-statement" key={key} disabled={locked}>
                                    <legend className="exam-sr-only">
                                      Câu {number}, ý {key}
                                    </legend>
                                    <div className="exam-statement-copy">
                                      <span>{key})</span>
                                      <div>
                                        <ExamMathContent content={optionText(q, key)} />
                                      </div>
                                    </div>
                                    <div className="exam-boolean">
                                      {(['true', 'false'] as const).map((value) => {
                                        const selected = boolAnswers[key] === value;
                                        const isRight =
                                          revealAnswer &&
                                          (trueStatements.has(key)
                                            ? value === 'true'
                                            : value === 'false');
                                        const isWrong = revealAnswer && selected && !isRight;

                                        return (
                                          <label
                                            key={value}
                                            className={`${selected ? 'is-selected' : ''} ${
                                              isRight ? 'is-correct' : isWrong ? 'is-incorrect' : ''
                                            }`}
                                          >
                                            <input
                                              type="radio"
                                              name={`question-${id}-${key}`}
                                              checked={selected}
                                              onChange={() => props.onChooseBoolean(id, key, value)}
                                            />
                                            <span>{value === 'true' ? 'Đúng' : 'Sai'}</span>
                                            {revealAnswer && (isRight || isWrong) && (
                                              <span className="exam-boolean-result">
                                                {isRight ? <Check size={14} /> : <X size={14} />}
                                              </span>
                                            )}
                                          </label>
                                        );
                                      })}
                                    </div>
                                  </fieldset>
                                ))}
                            </div>
                          )}

                          {group.type === 'sa' && (
                            <label className="exam-written-answer">
                              Đáp án của bạn
                              <input
                                value={answer}
                                onChange={(e) => props.onChoose(id, e.target.value)}
                                disabled={locked}
                                maxLength={1000}
                                placeholder="Nhập đáp số ngắn gọn…"
                              />
                            </label>
                          )}

                          {group.type === 'tl' && (
                            <EssayAnswerInput
                              questionId={id}
                              answer={answer}
                              locked={locked}
                              onUpdateAnswer={(qId, updater) => {
                                if (props.onTransformAnswer) {
                                  props.onTransformAnswer(qId, updater);
                                } else {
                                  props.onChoose(qId, updater(answer));
                                }
                              }}
                              onUploadCountChange={(delta) =>
                                setUploadingImages((count) => Math.max(0, count + delta))
                              }
                              onFilePickerActive={props.onFilePickerActive}
                            />
                          )}

                          {grade && (
                            <div
                              className={`exam-feedback ${
                                grade.isCorrect === null
                                  ? 'is-pending'
                                  : grade.isCorrect
                                    ? 'is-correct'
                                    : 'is-incorrect'
                              }`}
                            >
                              <strong>
                                {grade.isCorrect === null
                                  ? 'Chờ giáo viên chấm'
                                  : grade.isCorrect
                                    ? 'Trả lời đúng'
                                    : 'Chưa đúng hoàn toàn'}
                                {grade.isCorrect !== null && (
                                  <span>
                                    {grade.pointsEarned} / {grade.maxPoints} điểm
                                  </span>
                                )}
                              </strong>
                              {result?.showCorrectAnswers && grade.correctAnswer !== undefined && (
                                <div className="exam-correct-answer">
                                  Đáp án: <ExamMathContent content={grade.correctAnswer} inline />
                                </div>
                              )}
                              {result?.showCorrectAnswers && grade.explanation && (
                                <details>
                                  <summary>
                                    Lời giải chi tiết <ChevronDown size={15} />
                                  </summary>
                                  <ExamMathContent content={grade.explanation} />
                                </details>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </section>
                ))}

                {!result && (
                  <div className="exam-finish exam-panel">
                    <CheckCircle2 size={28} />
                    <div>
                      <h2>Bạn đã đến cuối bài thi</h2>
                      <p>
                        {completed === total
                          ? 'Hãy kiểm tra lại các câu trả lời trước khi nộp.'
                          : `Còn ${total - completed} câu chưa hoàn thành.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="exam-button primary"
                      onClick={requestSubmit}
                      disabled={busy || Boolean(conflict)}
                    >
                      <Send size={17} /> {submitLabel}
                    </button>
                  </div>
                )}
              </div>

              <aside className="exam-sidebar">
                <div className="exam-sidebar-inner exam-panel">
                  {!result && (
                    <div
                      className={`exam-timer ${
                        remaining !== null && remaining <= 300 ? 'is-urgent' : ''
                      }`}
                    >
                      <span>
                        <Clock3 size={16} /> Thời gian còn lại
                      </span>
                      <strong aria-label={`Thời gian còn lại: ${time}`}>{time}</strong>
                      {remaining !== null && remaining <= 300 && (
                        <small>
                          {remaining === 0
                            ? 'Đã hết thời gian làm bài'
                            : 'Sắp hết giờ, hãy kiểm tra bài làm'}
                        </small>
                      )}
                    </div>
                  )}

                  {antiCheatEnabled && !result && (
                    <div className={`exam-sidebar-anticheat ${tabStatusClass}`}>
                      <span>
                        <AlertTriangle size={14} /> Rời tab
                      </span>
                      <strong>
                        {tabSwitchCount}/{maxTabViolations}
                      </strong>
                    </div>
                  )}

                  <div className="exam-progress-block">
                    <div>
                      <h2>{result ? 'Bài làm của bạn' : 'Tiến độ làm bài'}</h2>
                      <strong>{progress}%</strong>
                    </div>
                    <progress max={total || 1} value={completed} aria-label="Tiến độ bài thi" />
                    <p>
                      <strong>{completed}</strong> / {total} câu đã hoàn thành
                    </p>
                  </div>

                  <details
                    ref={mapRef}
                    className="exam-question-map"
                    open={mapOpen}
                    onToggle={(e) => setMapOpen(e.currentTarget.open)}
                  >
                    <summary>
                      Danh sách câu hỏi <ChevronDown size={16} />
                    </summary>
                    <nav aria-label="Điều hướng câu hỏi">
                      {groups.map((group, index) => (
                        <div className={`exam-map-group exam-theme-${group.type}`} key={group.type}>
                          <div>
                            <h3>
                              Phần {index + 1} · {group.short}
                            </h3>
                            <span>
                              {
                                group.questions.filter(
                                  ({ question: q }) =>
                                    answerState(q, draft.answers[q.id]) === 'complete',
                                ).length
                              }
                              /{group.questions.length}
                            </span>
                          </div>
                          <div className="exam-map-grid">
                            {group.questions.map(({ question: q, number }) => {
                              const id = q.id;
                              const state = answerState(q, draft.answers[id]);
                              return (
                                <a
                                  href={`#question-${id}`}
                                  key={id}
                                  className={`is-${state} ${marked.has(id) ? 'is-marked' : ''}`}
                                >
                                  {number}
                                  {marked.has(id) && <Flag size={10} />}
                                </a>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </nav>
                    <div className="exam-map-legend">
                      <span>
                        <i className="is-complete" /> Đã trả lời
                      </span>
                      <span>
                        <i className="is-empty" /> Chưa trả lời
                      </span>
                      <span>
                        <i className="is-partial" /> Làm dở
                      </span>
                      <span>
                        <Flag size={12} /> Xem lại
                      </span>
                    </div>
                  </details>

                  {!result && (
                    <div className="exam-sidebar-footer">
                      <div className="exam-save-status" role="status">
                        <ShieldCheck size={15} />
                        <span>{saveStatus}</span>
                      </div>
                      <button
                        type="button"
                        className="exam-button primary"
                        onClick={requestSubmit}
                        disabled={busy || Boolean(conflict)}
                      >
                        {busy ? (
                          <LoaderCircle className="exam-spin" size={17} />
                        ) : (
                          <Send size={17} />
                        )}
                        {submitLabel}
                      </button>
                    </div>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </div>

      <dialog className="exam-confirm" ref={confirmRef} aria-labelledby="exam-confirm-title">
        <div className="exam-confirm-icon">
          <Send size={22} />
        </div>
        <h2 id="exam-confirm-title">Sẵn sàng nộp bài?</h2>
        <p className="exam-muted">
          Sau khi nộp, bạn sẽ không thể thay đổi câu trả lời của lượt thi này.
        </p>
        <div className="exam-confirm-stats">
          <div>
            <strong>{completed}</strong>
            <span>Hoàn thành</span>
          </div>
          <div>
            <strong>{partial}</strong>
            <span>Làm dở</span>
          </div>
          <div>
            <strong>{unanswered}</strong>
            <span>Chưa trả lời</span>
          </div>
        </div>
        {marked.size > 0 && (
          <p className="exam-confirm-marked">
            <Flag size={15} /> Bạn có {marked.size} câu đã đánh dấu xem lại.
          </p>
        )}
        {uploadingImages > 0 && (
          <p className="exam-confirm-marked" role="status">
            <LoaderCircle className="exam-spin" size={15} /> Đang tải {uploadingImages} ảnh bài
            làm lên Cloudinary, vui lòng đợi hoàn tất trước khi xác nhận nộp.
          </p>
        )}
        <div className="exam-actions">
          <button
            type="button"
            className="exam-button secondary"
            autoFocus
            onClick={() => confirmRef.current?.close()}
          >
            Tiếp tục làm bài
          </button>
          <button
            type="button"
            className="exam-button primary"
            disabled={busy || Boolean(conflict) || uploadingImages > 0}
            onClick={() => {
              confirmRef.current?.close();
              props.onSubmit();
            }}
          >
            <Send size={16} /> Xác nhận nộp
          </button>
        </div>
      </dialog>

      <dialog
        className={`exam-confirm exam-violation-dialog ${
          violationWarning ? `is-${violationWarning.severity}` : ''
        }`}
        ref={violationDialogRef}
        aria-labelledby="exam-violation-title"
        onCancel={(e) => {
          e.preventDefault();
          props.onDismissViolationWarning?.();
        }}
      >
        {antiCheatEnabled && violationWarning && (
          <>
            <div className="exam-confirm-icon exam-violation-icon">
              <ShieldAlert size={24} />
            </div>
            <span className="exam-violation-badge">
              Vi phạm {violationWarning.count}/{violationWarning.maxViolations}
            </span>
            <h2 id="exam-violation-title">{violationWarning.title}</h2>
            <p className="exam-muted">{violationWarning.message}</p>
            <div className="exam-actions">
              <button
                type="button"
                className="exam-button primary"
                autoFocus
                onClick={() => props.onDismissViolationWarning?.()}
              >
                {violationWarning.actionLabel}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
