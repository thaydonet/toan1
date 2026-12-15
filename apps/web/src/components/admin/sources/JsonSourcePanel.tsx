import { useState, type ChangeEvent } from 'react';
import type { ExamQuestion } from '@toan1/shared';
import { FileJson, Upload, Wrench } from 'lucide-react';
import { validateJsonContent } from '../../../lib/cong-cu/quizJsonValidator';
import { detectGradeAndChapterFromText } from '../../../lib/exam/d1BankImport';
import { parseLenientQuizJson } from '../../../lib/exam/lenientQuizParser';
import type { JsonBankImportDraft } from '../ExamDraftEditor';

interface JsonSourcePanelProps {
  isAdmin?: boolean;
  bankImportOptions: JsonBankImportDraft;
  onBankImportOptionsChange: (next: JsonBankImportDraft) => void;
  onImportQuestions: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function JsonSourcePanel({
  isAdmin = false,
  bankImportOptions,
  onBankImportOptionsChange,
  onImportQuestions,
}: JsonSourcePanelProps) {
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

    const firstDangToan = recovered.questions.find((q) => q.dang_toan)?.dang_toan ?? '';
    const detectedGrade =
      detectGradeAndChapterFromText(recovered.title).grade ??
      detectGradeAndChapterFromText(firstDangToan).grade;
    const gradeMatch = detectedGrade ? /\b(1[0-2]|[1-9])\b/.exec(detectedGrade) : null;
    const resolvedGradeHint = gradeMatch?.[1] ? `Lớp ${gradeMatch[1]}` : 'Khác';

    setStatus({
      type: recovered.rawParsedSuccessfully ? 'success' : 'warning',
      msg: `Đã nạp ${recovered.questions.length} câu hỏi.${
        recovered.warnings.length ? ` ${recovered.warnings.join(' ')}` : ''
      }`,
    });
    if (recovered.title.trim() && !bankImportOptions.examTitle.trim()) {
      onBankImportOptionsChange({
        ...bankImportOptions,
        examTitle: recovered.title.trim(),
      });
    }
    onImportQuestions(recovered.questions, recovered.title, resolvedGradeHint);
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
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#166534' }}>
            {bankImportOptions.enabled ? (
              <>
                Sau khi bấm <strong>Xuất bản đề lên D1</strong>, các câu hỏi mới sẽ được lưu vào{' '}
                <strong>{isAdmin ? 'Ngân hàng D1' : 'Ngân hàng GV (cá nhân)'}</strong> theo Tên đề
                thi, Mục (Chương) và Dạng bạn nhập.
              </>
            ) : (
              <>
                Mặc định chỉ tạo đề thi (không ghi vào{' '}
                <strong>{isAdmin ? 'Ngân hàng D1' : 'Ngân hàng GV'}</strong>). Tích chọn bên dưới
                nếu muốn lưu câu hỏi vào ngân hàng.
              </>
            )}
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

      <div
        style={{
          marginBottom: '0.85rem',
          padding: '0.75rem 0.9rem',
          borderRadius: 10,
          border: '1px solid #d4e7dc',
          background: bankImportOptions.enabled ? '#f2fbf5' : '#f8fbf9',
        }}
      >
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 700,
            fontSize: '0.88rem',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={bankImportOptions.enabled}
            onChange={(e) =>
              onBankImportOptionsChange({
                ...bankImportOptions,
                enabled: e.target.checked,
              })
            }
          />
          Ghi vào {isAdmin ? 'Ngân hàng D1' : 'Ngân hàng GV'}
        </label>

        {bankImportOptions.enabled && (
          <div className="admin-form-grid" style={{ marginTop: '0.75rem' }}>
            <label className="admin-field">
              Tên đề thi
              <input
                type="text"
                value={bankImportOptions.examTitle}
                onChange={(e) =>
                  onBankImportOptionsChange({
                    ...bankImportOptions,
                    examTitle: e.target.value,
                  })
                }
                placeholder="VD: Đề kiểm tra giữa kỳ 1"
              />
            </label>
            <label className="admin-field">
              Mục (Chương)
              <input
                type="text"
                value={bankImportOptions.chapter}
                onChange={(e) =>
                  onBankImportOptionsChange({
                    ...bankImportOptions,
                    chapter: e.target.value,
                  })
                }
                placeholder="VD: Chương 1: Hàm số"
              />
            </label>
            <label className="admin-field">
              Dạng
              <input
                type="text"
                value={bankImportOptions.questionType}
                onChange={(e) =>
                  onBankImportOptionsChange({
                    ...bankImportOptions,
                    questionType: e.target.value,
                  })
                }
                placeholder="VD: Dạng 1: Đơn điệu & cực trị"
              />
            </label>
          </div>
        )}
      </div>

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
