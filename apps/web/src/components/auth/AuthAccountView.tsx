import { useEffect, useState, type SyntheticEvent } from 'react';
import { LogIn, LogOut, Save, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import {
  loginWithPassword,
  logoutAccount,
  registerAccount,
  updateMyProfile,
  useAuth,
} from '../../lib/auth';

function readSafeNextUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const next = new URLSearchParams(window.location.search).get('next');
  if (!next || !next.startsWith('/') || next.startsWith('//')) return null;
  return next;
}

export function AuthAccountView() {
  const { user, loading, refresh } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Profile edit state
  const [editName, setEditName] = useState('');
  const [editClass, setEditClass] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const m = new URLSearchParams(window.location.search).get('mode');
      if (m === 'register') setMode('register');
    }
  }, []);

  useEffect(() => {
    if (user) {
      setEditName(user.fullName);
      setEditClass(user.studentClass ?? '');
    }
  }, [user]);

  const handleLogin = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await loginWithPassword(email.trim(), password);
      const nextUrl = readSafeNextUrl();
      if (nextUrl) {
        window.location.href = nextUrl;
        return;
      }
      setNotice(`Chào mừng ${res.user.fullName} quay lại!`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await registerAccount({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        studentClass: studentClass.trim(),
        role,
      });
      const nextUrl = readSafeNextUrl();
      if (nextUrl) {
        window.location.href = nextUrl;
        return;
      }
      setNotice(`Đăng ký thành công! Tài khoản ${res.user.email} đã được lưu trên D1.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setBusy(false);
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

  if (loading) {
    return (
      <div className="auth-shell">
        <div className="auth-card">Đang kiểm tra trạng thái đăng nhập...</div>
      </div>
    );
  }

  if (user) {
    const canAdmin = user.role === 'teacher' || user.role === 'admin';
    const roleLabel =
      user.role === 'admin'
        ? 'Quản trị viên (Admin)'
        : user.role === 'teacher'
          ? 'Giáo viên'
          : 'Học sinh';

    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div className="auth-head">
            <div>
              <span className="auth-badge">
                <UserCheck size={14} /> ĐÃ ĐĂNG NHẬP D1
              </span>
              <h1>{user.fullName}</h1>
              <p>
                {user.email} · <strong>{roleLabel}</strong>
              </p>
            </div>
            <button
              type="button"
              className="auth-btn-secondary"
              onClick={() => void logoutAccount()}
            >
              <LogOut size={15} /> Đăng xuất
            </button>
          </div>

          <div className="auth-quick-links">
            <a href="/thi-toan/?tab=de-thi" className="auth-btn-primary">
              🏆 Vào Thi Toán
            </a>
            {canAdmin && (
              <a href="/admin/" className="auth-btn-primary">
                🛠️ Mở trang /admin (Tạo đề &amp; Chấm thi)
              </a>
            )}
          </div>

          {error && <div className="auth-alert is-error">{error}</div>}
          {notice && <div className="auth-alert is-success">{notice}</div>}

          <form className="auth-form" onSubmit={(e) => void handleUpdateProfile(e)}>
            <h2>Cập nhật hồ sơ &amp; mật khẩu</h2>
            <div className="auth-grid">
              <label>
                Họ và tên
                <input required value={editName} onChange={(e) => setEditName(e.target.value)} />
              </label>
              <label>
                Lớp (học sinh)
                <input
                  value={editClass}
                  onChange={(e) => setEditClass(e.target.value)}
                  placeholder="Ví dụ: 12A1"
                />
              </label>
              <label>
                Mật khẩu hiện tại (chỉ nhập nếu đổi mật khẩu)
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </label>
              <label>
                Mật khẩu mới (&ge; 6 ký tự)
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </label>
            </div>
            <button type="submit" className="auth-btn-primary" disabled={busy}>
              <Save size={15} /> {busy ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-intro">
          <span className="auth-badge">
            <ShieldCheck size={14} /> CLOUDFLARE D1 AUTHENTICATION
          </span>
          <h1>Tài khoản TOAN1.COM</h1>
          <p>
            Đăng nhập hoặc đăng ký tài khoản để thi trực tuyến, lưu lịch sử làm bài và quản lý đề
            thi.
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'is-active' : ''}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            <LogIn size={15} /> Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'is-active' : ''}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            <UserPlus size={15} /> Đăng ký mới
          </button>
        </div>

        {error && <div className="auth-alert is-error">{error}</div>}
        {notice && <div className="auth-alert is-success">{notice}</div>}

        {mode === 'login' ? (
          <form className="auth-form" onSubmit={(e) => void handleLogin(e)}>
            <label>
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tenban@example.com"
              />
            </label>
            <label>
              Mật khẩu
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
              />
            </label>
            <button type="submit" className="auth-btn-primary" disabled={busy}>
              <LogIn size={16} /> {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={(e) => void handleRegister(e)}>
            <label>
              Họ và tên *
              <input
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
              />
            </label>
            <label>
              Email *
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tenban@example.com"
              />
            </label>
            <div className="auth-grid">
              <label>
                Vai trò *
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'student' | 'teacher')}
                >
                  <option value="student">Học sinh</option>
                  <option value="teacher">Giáo viên (tạo đề ở /admin)</option>
                </select>
              </label>
              <label>
                Lớp (nếu là học sinh)
                <input
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                  placeholder="Ví dụ: 12A1"
                />
              </label>
            </div>
            <label>
              Mật khẩu * (tối thiểu 6 ký tự)
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tạo mật khẩu"
              />
            </label>
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#5c756a' }}>
              Lưu ý: Tài khoản đầu tiên đăng ký trên D1 (hoặc email quản trị cấu hình trong Worker)
              sẽ tự động có quyền <strong>Admin</strong>.
            </p>
            <button type="submit" className="auth-btn-primary" disabled={busy}>
              <UserPlus size={16} /> {busy ? 'Đang đăng ký...' : 'Tạo tài khoản D1'}
            </button>
          </form>
        )}
      </div>

      <style>{`
        .auth-shell {
          max-width: 580px;
          margin: 1.5rem auto 3rem;
          padding: 0 1rem;
        }
        .auth-card {
          background: #ffffff;
          border: 2px solid var(--rbx-border, #c4dfcf);
          border-radius: 1.25rem;
          padding: 1.5rem;
          box-shadow: 0 5px 0 var(--rbx-border, #c4dfcf);
        }
        .auth-intro h1, .auth-head h1 {
          margin: 0.45rem 0 0.25rem;
          font-size: 1.55rem;
          color: var(--rbx-ink, #12201a);
        }
        .auth-intro p, .auth-head p {
          margin: 0;
          color: #4f685d;
          font-size: 0.9rem;
        }
        .auth-head {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: flex-start;
          gap: 1rem;
          margin-bottom: 1rem;
        }
        .auth-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.25rem 0.65rem;
          border-radius: 999px;
          background: #dcfce7;
          color: #166534;
          font-size: 0.74rem;
          font-weight: 800;
        }
        .auth-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.5rem;
          margin: 1.1rem 0;
        }
        .auth-tabs button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.65rem;
          border-radius: 0.8rem;
          border: 2px solid #c4dfcf;
          background: #f6fbf8;
          font-weight: 700;
          cursor: pointer;
        }
        .auth-tabs button.is-active {
          background: #13261f;
          color: #ffffff;
          border-color: #00b06f;
        }
        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
        }
        .auth-form h2 {
          margin: 0.5rem 0 0;
          font-size: 1.05rem;
        }
        .auth-form label {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
          font-size: 0.85rem;
          font-weight: 600;
        }
        .auth-form input, .auth-form select {
          padding: 0.6rem 0.8rem;
          border-radius: 0.7rem;
          border: 1.5px solid #c4dfcf;
          font: inherit;
          font-weight: 400;
        }
        .auth-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.75rem;
        }
        @media (max-width: 540px) {
          .auth-grid { grid-template-columns: 1fr; }
        }
        .auth-quick-links {
          display: flex;
          flex-wrap: wrap;
          gap: 0.55rem;
          margin-bottom: 1rem;
        }
        .auth-btn-primary, .auth-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.65rem 1rem;
          border-radius: 0.8rem;
          font-weight: 700;
          font-size: 0.9rem;
          text-decoration: none;
          cursor: pointer;
        }
        .auth-btn-primary {
          background: #00b06f;
          color: #ffffff;
          border: 0;
          box-shadow: 0 3px 0 #007a4b;
        }
        .auth-btn-secondary {
          background: #f3f9f5;
          color: #13261f;
          border: 1.5px solid #c4dfcf;
        }
        .auth-alert {
          padding: 0.7rem 0.9rem;
          border-radius: 0.75rem;
          font-size: 0.86rem;
          font-weight: 600;
          margin-bottom: 0.85rem;
        }
        .auth-alert.is-error {
          background: #fef2f2;
          border: 1.5px solid #fca5a5;
          color: #991b1b;
        }
        .auth-alert.is-success {
          background: #ecfdf5;
          border: 1.5px solid #6ee7b7;
          color: #065f46;
        }
      `}</style>
    </div>
  );
}
