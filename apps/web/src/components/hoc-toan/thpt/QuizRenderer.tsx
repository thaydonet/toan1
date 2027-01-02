import { useEffect, useState } from 'react';
import TracNghiem from './TracNghiem';
import TracNghiemDong from './TracNghiemDong';
import CauHoiDungSai from './CauHoiDungSai';
import DienDapAn from './DienDapAn';

interface QuizItem {
  componentType: 'TracNghiem' | 'TracNghiemDong' | 'CauHoiDungSai' | 'DienDapAn';
  props: Record<string, unknown>;
}

export default function QuizRenderer({ items }: { items: QuizItem[] }) {
  // Incrementing resetKey forces all child components to remount (full state reset)
  const [resetKey, setResetKey] = useState(0);
  // Generate random options only once the browser can grade the displayed answers.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) {
    return <div role="status" style={{ minHeight: '12rem' }}>Đang tải câu hỏi…</div>;
  }

  function handleResetAll() {
    setResetKey(k => k + 1);
    // Scroll back to top of quiz section smoothly
    const heading = document.getElementById('bai-tap-trac-nghiem') ?? document.getElementById('panel-trac-nghiem');
    heading?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="quiz-section">
      {items.map((item, i) => {
        switch (item.componentType) {
          case 'TracNghiem':
            return <TracNghiem key={`${resetKey}-${i}`} index={i + 1} {...(item.props as any)} />;
          case 'TracNghiemDong':
            return <TracNghiemDong key={`${resetKey}-${i}`} index={i + 1} {...(item.props as any)} />;
          case 'CauHoiDungSai':
            return <CauHoiDungSai key={`${resetKey}-${i}`} index={i + 1} {...(item.props as any)} />;
          case 'DienDapAn':
            return <DienDapAn key={`${resetKey}-${i}`} index={i + 1} {...(item.props as any)} />;
          default:
            return null;
        }
      })}

      {/* Reset all button — only show when there are multiple items */}
      {items.length > 1 && (
        <div className="qr-reset-bar">
          <button className="qr-reset-btn" onClick={handleResetAll} aria-label="Làm lại toàn bộ bài tập">
            🔄 Làm lại tất cả (Đổi số & đáp án mới)
          </button>
        </div>
      )}

      <style>{`
        .quiz-section {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .qr-reset-bar {
          display: flex;
          justify-content: center;
          padding: 1.25rem 0 0.5rem;
          border-top: 1.5px dashed var(--border, #e2e8f0);
          margin-top: 0.5rem;
        }
        [data-theme="dark"] .qr-reset-bar {
          border-color: #334155;
        }
        .qr-reset-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.5rem 1.4rem;
          border: 1.5px solid #6366f1;
          border-radius: 0.55rem;
          background: transparent;
          color: #6366f1;
          font-size: 0.87rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.18s;
        }
        .qr-reset-btn:hover {
          background: #6366f1;
          color: #fff;
          box-shadow: 0 4px 14px rgba(99,102,241,0.3);
          transform: translateY(-1px);
        }
        [data-theme="dark"] .qr-reset-btn {
          color: #a5b4fc;
          border-color: #4f46e5;
        }
        [data-theme="dark"] .qr-reset-btn:hover {
          background: #4f46e5;
          color: #fff;
        }
      `}</style>
    </div>
  );
}
