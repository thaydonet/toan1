import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { OnlineExamList } from './OnlineExamList';
import { PrimaryPeriodicExamList } from './PrimaryPeriodicExamList';
import './thi-toan.css';

type ThiTab = 'teacher' | 'periodic';

export function ThiToanHub() {
  const [activeTab, setActiveTab] = useState<ThiTab>('teacher');
  const [initialGrade, setInitialGrade] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const gradeParam = Number(params.get('grade'));
    if (Number.isInteger(gradeParam) && gradeParam >= 1 && gradeParam <= 5) {
      setInitialGrade(gradeParam);
    }
    if (tabParam === 'periodic') {
      setActiveTab('periodic');
    }
  }, []);

  return (
    <div className="thi-hub">
      <div className="thi-hub__switch" role="navigation" aria-label="Các chế độ Thi Toán">
        <button
          type="button"
          className={`thi-hub__tab ${activeTab === 'teacher' ? 'is-active' : ''}`}
          aria-current={activeTab === 'teacher' ? 'page' : undefined}
          onClick={() => setActiveTab('teacher')}
        >
          <span className="thi-hub__tab-icon">📝</span>
          <span>
            <strong>Phần 1: Đề thi từ giáo viên/admin</strong>
            <small>Đề thi mới tạo · TN · Đ/S · TLN · Tự luận</small>
          </span>
        </button>

        <button
          type="button"
          className={`thi-hub__tab ${activeTab === 'periodic' ? 'is-active' : ''}`}
          aria-current={activeTab === 'periodic' ? 'page' : undefined}
          onClick={() => setActiveTab('periodic')}
        >
          <span className="thi-hub__tab-icon">📘</span>
          <span>
            <strong>Phần 2: Đề định kì Tiểu học (20 đề)</strong>
            <small>Lớp 1–5 · Giữa HK1 · Cuối HK1 · Giữa HK2 · Cuối năm</small>
          </span>
        </button>

        <a
          href="/dau-truong-toan/"
          target="_blank"
          rel="noopener noreferrer"
          className="thi-hub__tab thi-hub__tab--external"
        >
          <span className="thi-hub__tab-icon">🏆</span>
          <span>
            <strong>Phần 3: Đấu trường theo lớp</strong>
            <small>Mở trang Đấu trường Toán Lớp 1–12 trong tab mới</small>
          </span>
          <ExternalLink size={18} className="thi-hub__tab-ext" aria-hidden="true" />
        </a>
      </div>

      {activeTab === 'periodic' ? (
        <PrimaryPeriodicExamList key={`periodic-${initialGrade ?? 'all'}`} initialGrade={initialGrade} />
      ) : (
        <OnlineExamList />
      )}
    </div>
  );
}
