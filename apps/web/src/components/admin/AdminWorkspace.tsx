import { useEffect, useState } from 'react';
import { BarChart3, BookOpenCheck, FilePlus2, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { AdminOverviewTab } from './AdminOverviewTab';
import { ExamCreatorStudio } from './ExamCreatorStudio';
import { ExamManagerTab } from './ExamManagerTab';
import { TeacherResultsTab } from './TeacherResultsTab';
import { UserManagerTab } from './UserManagerTab';
import './admin.css';

type AdminTab = 'overview' | 'create' | 'exams' | 'results' | 'users';
type CreatorSourceId = 'bank' | 'json' | 'latex' | 'word' | 'pdf' | 'ai';

function readInitialTab(): AdminTab {
  if (typeof window === 'undefined') return 'overview';
  const param = new URLSearchParams(window.location.search).get('tab');
  if (param === 'create' || param === 'exams' || param === 'results' || param === 'users') {
    return param;
  }
  return 'overview';
}

export function AdminWorkspace() {
  const { user, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>(readInitialTab);
  const [creatorSource, setCreatorSource] = useState<CreatorSourceId>('bank');

  useEffect(() => {
    setActiveTab(readInitialTab());
  }, []);

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  if (loading) {
    return (
      <div className="admin-shell">
        <div className="admin-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          Đang kiểm tra phiên đăng nhập...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-shell">
        <div
          className="admin-card"
          style={{ maxWidth: 560, margin: '2rem auto', textAlign: 'center' }}
        >
          <h1 style={{ marginTop: 0 }}>🔐 Khu vực Quản trị &amp; Tạo Đề thi</h1>
          <p style={{ color: '#4f685d', marginBottom: '1.15rem' }}>
            Vui lòng đăng nhập tài khoản <strong>Giáo viên</strong> hoặc <strong>Admin</strong> để
            tạo đề thi từ Ngân hàng, JSON, LaTeX, Word, PDF, AI và xem kết quả học sinh.
          </p>
          <a href="/tai-khoan/?next=/admin/" className="admin-btn admin-btn-primary">
            Đăng nhập / Đăng ký tài khoản
          </a>
        </div>
      </div>
    );
  }

  if (user.role !== 'teacher' && user.role !== 'admin') {
    return (
      <div className="admin-shell">
        <div
          className="admin-card"
          style={{ maxWidth: 580, margin: '2rem auto', textAlign: 'center' }}
        >
          <h1 style={{ marginTop: 0 }}>⛔ Không đủ quyền truy cập</h1>
          <p style={{ color: '#4f685d', marginBottom: '1.15rem' }}>
            Tài khoản <strong>{user.email}</strong> đang có vai trò <strong>Học sinh</strong>. Chỉ
            tài khoản Giáo viên hoặc Admin mới truy cập được <code>/admin/</code>.
          </p>
          <div
            style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', flexWrap: 'wrap' }}
          >
            <a href="/thi-toan/?tab=de-thi" className="admin-btn admin-btn-primary">
              Vào trang Thi Toán
            </a>
            <a href="/tai-khoan/" className="admin-btn admin-btn-secondary">
              Quản lý tài khoản
            </a>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = user.role === 'admin';

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div>
          <h1>🛠️ Admin Studio — Tạo Đề, Chấm Thi &amp; Quản Lý D1</h1>
          <p>
            Cổng quản trị hợp nhất: Ngân hàng · JSON · LaTeX · Word · PDF · AI · Teacher Results
          </p>
        </div>
        <div className="admin-header__user">
          <span className="admin-role-pill">
            {isAdmin ? 'ADMIN' : 'GIÁO VIÊN'} · {user.fullName}
          </span>
          <a href="/thi-toan/?tab=de-thi" className="admin-btn admin-btn-secondary">
            Xem trang /thi-toan/
          </a>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => void logout()}
          >
            <LogOut size={14} /> Đăng xuất
          </button>
        </div>
      </header>

      <nav className="admin-tabs" role="tablist" aria-label="Chức năng quản trị">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          className={`admin-tab ${activeTab === 'overview' ? 'is-active' : ''}`}
          onClick={() => switchTab('overview')}
        >
          <LayoutDashboard size={16} /> Tổng quan
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'create'}
          className={`admin-tab ${activeTab === 'create' ? 'is-active' : ''}`}
          onClick={() => switchTab('create')}
        >
          <FilePlus2 size={16} /> Tạo đề (6 nguồn)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'exams'}
          className={`admin-tab ${activeTab === 'exams' ? 'is-active' : ''}`}
          onClick={() => switchTab('exams')}
        >
          <BookOpenCheck size={16} /> Quản lý đề thi
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'results'}
          className={`admin-tab ${activeTab === 'results' ? 'is-active' : ''}`}
          onClick={() => switchTab('results')}
        >
          <BarChart3 size={16} /> Kết quả &amp; Chấm thi
        </button>
        {isAdmin && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'users'}
            className={`admin-tab ${activeTab === 'users' ? 'is-active' : ''}`}
            onClick={() => switchTab('users')}
          >
            <Users size={16} /> Người dùng (D1)
          </button>
        )}
      </nav>

      {activeTab === 'overview' && (
        <AdminOverviewTab
          isAdmin={isAdmin}
          onOpenCreate={(src) => {
            setCreatorSource(src);
            switchTab('create');
          }}
          onOpenTab={(tab) => switchTab(tab)}
        />
      )}

      {activeTab === 'create' && (
        <ExamCreatorStudio
          key={creatorSource}
          initialSource={creatorSource}
          onExamSaved={() => {
            /* keep user on studio so they can copy link or continue editing */
          }}
        />
      )}

      {activeTab === 'exams' && <ExamManagerTab />}
      {activeTab === 'results' && <TeacherResultsTab />}
      {activeTab === 'users' && isAdmin && <UserManagerTab currentUserId={user.id} />}
    </div>
  );
}
