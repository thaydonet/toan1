import { useEffect, useState, type ChangeEvent } from 'react';
import type { ExamQuestion } from '@toan1/shared';
import { FileUp, Sparkles } from 'lucide-react';
import { buildSourceExamPrompt, type ExamMode } from '../../../lib/exam/aiQuiz';
import { prepareAIQuizGraphics } from '../../../lib/exam/aiQuizGraphics';
import { generateQuizWithGemini } from '../../../lib/exam/geminiService';
import { readSourceExamFile } from '../../../lib/exam/sourceExamFile';
import { GeminiKeyPanel } from '../GeminiKeyPanel';

interface PdfSourcePanelProps {
  onImportQuestions: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function PdfSourcePanel({ onImportQuestions }: PdfSourcePanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pdfUrl, setPdfUrl] = useState('');
  const [attachment, setAttachment] = useState<{ mimeType: string; data: string } | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [mode, setMode] = useState<ExamMode>('extract');
  const [use2025, setUse2025] = useState(false);
  const [solveMissing, setSolveMissing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file || !file.name.toLowerCase().endsWith('.pdf')) {
      setPdfUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPdfUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFile = async (picked: File) => {
    setError('');
    setProgress('');
    try {
      const source = await readSourceExamFile(picked);
      setFile(picked);
      setAttachment(source.attachment);
      setExtractedText(source.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đọc được file.');
    }
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) void handleFile(f);
  };

  const handleProcessPdf = async () => {
    if (!attachment && !extractedText.trim()) {
      setError('Vui lòng tải lên file PDF (hoặc dán nội dung đề).');
      return;
    }

    setBusy(true);
    setError('');
    setProgress('Đang gửi tài liệu PDF tới Gemini AI...');
    try {
      const prompt = buildSourceExamPrompt(mode, extractedText, use2025, solveMissing);
      const rawJson = await generateQuizWithGemini(prompt, attachment ? [attachment] : [], {
        onStatus: (msg) => setProgress(msg),
      });
      setProgress('Đang kiểm tra và dựng hình TikZ/SVG nếu có...');
      const quiz = await prepareAIQuizGraphics(rawJson, (msg) => setProgress(msg));
      setProgress(`✅ Đã xử lý ${quiz.questions.length} câu hỏi từ PDF!`);
      onImportQuestions(quiz.questions, quiz.title, 'Khác');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi xử lý file PDF.');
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
            <FileUp size={18} /> Nhập đề từ File PDF (kể cả bản Scan)
          </h3>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
            Trích xuất nguyên đề PDF hoặc sinh đề tương tự (đổi số liệu) với AI + dựng lại hình vẽ
            TikZ/SVG.
          </p>
        </div>
      </div>

      <GeminiKeyPanel />

      {error && <div className="admin-alert is-error">{error}</div>}
      {progress && !error && <div className="admin-alert is-success">{progress}</div>}

      <label
        className="admin-dropzone"
        style={{ display: 'block', marginBottom: '0.8rem' }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
      >
        <input
          type="file"
          accept=".pdf,.txt,.tex"
          hidden
          disabled={busy}
          onChange={onInputChange}
        />
        <FileUp size={26} style={{ margin: '0 auto 0.35rem', color: '#00b06f' }} />
        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
          {file ? `Đã chọn: ${file.name}` : 'Chọn hoặc kéo thả file PDF (tối đa 10 MB)'}
        </div>
      </label>

      {pdfUrl && (
        <details style={{ marginBottom: '0.8rem' }}>
          <summary
            style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', color: '#087f6c' }}
          >
            Xem trước PDF gốc
          </summary>
          <iframe
            title="PDF Preview"
            src={pdfUrl}
            style={{
              width: '100%',
              height: 360,
              border: '1px solid #c4dfcf',
              borderRadius: 8,
              marginTop: 8,
            }}
          />
        </details>
      )}

      <div className="admin-form-grid" style={{ marginBottom: '0.8rem' }}>
        <label className="admin-field">
          Chế độ xử lý
          <select value={mode} onChange={(e) => setMode(e.target.value as ExamMode)}>
            <option value="extract">Trích xuất nguyên đề PDF sang JSON</option>
            <option value="similar">Tạo đề tương tự (đổi số liệu)</option>
          </select>
        </label>

        {mode === 'extract' ? (
          <label className="admin-field" style={{ justifyContent: 'center' }}>
            <span>Tùy chọn đáp án</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: 600,
              }}
            >
              <input
                type="checkbox"
                checked={solveMissing}
                onChange={(e) => setSolveMissing(e.target.checked)}
                style={{ width: 'auto' }}
              />
              AI tự giải nếu PDF thiếu đáp án
            </span>
          </label>
        ) : (
          <label className="admin-field" style={{ justifyContent: 'center' }}>
            <span>Cấu trúc đề mới</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: 600,
              }}
            >
              <input
                type="checkbox"
                checked={use2025}
                onChange={(e) => setUse2025(e.target.checked)}
                style={{ width: 'auto' }}
              />
              Ép cấu trúc TN THPT (12 TN + 4 Đ/S + 6 TLN)
            </span>
          </label>
        )}
      </div>

      <button
        type="button"
        className="admin-btn admin-btn-primary"
        disabled={busy}
        onClick={() => void handleProcessPdf()}
      >
        <Sparkles size={15} /> {busy ? 'Đang xử lý PDF...' : 'Phân tích PDF & Đưa vào đề'}
      </button>
    </div>
  );
}
