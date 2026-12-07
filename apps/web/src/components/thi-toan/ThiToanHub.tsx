import { useEffect, useState } from 'react';
import { MathArenaGame } from './MathArenaGame';
import { OnlineExamList } from './OnlineExamList';
import './thi-toan.css';

type ThiToanTab = 'dau-truong' | 'de-thi';

function readInitialTab(): ThiToanTab {
  if (typeof window === 'undefined') return 'dau-truong';
  const param = new URLSearchParams(window.location.search).get('tab');
  return param === 'de-thi' ? 'de-thi' : 'dau-truong';
}

export function ThiToanHub() {
  const [activeTab, setActiveTab] = useState<ThiToanTab>(readInitialTab);

  useEffect(() => {
    setActiveTab(readInitialTab());
  }, []);

  const switchTab = (tab: ThiToanTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  return (
    <div className="thi-hub">
      <div className="thi-hub__switch" role="tablist" aria-label="Hai chế độ Thi Toán">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'dau-truong'}
          className={`thi-hub__tab ${activeTab === 'dau-truong' ? 'is-active' : ''}`}
          onClick={() => switchTab('dau-truong')}
        >
          <span className="thi-hub__tab-icon">🏆</span>
          <span>
            <strong>Phần 1: Đấu trường theo lớp</strong>
            <small>Luyện tính nhẩm nhanh Lớp 1–12</small>
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'de-thi'}
          className={`thi-hub__tab ${activeTab === 'de-thi' ? 'is-active' : ''}`}
          onClick={() => switchTab('de-thi')}
        >
          <span className="thi-hub__tab-icon">📝</span>
          <span>
            <strong>Phần 2: Thi theo đề từ /admin</strong>
            <small>Đề chuẩn TN · Đ/S · TLN · Tự luận</small>
          </span>
        </button>
      </div>

      {activeTab === 'dau-truong' ? <MathArenaGame /> : <OnlineExamList />}
    </div>
  );
}
