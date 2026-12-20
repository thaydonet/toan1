import { useEffect, useRef, useState } from 'react';
import type { AdminExamDetail, ExamQuestion, ExamSourceType } from '@toan1/shared';
import { ExamDraftEditor, type ExamEditorDraft } from './ExamDraftEditor';
import { AiSourcePanel } from './sources/AiSourcePanel';
import { BankSourcePanel } from './sources/BankSourcePanel';
import { JsonSourcePanel } from './sources/JsonSourcePanel';
import { LatexSourcePanel } from './sources/LatexSourcePanel';
import { PdfSourcePanel } from './sources/PdfSourcePanel';
import { WordSourcePanel } from './sources/WordSourcePanel';

type CreatorSourceId = 'bank' | 'json' | 'latex' | 'word' | 'pdf' | 'ai';

const SOURCES: readonly { id: CreatorSourceId; icon: string; title: string; sub: string }[] = [
  { id: 'bank', icon: '🏦', title: 'Ngân hàng', sub: 'Ngân hàng D1 · GV' },
  { id: 'json', icon: '📋', title: 'File JSON', sub: 'Nhập & phục hồi lỗi' },
  { id: 'latex', icon: '📐', title: 'File LaTeX', sub: 'Ex_TeX & TikZ SVG' },
  { id: 'word', icon: '📝', title: 'File Word', sub: '.docx + MathType' },
  { id: 'pdf', icon: '📄', title: 'File PDF', sub: 'Trích xuất / Đề tương tự' },
  { id: 'ai', icon: '🤖', title: 'Tạo bằng AI', sub: 'Ma trận Lớp 1–12' },
];

interface IncomingBankImport {
  questions: ExamQuestion[];
  titleHint: string;
  gradeHint: string;
  nonce: number;
}

interface ExamCreatorStudioProps {
  isAdmin?: boolean;
  currentUserName?: string;
  initialSource?: CreatorSourceId;
  incomingBankImport?: IncomingBankImport | null;
  onOpenFullBank?: () => void;
  onExamSaved: (exam: AdminExamDetail) => void;
}

export function ExamCreatorStudio({
  isAdmin = false,
  currentUserName = '',
  initialSource = 'bank',
  incomingBankImport = null,
  onOpenFullBank,
  onExamSaved,
}: ExamCreatorStudioProps) {
  const [activeSource, setActiveSource] = useState<CreatorSourceId>(initialSource);
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [incomingBanner, setIncomingBanner] = useState('');
  const lastImportNonceRef = useRef<number | null>(null);
  const [draft, setDraft] = useState<ExamEditorDraft>({
    title: '',
    description: '',
    grade: 'Lớp 12',
    sourceType: 'bank',
    timeLimitMinutes: 45,
    maxAttempts: 0,
    shuffleQuestions: false,
    shuffleOptions: false,
    showResultsMode: 'immediate',
    showCorrectAnswers: true,
    isOfficialExam: false,
    openAt: '',
    closeAt: '',
    mcqPoints: 0.25,
    saPoints: 0.5,
    maxScore: 10,
    randomPick: { mcq: '', msq: '', sa: '', tl: '' },
    password: '',
    status: 'published',
    isPublic: true,
    questions: [],
    jsonBankImport: {
      enabled: true,
      grade: 'Toán 12',
      chapter: '',
      lesson: '',
      questionType: '',
    },
  });

  useEffect(() => {
    setActiveSource(initialSource);
  }, [initialSource]);

  const handleImport = (
    sourceType: ExamSourceType,
    questions: ExamQuestion[],
    titleHint: string,
    gradeHint: string,
  ) => {
    setDraft((prev) => {
      const nextQuestions = importMode === 'append' ? [...prev.questions, ...questions] : questions;
      return {
        ...prev,
        title: prev.title.trim() ? prev.title : titleHint,
        grade: gradeHint !== 'Khác' ? gradeHint : prev.grade,
        sourceType,
        questions: nextQuestions,
      };
    });
  };

  useEffect(() => {
    if (!incomingBankImport || incomingBankImport.questions.length === 0) return;
    if (lastImportNonceRef.current === incomingBankImport.nonce) return;
    lastImportNonceRef.current = incomingBankImport.nonce;
    setActiveSource('bank');
    handleImport(
      'bank',
      incomingBankImport.questions,
      incomingBankImport.titleHint,
      incomingBankImport.gradeHint,
    );
    setIncomingBanner(
      `✅ Đã nạp ${incomingBankImport.questions.length} câu hỏi từ Ngân hàng câu hỏi vào trình soạn đề bên dưới.`,
    );
  }, [incomingBankImport]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="admin-card">
        <div className="admin-q-head" style={{ marginBottom: '0.65rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              ✨ Chọn nguồn tạo đề thi (6 phương thức)
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
              Tải câu hỏi từ nhiều nguồn khác nhau rồi xem trước, chỉnh sửa &amp; xuất bản lên D1.
            </p>
          </div>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            Khi nạp câu hỏi mới:
            <select
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as 'replace' | 'append')}
              style={{
                padding: '0.35rem 0.55rem',
                borderRadius: 8,
                border: '1.5px solid #c4dfcf',
                background: '#ffffff',
              }}
            >
              <option value="replace">Thay thế danh sách hiện tại</option>
              <option value="append">Nối thêm vào đề đang soạn</option>
            </select>
          </label>
        </div>

        <div className="admin-source-grid">
          {SOURCES.map((src) => (
            <button
              key={src.id}
              type="button"
              className={`admin-source-btn ${activeSource === src.id ? 'is-active' : ''}`}
              onClick={() => setActiveSource(src.id)}
            >
              <strong>
                {src.icon} {src.title}
              </strong>
              <span>
                {src.id === 'bank'
                  ? isAdmin
                    ? 'Ngân hàng D1'
                    : 'Ngân hàng D1 · GV'
                  : src.sub}
              </span>
            </button>
          ))}
        </div>
      </div>

      {incomingBanner && (
        <div className="admin-alert is-success" style={{ marginBottom: 0 }}>
          {incomingBanner}
        </div>
      )}

      {activeSource === 'bank' && (
        <BankSourcePanel
          isAdmin={isAdmin}
          currentUserName={currentUserName}
          onOpenFullBank={onOpenFullBank}
          onImportQuestions={(qs, title, grade) => handleImport('bank', qs, title, grade)}
        />
      )}
      {activeSource === 'json' && (
        <JsonSourcePanel
          isAdmin={isAdmin}
          bankImportOptions={
            draft.jsonBankImport ?? {
              enabled: true,
              grade: 'Toán 12',
              chapter: '',
              lesson: '',
              questionType: '',
            }
          }
          onBankImportOptionsChange={(next) =>
            setDraft((prev) => ({
              ...prev,
              jsonBankImport: next,
            }))
          }
          onImportQuestions={(qs, title, grade) => handleImport('json', qs, title, grade)}
        />
      )}
      {activeSource === 'latex' && (
        <LatexSourcePanel
          onImportQuestions={(qs, title, grade) => handleImport('latex', qs, title, grade)}
        />
      )}
      {activeSource === 'word' && (
        <WordSourcePanel
          onImportQuestions={(qs, title, grade) => handleImport('word', qs, title, grade)}
        />
      )}
      {activeSource === 'pdf' && (
        <PdfSourcePanel
          onImportQuestions={(qs, title, grade) => handleImport('pdf', qs, title, grade)}
        />
      )}
      {activeSource === 'ai' && (
        <AiSourcePanel
          onImportQuestions={(qs, title, grade) => handleImport('ai', qs, title, grade)}
        />
      )}

      <ExamDraftEditor
        draft={draft}
        onChange={setDraft}
        mode="create"
        onSaved={(exam) => onExamSaved(exam)}
      />
    </div>
  );
}
