import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { LiveRoomHost } from './LiveRoomHost';
import { LiveRoomPlayer } from './LiveRoomPlayer';
import './dau-truong-toan.css';

export function LiveRoomHub() {
  const [role, setRole] = useState<'player' | 'host'>('player');
  const [initialPin, setInitialPin] = useState('');
  const [initialExamId, setInitialExamId] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pin = params.get('pin');
    const examId = params.get('examId');
    const isHost = params.get('host') === '1' || Boolean(examId);
    if (pin) setInitialPin(pin);
    if (examId) setInitialExamId(examId);
    if (isHost) setRole('host');
  }, []);

  return (
    <div className="dt-shell">
      <section className="dt-hero">
        <nav className="dt-breadcrumb" aria-label="Breadcrumb">
          <a href="/">Trang chủ</a>
          <span aria-hidden="true">/</span>
          <a href="/dau-truong-toan/">Đấu trường Toán</a>
          <span aria-hidden="true">/</span>
          <span>Phòng PIN 6 số</span>
        </nav>

        <div className="dt-hero__row">
          <div>
            <span className="dt-badge">📡 PHÒNG GAME SHOW TRỰC TIẾP</span>
            <h1 className="dt-title">Phòng Thi Đấu Mã PIN 6 Số</h1>
            <p className="dt-sub">
              Giáo viên mở phòng trực tiếp trên lớp; học sinh nhập mã PIN 6 số trên điện thoại hoặc
              máy tính để cùng trả lời theo nhịp và xem bảng xếp hạng tức thì.
            </p>
          </div>
          <a href="/dau-truong-toan/" className="dt-back-link">
            <ArrowLeft size={16} /> Về Đấu trường Toán
          </a>
        </div>
      </section>

      <div className="dt-filter-bar" role="tablist" aria-label="Chọn vai trò phòng thi">
        <button
          type="button"
          role="tab"
          aria-selected={role === 'player'}
          className={`dt-filter-btn ${role === 'player' ? 'is-active' : ''}`}
          onClick={() => setRole('player')}
        >
          🎮 Học sinh nhập PIN
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={role === 'host'}
          className={`dt-filter-btn ${role === 'host' ? 'is-active' : ''}`}
          onClick={() => setRole('host')}
        >
          📡 Giáo viên mở phòng
        </button>
      </div>

      {role === 'host' ? (
        <LiveRoomHost initialExamId={initialExamId || undefined} />
      ) : (
        <LiveRoomPlayer initialPin={initialPin || undefined} />
      )}
    </div>
  );
}
