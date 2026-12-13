import { useMemo, useState } from 'react';
import type { LearningCatalog } from '../../lib/hoc-toan/catalog-helpers';
import {
  buildPrintableWorksheet,
  type WorksheetDifficulty,
} from '../../lib/hoc-toan/worksheet';
import MathContent from './MathContent';

interface PrintableWorksheetProps {
  catalog: LearningCatalog;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export default function PrintableWorksheet({ catalog }: PrintableWorksheetProps) {
  const [chapterSlug, setChapterSlug] = useState<string>('');
  const [count, setCount] = useState<number>(10);
  const [difficulty, setDifficulty] = useState<WorksheetDifficulty>('mixed');
  const [includeAnswerKey, setIncludeAnswerKey] = useState<boolean>(true);
  const [seedNonce, setSeedNonce] = useState<number>(1);

  const seed = `lop-${catalog.grade}-de-${seedNonce}`;

  const worksheet = useMemo(
    () =>
      buildPrintableWorksheet(catalog, {
        chapterSlug: chapterSlug || undefined,
        count,
        difficulty,
        seed,
      }),
    [catalog, chapterSlug, count, difficulty, seed],
  );

  return (
    <div className="worksheet-root">
      <div className="worksheet-controls no-print">
        <div className="worksheet-controls__head">
          <div>
            <h2>🖨️ Góc Phụ huynh &amp; Giáo viên — In phiếu bài tập A4</h2>
            <p className="learn-muted">
              Tạo phiếu luyện tập chuẩn khổ A4 từ bộ sinh bài Toán {catalog.grade} (có thể in hoặc
              lưu thành PDF sạch không dính thanh điều hướng web).
            </p>
          </div>
          <div className="worksheet-controls__actions">
            <button
              type="button"
              className="learn-button secondary"
              onClick={() => setSeedNonce((n) => n + 1)}
            >
              🔀 Tạo đề mới
            </button>
            <button
              type="button"
              className="learn-button"
              onClick={() => {
                if (typeof window !== 'undefined') window.print();
              }}
            >
              🖨️ In phiếu A4 (PDF)
            </button>
          </div>
        </div>

        <div className="worksheet-controls__grid">
          <label>
            Phạm vi kiến thức
            <select
              value={chapterSlug}
              onChange={(e) => setChapterSlug(e.target.value)}
            >
              <option value="">Cả năm — Toán {catalog.grade}</option>
              {catalog.chapters.map((chapter, index) => (
                <option key={chapter.slug} value={chapter.slug}>
                  Tập {chapter.volume} · Chủ đề {index + 1}: {chapter.title}
                </option>
              ))}
            </select>
          </label>

          <label>
            Số câu hỏi
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              <option value={10}>10 câu</option>
              <option value={12}>12 câu</option>
              <option value={15}>15 câu</option>
            </select>
          </label>

          <label>
            Mức độ
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as WorksheetDifficulty)}
            >
              <option value="mixed">Hỗn hợp</option>
              <option value="basic">Cơ bản</option>
              <option value="standard">Thành thạo</option>
              <option value="challenge">Thử thách</option>
            </select>
          </label>

          <label className="worksheet-checkbox">
            <input
              type="checkbox"
              checked={includeAnswerKey}
              onChange={(e) => setIncludeAnswerKey(e.target.checked)}
            />
            <span>In kèm đáp án &amp; lời giải ở trang cuối</span>
          </label>
        </div>
      </div>

      <article className="printable-worksheet-sheet" aria-label="Bản xem trước phiếu bài tập A4">
        <header className="worksheet-header">
          <div className="worksheet-header__brand">TOAN1.COM — PHIẾU BÀI TẬP TOÁN LỚP {catalog.grade}</div>
          <p className="worksheet-header__meta">
            <strong>Phạm vi:</strong> {worksheet.scopeTitle} · <strong>Mức độ:</strong>{' '}
            {worksheet.difficultyLabel} · <strong>Số câu:</strong> {worksheet.items.length} ·{' '}
            <strong>Mã đề:</strong> #{seedNonce}
          </p>
          <div className="worksheet-student-row">
            <span>Họ và tên: ....................................................</span>
            <span>Lớp: ...............</span>
            <span>Ngày: ...../...../.........</span>
            <span>Điểm: ......../10</span>
          </div>
        </header>

        <ol className="worksheet-questions">
          {worksheet.items.map((item) => (
            <li key={item.id} className="worksheet-question">
              <div className="worksheet-question__prompt">
                <strong>Câu {item.number}.</strong>{' '}
                <MathContent content={item.prompt} className="worksheet-inline-math" />
              </div>

              {item.questionType === 'fill_number' ? (
                <div className="worksheet-fill-line">
                  Đáp số: ........................................................
                </div>
              ) : (
                <div className="worksheet-options">
                  {item.options.map((opt, idx) => (
                    <div key={`${item.id}-opt-${idx}`} className="worksheet-option">
                      <span className="worksheet-option__key">
                        {OPTION_LETTERS[idx] ?? idx + 1}.
                      </span>
                      <MathContent content={opt} className="worksheet-inline-math" />
                    </div>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>

        {includeAnswerKey && (
          <section className="worksheet-answer-key" aria-label="Đáp án và hướng dẫn chấm">
            <h3>ĐÁP ÁN &amp; HƯỚNG DẪN CHẤM (PHIẾU LỚP {catalog.grade} · MÃ ĐỀ #{seedNonce})</h3>
            <ol className="worksheet-answers-list">
              {worksheet.items.map((item) => (
                <li key={`${item.id}-ans`} className="worksheet-answer-item">
                  <div className="worksheet-answer-item__head">
                    <strong>Câu {item.number}:</strong>{' '}
                    <MathContent
                      content={item.correctAnswerText}
                      className="worksheet-inline-math"
                    />
                  </div>
                  {item.explanation ? (
                    <div className="worksheet-answer-item__explain">
                      <MathContent content={item.explanation} className="worksheet-inline-math" />
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        )}
      </article>
    </div>
  );
}
