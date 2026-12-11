import { ExternalLink } from 'lucide-react';
import { OnlineExamList } from './OnlineExamList';
import './thi-toan.css';

export function ThiToanHub() {
  return (
    <div className="thi-hub">
      <div className="thi-hub__switch" role="navigation" aria-label="Hai chế độ Thi Toán">
        <button type="button" className="thi-hub__tab is-active" aria-current="page">
          <span className="thi-hub__tab-icon">📝</span>
          <span>
            <strong>Phần 1: Thi theo đề từ giáo viên/admin</strong>
            <small>10 đề thi mới tạo · TN · Đ/S · TLN · Tự luận</small>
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
            <strong>Phần 2: Đấu trường theo lớp</strong>
            <small>Mở trang Đấu trường Toán Lớp 1–12 trong tab mới</small>
          </span>
          <ExternalLink size={18} className="thi-hub__tab-ext" aria-hidden="true" />
        </a>
      </div>

      <OnlineExamList />
    </div>
  );
}
