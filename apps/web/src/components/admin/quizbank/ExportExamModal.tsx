import { useState } from 'react';
import { Download, FileJson, Printer, X } from 'lucide-react';
import {
  exportQuizBankJson,
  exportQuizBankPrintableHtml,
  type QuizBankQuestion,
} from '../../../lib/exam/quizbankApi';

interface ExportExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedQuestions: QuizBankQuestion[];
  defaultTitle: string;
}

export function ExportExamModal({
  isOpen,
  onClose,
  selectedQuestions,
  defaultTitle,
}: ExportExamModalProps) {
  const [format, setFormat] = useState<'html' | 'json'>('html');
  const [examName, setExamName] = useState(defaultTitle || 'Đề kiểm tra Toán');
  const [examCount, setExamCount] = useState(1);
  const [startCode, setStartCode] = useState(101);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleMcqOptions, setShuffleMcqOptions] = useState(true);
  const [headerLeftTop, setHeaderLeftTop] = useState('SỞ GD&ĐT / TRƯỜNG THPT');
  const [headerLeftBottom, setHeaderLeftBottom] = useState('TỔ TOÁN');
  const [headerRightTop, setHeaderRightTop] = useState('ĐỀ KIỂM TRA ĐỊNH KỲ');
  const [headerRightBottom, setHeaderRightBottom] = useState('Thời gian làm bài: 45 phút');

  if (!isOpen) return null;

  const handleExport = () => {
    if (selectedQuestions.length === 0) return;
    if (format === 'json') {
      exportQuizBankJson(selectedQuestions, examName);
    } else {
      exportQuizBankPrintableHtml(selectedQuestions, {
        examName,
        examCount,
        startCode,
        shuffleQuestions,
        shuffleMcqOptions,
        headerLeftTop,
        headerLeftBottom,
        headerRightTop,
        headerRightBottom,
      });
    }
    onClose();
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Tải hoặc in đề thi"
    >
      <div className="admin-modal" style={{ maxWidth: 640 }}>
        <div className="admin-modal__head">
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
              🖨️ Tải xuống / In đề thi ({selectedQuestions.length} câu)
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
              Mỗi mã đề sẽ tự sinh một bộ biến số mới cho các câu hỏi động.
            </p>
          </div>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`admin-btn ${format === 'html' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
              onClick={() => setFormat('html')}
            >
              <Printer size={14} /> Đề HTML có KaTeX (In / Lưu PDF)
            </button>
            <button
              type="button"
              className={`admin-btn ${format === 'json' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
              onClick={() => setFormat('json')}
            >
              <FileJson size={14} /> File JSON (Tương thích nhập lại)
            </button>
          </div>

          <div className="admin-form-grid">
            <label className="admin-field" style={{ gridColumn: '1 / -1' }}>
              Tên đề thi
              <input value={examName} onChange={(e) => setExamName(e.target.value)} />
            </label>

            {format === 'html' && (
              <>
                <label className="admin-field">
                  Số mã đề tạo (1–10)
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={examCount}
                    onChange={(e) =>
                      setExamCount(Math.max(1, Math.min(10, Number(e.target.value) || 1)))
                    }
                  />
                </label>
                <label className="admin-field">
                  Mã đề bắt đầu
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={startCode}
                    onChange={(e) => setStartCode(Math.max(1, Number(e.target.value) || 101))}
                  />
                </label>
                <label className="admin-field">
                  Tiêu đề trái (dòng trên)
                  <input value={headerLeftTop} onChange={(e) => setHeaderLeftTop(e.target.value)} />
                </label>
                <label className="admin-field">
                  Tiêu đề trái (dòng dưới)
                  <input
                    value={headerLeftBottom}
                    onChange={(e) => setHeaderLeftBottom(e.target.value)}
                  />
                </label>
                <label className="admin-field">
                  Tiêu đề phải (dòng trên)
                  <input
                    value={headerRightTop}
                    onChange={(e) => setHeaderRightTop(e.target.value)}
                  />
                </label>
                <label className="admin-field">
                  Tiêu đề phải (dòng dưới)
                  <input
                    value={headerRightBottom}
                    onChange={(e) => setHeaderRightBottom(e.target.value)}
                  />
                </label>
              </>
            )}
          </div>

          {format === 'html' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
              <label className="qb-check-label">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                />
                Trộn câu hỏi theo từng mã đề
              </label>
              <label className="qb-check-label">
                <input
                  type="checkbox"
                  checked={shuffleMcqOptions}
                  onChange={(e) => setShuffleMcqOptions(e.target.checked)}
                />
                Trộn đáp án A/B/C/D
              </label>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
              Hủy
            </button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={handleExport}>
              <Download size={14} /> Tải xuống ngay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
