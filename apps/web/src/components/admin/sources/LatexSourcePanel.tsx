import { useState, type ChangeEvent } from 'react';
import type { ExamQuestion } from '@toan1/shared';
import { Code2, Upload } from 'lucide-react';
import { latexToQuizJson, renderAndUploadTikz } from '../../../lib/cong-cu/latexParser';

interface LatexSourcePanelProps {
  onImportQuestions: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function LatexSourcePanel({ onImportQuestions }: LatexSourcePanelProps) {
  const [title, setTitle] = useState('Đề LaTeX Toán');
  const [texSource, setTexSource] = useState('');
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setTexSource(text);
    setTitle(file.name.replace(/\.tex$/i, '') || 'Đề LaTeX Toán');
    setError('');
  };

  const handleConvert = async () => {
    if (!texSource.trim()) {
      setError('Vui lòng chọn file .tex hoặc dán mã nguồn LaTeX (ex_test).');
      return;
    }

    setBusy(true);
    setError('');
    setProgress('Đang phân tích cấu trúc LaTeX...');
    try {
      const { rawJson, tikzBlocks } = await latexToQuizJson(texSource, title, (msg) =>
        setProgress(msg),
      );

      let serialized = JSON.stringify(rawJson);
      if (tikzBlocks.length > 0) {
        for (let i = 0; i < tikzBlocks.length; i += 1) {
          const block = tikzBlocks[i]!;
          setProgress(`Đang render hình TikZ ${i + 1}/${tikzBlocks.length}...`);
          const rendered = await renderAndUploadTikz(block.code);
          const replacement = rendered.url
            ? `<img src='${rendered.url}' alt='Hình minh họa' style='max-width:100%;height:auto' />`
            : rendered.svg
              ? rendered.svg
              : '[ẢNH CHƯA CÓ LINK]';
          serialized = serialized.split(`[[TIKZ:${block.id}]]`).join(replacement);
        }
      }

      const finalData = JSON.parse(serialized) as {
        title: string;
        questions: Array<{
          type: 'mcq' | 'msq' | 'sa' | 'tl';
          question: string;
          option_a?: string;
          option_b?: string;
          option_c?: string;
          option_d?: string;
          correct_option?: string;
          explanation?: string;
          difficulty_level?: 'easy' | 'medium' | 'hard';
        }>;
      };

      if (!finalData.questions.length) {
        throw new Error('Không tìm thấy câu hỏi \\begin{ex}...\\end{ex} trong mã LaTeX.');
      }

      const normalized: ExamQuestion[] = finalData.questions.map((q, idx) => ({
        id: `tex_${Date.now()}_${idx + 1}`,
        type: q.type,
        question: q.question,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        correct_option: q.correct_option ?? '',
        explanation: q.explanation ?? '',
        difficulty: q.difficulty_level ?? 'medium',
      }));

      setProgress(`✅ Đã chuyển đổi ${normalized.length} câu hỏi thành công!`);
      onImportQuestions(normalized, finalData.title || title, 'Khác');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi bóc tách file LaTeX.');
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
            <Code2 size={18} /> Nhập đề từ File LaTeX (ex_test)
          </h3>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
            Hỗ trợ môi trường <code>\begin&#123;ex&#125;...\end&#123;ex&#125;</code>, choice,
            choiceTF, shortans và tự động render TikZ sang SVG.
          </p>
        </div>

        <label className="admin-btn admin-btn-secondary">
          <Upload size={14} /> Chọn file .tex
          <input type="file" accept=".tex,.txt" hidden onChange={(e) => void handleFile(e)} />
        </label>
      </div>

      {error && <div className="admin-alert is-error">{error}</div>}
      {progress && !error && <div className="admin-alert is-success">{progress}</div>}

      <label className="admin-field" style={{ marginBottom: '0.65rem' }}>
        Tiêu đề đề thi
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>

      <label className="admin-field" style={{ marginBottom: '0.8rem' }}>
        Mã nguồn LaTeX
        <textarea
          rows={9}
          value={texSource}
          onChange={(e) => setTexSource(e.target.value)}
          placeholder="Dán nội dung file .tex chứa các khối \begin{ex}...\end{ex}..."
          style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem' }}
        />
      </label>

      <button
        type="button"
        className="admin-btn admin-btn-primary"
        disabled={busy}
        onClick={() => void handleConvert()}
      >
        {busy ? 'Đang chuyển đổi...' : 'Bóc tách LaTeX & Đưa vào đề'}
      </button>
    </div>
  );
}
