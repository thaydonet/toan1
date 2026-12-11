import { useEffect, useState, type SyntheticEvent } from 'react';
import type { PublicUser } from '@toan1/shared';
import { BookOpenCheck, LogOut, Save, UserCog, Users } from 'lucide-react';
import { updateMyProfile } from '../../lib/auth';
import { ExamManagerTab } from '../admin/ExamManagerTab';
import { StudentsTab } from '../admin/StudentsTab';
import '../admin/admin.css';

interface Props {
  user: PublicUser;
  onLogout: () => void;
}

type TeacherAccountTab = 'students' | 'exams' | 'profile';

function readInitialTeacherTab(): TeacherAccountTab {
  if (typeof window === 'undefined') return 'students';
  const param = new URLSearchParams(window.location.search).get('tab');
  if (param === 'exams' || param === 'profile' || param === 'students') {
    return param;
  }
  return 'students';
}

export function TeacherAccountPortal({ user, onLogout }: Props) {
  const [activeTab, setActiveTab] = useState<TeacherAccountTab>(readInitialTeacherTab);
  const [editName, setEditName] = useState(user.fullName);
  const [editClass, setEditClass] = useState(user.studentClass ?? '');
  const [editCode, setEditCode] = useState(user.studentCode ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setEditName(user.fullName);
    setEditClass(user.studentClass ?? '');
    setEditCode(user.studentCode ?? '');
  }, [user]);

  const switchTab = (tab: TeacherAccountTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleUpdateProfile = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await updateMyProfile({
        fullName: editName.trim(),
        studentClass: editClass.trim(),
        studentCode: editCode.trim(),
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      setCurrentPassword('');
      setNewPassword('');
      setNotice('Đã cập nhật thông tin tài khoản.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được thông tin.');
    } finally {
      setBusy(false);
    }
  };

  const roleLabel = user.role === 'admin' ? 'ADMIN' : 'GIÁO VIÊN';

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div>
          <h1>👩‍🏫 Không gian Giáo viên — {user.fullName}</h1>
          <p>
            Quản lý học sinh · Giao bài học &amp; đề thi · Gửi thông báo qua Email &amp; Chuông
            toan1.com · {user.email}
          </p>
        </div>
        <div className="admin-header__user">
          <span className="admin-role-pill">{roleLabel}</span>
          <a href="/admin/" className="admin-btn admin-btn-primary">
            🛠️ Admin Studio (Tạo đề &amp; Chấm thi)
          </a>
          <a href="/thi-toan/" className="admin-btn admin-btn-secondary">
            🏆 Trang Thi Toán
          </a>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onLogout}>
            <LogOut size={14} /> Đăng xuất
          </button>
        </div>
      </header>

      <nav className="admin-tabs" role="tablist" aria-label="Chức năng giáo viên">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'students'}
          className={`admin-tab ${activeTab === 'students' ? 'is-active' : ''}`}
          onClick={() => switchTab('students')}
        >
          <Users size={16} /> Học sinh &amp; Giao bài
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'exams'}
          className={`admin-tab ${activeTab === 'exams' ? 'is-active' : ''}`}
          onClick={() => switchTab('exams')}
        >
          <BookOpenCheck size={16} /> Đề thi đã tạo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          className={`admin-tab ${activeTab === 'profile' ? 'is-active' : ''}`}
          onClick={() => switchTab('profile')}
        >
          <UserCog size={16} /> Hồ sơ &amp; Mật khẩu
        </button>
      </nav>

      {activeTab === 'students' && <StudentsTab />}
      {activeTab === 'exams' && <ExamManagerTab />}

      {activeTab === 'profile' && (
        <section className="admin-card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Cập nhật hồ sơ &amp; mật khẩu</h2>
          {error && <div className="admin-alert is-error">{error}</div>}
          {notice && <div className="admin-alert is-success">{notice}</div>}
          <form
            onSubmit={(e) => void handleUpdateProfile(e)}
            style={{ display: 'grid', gap: '0.9rem' }}
          >
            <div className="admin-form-grid">
              <label className="admin-field">
                Họ và tên
                <input
                  required
                  autoComplete="name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </label>
              <label className="admin-field">
                Lớp phụ trách (tuỳ chọn)
                <input
                  autoComplete="off"
                  name="teacher-class"
                  value={editClass}
                  onChange={(e) => setEditClass(e.target.value)}
                  placeholder="Ví dụ: Tổ Toán"
                />
              </label>
              <label className="admin-field">
                Mã / Ký hiệu (tuỳ chọn)
                <input
                  autoComplete="off"
                  name="teacher-code"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  maxLength={40}
                />
              </label>
              <label className="admin-field">
                Mật khẩu hiện tại (chỉ nhập nếu đổi mật khẩu)
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </label>
              <label className="admin-field">
                Mật khẩu mới (&ge; 6 ký tự)
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </label>
            </div>
            <div>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
                <Save size={15} /> {busy ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
