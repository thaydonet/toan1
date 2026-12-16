import { useState } from 'react';
import type { ExamQuestion } from '@toan1/shared';
import { Bot } from 'lucide-react';
import {
  buildMatrixPrompt,
  defaultMatrix,
  MATH_GRADES,
  MATRIX_MODES,
  type MathGrade,
  type MatrixMode,
  type Semester,
} from '../../../lib/exam/aiMatrix';
import { prepareAIQuizGraphics } from '../../../lib/exam/aiQuizGraphics';
import { generateQuizWithGemini } from '../../../lib/exam/geminiService';
import { GeminiKeyPanel } from '../GeminiKeyPanel';

interface AiSourcePanelProps {
  onImportQuestions: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function AiSourcePanel({ onImportQuestions }: AiSourcePanelProps) {
  const [mode, setMode] = useState<MatrixMode>('thpt2026');
  const [grade, setGrade] = useState<MathGrade>('12');
  const [semester, setSemester] = useState<Semester>('1');
  const [matrix, setMatrix] = useState(() => defaultMatrix('thpt2026', '12', '1'));
  const [content, setContent] = useState('');
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const handleConfigChange = (nextMode: MatrixMode, nextGrade: MathGrade, nextSem: Semester) => {
    setMode(nextMode);
    setGrade(nextGrade);
    setSemester(nextSem);
    setMatrix(defaultMatrix(nextMode, nextGrade, nextSem));
  };

  const handleGenerate = async () => {
    if (!matrix.trim()) {
      setError('Vui lòng nhập ma trận hoặc yêu cầu tạo đề.');
      return;
    }

    setBusy(true);
    setError('');
    setProgress('Đang gọi Gemini AI biên soạn đề thi & lời giải...');
    try {
      const prompt = buildMatrixPrompt(mode, grade, semester, matrix, content, extra);
      const rawJson = await generateQuizWithGemini(prompt, [], {
        onStatus: (msg) => setProgress(msg),
      });
      setProgress('Đang dựng hình TikZ/SVG (nếu có)...');
      const quiz = await prepareAIQuizGraphics(rawJson, (msg) => setProgress(msg));
      setProgress(`✅ Đã tạo xong ${quiz.questions.length} câu hỏi bằng AI!`);
      onImportQuestions(quiz.questions, quiz.title, `Lớp ${grade}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tạo đề bằng AI.');
      setProgress('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-card">
      <div className="admin-q-head">
        <div>
          <h3
            style={{
              margin: 0,
              fontSize: '1.05rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <Bot size={18} /> Tạo đề thi thông minh bằng AI (Lớp 1–12)
          </h3>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
            Sinh đề theo ma trận TN THPT 2026, giữa kỳ, cuối kỳ hoặc chủ đề tùy chỉnh kèm lời giải
            chi tiết.
          </p>
        </div>
      </div>

      <GeminiKeyPanel />

      {error && <div className="admin-alert is-error">{error}</div>}
      {progress && !error && <div className="admin-alert is-success">{progress}</div>}

      <div className="admin-form-grid" style={{ marginBottom: '0.75rem' }}>
        <label className="admin-field">
          Chế độ ma trận
          <select
            value={mode}
            onChange={(e) => handleConfigChange(e.target.value as MatrixMode, grade, semester)}
          >
            {MATRIX_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>

        <label className="admin-field">
          Khối lớp
          <select
            value={grade}
            onChange={(e) => handleConfigChange(mode, e.target.value as MathGrade, semester)}
          >
            {MATH_GRADES.map((g) => (
              <option key={g} value={g}>
                Toán {g}
              </option>
            ))}
          </select>
        </label>

        <label className="admin-field">
          Học kỳ
          <select
            value={semester}
            onChange={(e) => handleConfigChange(mode, grade, e.target.value as Semester)}
          >
            <option value="1">Học kỳ 1</option>
            <option value="2">Học kỳ 2</option>
          </select>
        </label>
      </div>

      <label className="admin-field" style={{ marginBottom: '0.65rem' }}>
        Ma trận / Cấu trúc đề thi
        <textarea rows={5} value={matrix} onChange={(e) => setMatrix(e.target.value)} />
      </label>

      <div className="admin-form-grid" style={{ marginBottom: '0.8rem' }}>
        <label className="admin-field">
          Nội dung kiến thức / bài học trọng tâm (tùy chọn)
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Ví dụ: Khảo sát hàm số, cực trị, giá trị lớn nhất/nhỏ nhất..."
          />
        </label>
        <label className="admin-field">
          Yêu cầu bổ sung (tùy chọn)
          <textarea
            rows={3}
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            placeholder="Ví dụ: Tăng câu hỏi thực tế, không ra số quá lẻ..."
          />
        </label>
      </div>

      <button
        type="button"
        className="admin-btn admin-btn-primary"
        disabled={busy}
        onClick={() => void handleGenerate()}
      >
        <Bot size={15} /> {busy ? 'AI đang soạn đề...' : 'Tạo đề bằng AI & Đưa vào trình sửa'}
      </button>
    </div>
  );
}
