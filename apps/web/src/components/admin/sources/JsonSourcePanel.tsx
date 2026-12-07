import { useState, type ChangeEvent } from 'react';
import type { ExamQuestion } from '@toan1/shared';
import { FileJson, Upload, Wrench } from 'lucide-react';
import { validateJsonContent } from '../../../lib/cong-cu/quizJsonValidator';
import { parseLenientQuizJson } from '../../../lib/exam/lenientQuizParser';

interface JsonSourcePanelProps {
  onImportQuestions: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function JsonSourcePanel({ onImportQuestions }: JsonSourcePanelProps) {
  const [jsonText, setJsonText] = useState('');
  const [status, setStatus] = useState<{
    type: 'success' | 'warning' | 'error';
    msg: string;
  } | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
    setStatus(null);
  };

  const handleParseAndLoad = (lenient: boolean) => {
    if (!jsonText.trim()) {
      setStatus({ type: 'error', msg: 'Vui lòng tải file .json hoặc dán nội dung JSON.' });
      return;
    }

    if (!lenient) {
      const check = validateJsonContent(jsonText);
      if (!check.isValid) {
        setStatus({
          type: 'error',
          msg: `${check.message}${check.suggestion ? ` — ${check.suggestion}` : ''}`,
        });
        return;
      }
    }

    const recovered = parseLenientQuizJson(jsonText);
    if (recovered.questions.length === 0) {
      setStatus({ type: 'error', msg: recovered.warnings[0] || 'Không đọc được câu hỏi từ JSON.' });
      return;
    }

    setStatus({
      type: recovered.rawParsedSuccessfully ? 'success' : 'warning',
      msg: `Đã nạp ${recovered.questions.length} câu hỏi.${
        recovered.warnings.length ? ` ${recovered.warnings.join(' ')}` : ''
      }`,
    });
    onImportQuestions(recovered.questions, recovered.title, 'Khác');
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
            <FileJson size={18} /> Nhập đề từ File JSON
          </h3>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
            Hỗ trợ file JSON chuẩn hoặc phục hồi JSON có lỗi escape LaTeX / dấu phẩy thừa.
          </p>
        </div>

        <label className="admin-btn admin-btn-secondary">
          <Upload size={14} /> Chọn file .json
          <input
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => void handleFile(e)}
          />
        </label>
      </div>

      {status && (
        <div
          className={`admin-alert ${
            status.type === 'error'
              ? 'is-error'
              : status.type === 'warning'
                ? 'is-warning'
                : 'is-success'
          }`}
        >
          {status.msg}
        </div>
      )}

      <label className="admin-field" style={{ marginBottom: '0.8rem' }}>
        Nội dung JSON đề thi
        <textarea
          rows={9}
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          placeholder='{"title":"Đề Toán 12","questions":[{"type":"mcq","question":"...","option_a":"...","option_b":"...","option_c":"...","option_d":"...","correct_option":"A"}]}'
          style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem' }}
        />
      </label>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          type="button"
          className="admin-btn admin-btn-primary"
          onClick={() => handleParseAndLoad(false)}
        >
          Kiểm tra &amp; Đưa vào đề
        </button>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => handleParseAndLoad(true)}
        >
          <Wrench size={14} /> Phục hồi JSON lỗi &amp; Đưa vào đề
        </button>
      </div>
    </div>
  );
}
