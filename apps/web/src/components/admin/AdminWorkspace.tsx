import { useEffect, useState } from 'react';
import type { ExamQuestion } from '@toan1/shared';
import {
  BarChart3,
  BookOpenCheck,
  Database,
  FilePlus2,
  Film,
  LayoutDashboard,
  LogOut,
  Users,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { AdminLoginModal } from './AdminLoginModal';
import { AdminOverviewTab } from './AdminOverviewTab';
import { DiscoveryMediaTab } from './DiscoveryMediaTab';
import { StudentPortal } from './StudentPortal';
import { StudentsTab } from './StudentsTab';
import { ExamCreatorStudio } from './ExamCreatorStudio';
import { ExamManagerTab } from './ExamManagerTab';
import { TeacherResultsTab } from './TeacherResultsTab';
import { UserManagerTab } from './UserManagerTab';
import { QuizBankTab } from './quizbank/QuizBankTab';
import './admin.css';

type AdminTab =
  | 'overview'
  | 'bank'
  | 'create'
  | 'exams'
  | 'results'
  | 'students'
  | 'discovery'
  | 'users';
type CreatorSourceId = 'bank' | 'json' | 'latex' | 'word' | 'pdf' | 'ai';

interface PendingBankImport {
  questions: ExamQuestion[];
  titleHint: string;
  gradeHint: string;
  nonce: number;
}

function readInitialTab(): AdminTab {
  if (typeof window === 'undefined') return 'overview';
  const param = new URLSearchParams(window.location.search).get('tab');
  if (
    param === 'bank' ||
    param === 'create' ||
    param === 'exams' ||
    param === 'results' ||
    param === 'students' ||
    param === 'discovery' ||
    param === 'users'
  ) {
    return param;
  }
  return 'overview';
}

export function AdminWorkspace() {
  const { user, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>(readInitialTab);
  const [creatorSource, setCreatorSource] = useState<CreatorSourceId>('bank');
  const [pendingBankImport, setPendingBankImport] = useState<PendingBankImport | null>(null);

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
        <div className="admin-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          Vui lòng đăng nhập để tiếp tục.
        </div>
        <AdminLoginModal />
      </div>
    );
  }

  if (user.role !== 'teacher' && user.role !== 'admin') {
    return <StudentPortal user={user} onLogout={() => void logout()} />;
  }

  const isAdmin = user.role === 'admin';

  return (
    <div className={`admin-shell ${activeTab === 'bank' ? 'admin-shell--wide' : ''}`}>
      <header className="admin-header">
        <div>
          <h1>🛠️ Admin Studio — Tạo Đề, Chấm Thi &amp; Quản Lý D1</h1>
          <p>
            Cổng quản trị hợp nhất: Ngân hàng D1 · JSON · LaTeX · Word · PDF · AI ·
            Teacher Results
          </p>
        </div>
        <div className="admin-header__user">
          <span className="admin-role-pill">
            {isAdmin ? 'ADMIN' : 'GIÁO VIÊN'} · {user.fullName}
          </span>
          <a href="/thi-toan/" className="admin-btn admin-btn-secondary">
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
          aria-selected={activeTab === 'bank'}
          className={`admin-tab ${activeTab === 'bank' ? 'is-active' : ''}`}
          onClick={() => switchTab('bank')}
        >
          <Database size={16} /> Ngân hàng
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
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'students'}
          className={`admin-tab ${activeTab === 'students' ? 'is-active' : ''}`}
          onClick={() => switchTab('students')}
        >
          <Users size={16} /> Học sinh
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'discovery'}
          className={`admin-tab ${activeTab === 'discovery' ? 'is-active' : ''}`}
          onClick={() => switchTab('discovery')}
        >
          <Film size={16} /> Media Khám phá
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

      {activeTab === 'bank' && (
        <QuizBankTab
          isAdmin={isAdmin}
          currentUserName={user.fullName}
          onSendToExamCreator={(questions, titleHint, gradeHint) => {
            setPendingBankImport({
              questions,
              titleHint,
              gradeHint,
              nonce: Date.now(),
            });
            setCreatorSource('bank');
            switchTab('create');
          }}
        />
      )}

      {activeTab === 'create' && (
        <ExamCreatorStudio
          isAdmin={isAdmin}
          currentUserName={user.fullName}
          initialSource={creatorSource}
          incomingBankImport={pendingBankImport}
          onOpenFullBank={() => switchTab('bank')}
          onExamSaved={() => {
            /* keep user on studio so they can copy link or continue editing */
          }}
        />
      )}

      {activeTab === 'exams' && <ExamManagerTab />}
      {activeTab === 'results' && <TeacherResultsTab />}
      {activeTab === 'students' && <StudentsTab />}
      {activeTab === 'discovery' && <DiscoveryMediaTab />}
      {activeTab === 'users' && isAdmin && <UserManagerTab currentUserId={user.id} />}
    </div>
  );
}
