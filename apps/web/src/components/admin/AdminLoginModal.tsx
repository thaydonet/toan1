import { useState, type FormEvent } from 'react';
import { LogIn } from 'lucide-react';
import { loginWithPassword } from '../../lib/auth';

/** Popup đăng nhập hiển thị trên /admin khi chưa có phiên. */
export function AdminLoginModal() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      // useAuth lắng nghe AUTH_UPDATED_EVENT nên giao diện tự cập nhật theo vai trò.
      await loginWithPassword(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
    >
      <form className="admin-modal" style={{ maxWidth: 420 }} onSubmit={submit}>
        <div className="admin-modal__head">
          <h2 id="admin-login-title" style={{ margin: 0, fontSize: '1.2rem' }}>
            🔐 Đăng nhập hệ thống
          </h2>
        </div>
        <p style={{ marginTop: 0, color: '#4f685d', fontSize: '0.88rem' }}>
          Admin quản lý chung · Giáo viên quản lý đề thi &amp; học sinh · Học sinh xem điểm và tiến
          độ.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontWeight: 600 }}>
            Email
            <input
              type="email"
              required
              autoFocus
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ padding: '0.6rem 0.8rem', borderRadius: 10, border: '1.5px solid #c4dfcf' }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontWeight: 600 }}>
            Mật khẩu
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ padding: '0.6rem 0.8rem', borderRadius: 10, border: '1.5px solid #c4dfcf' }}
            />
          </label>
          {error && (
            <div
              role="alert"
              style={{
                color: '#991b1b',
                background: '#fef2f2',
                padding: '0.5rem 0.7rem',
                borderRadius: 8,
              }}
            >
              {error}
            </div>
          )}
          <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
            <LogIn size={14} /> {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
          <a href="/tai-khoan/?next=/admin/" style={{ textAlign: 'center', fontSize: '0.85rem' }}>
            Chưa có tài khoản? Đăng ký
          </a>
        </div>
      </form>
    </div>
  );
}
