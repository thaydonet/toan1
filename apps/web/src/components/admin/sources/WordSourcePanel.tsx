import { useState, type ChangeEvent } from 'react';
import type { ExamQuestion } from '@toan1/shared';
import { FileText, Upload } from 'lucide-react';
import { docxToQuizJson } from '../../../lib/exam/docxParser';

interface WordSourcePanelProps {
  onImportQuestions: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function WordSourcePanel({ onImportQuestions }: WordSourcePanelProps) {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File) => {
    setBusy(true);
    setError('');
    setStatus('Đang đọc file Word (.docx)...');
    try {
      const result = await docxToQuizJson(file, title || undefined, (msg) => setStatus(msg));
      setStatus(`✅ Đã trích xuất ${result.questions.length} câu hỏi từ file Word!`);
      onImportQuestions(result.questions, result.title, 'Khác');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi đọc file Word.');
      setStatus('');
    } finally {
      setBusy(false);
    }
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void handleFile(file);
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
            <FileText size={18} /> Nhập đề từ File Word (.docx)
          </h3>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
            Tự động chuyển công thức Word OMML &amp; MathType sang LaTeX, nhận diện đáp án gạch chân
            / dấu * và ảnh nhúng.
          </p>
        </div>
      </div>

      {error && <div className="admin-alert is-error">{error}</div>}
      {status && !error && <div className="admin-alert is-success">{status}</div>}

      <label className="admin-field" style={{ marginBottom: '0.8rem' }}>
        Tên đề thi (tùy chọn — bỏ trống sẽ lấy tên file)
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ví dụ: Đề kiểm tra giữa kỳ 1 Toán 12"
        />
      </label>

      <label
        className="admin-dropzone"
        style={{ display: 'block' }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files?.[0];
          if (file) void handleFile(file);
        }}
      >
        <input
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          hidden
          disabled={busy}
          onChange={onInputChange}
        />
        <Upload size={28} style={{ margin: '0 auto 0.4rem', color: '#00b06f' }} />
        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
          {busy ? 'Đang xử lý file Word...' : 'Bấm để chọn file .docx hoặc kéo thả vào đây'}
        </div>
        <div style={{ fontSize: '0.78rem', color: '#587166', marginTop: '0.2rem' }}>
          Tối đa 10 MB · Hỗ trợ định dạng Câu 1. ... A. ... B. ... C. ... D. ...
        </div>
      </label>
    </div>
  );
}
