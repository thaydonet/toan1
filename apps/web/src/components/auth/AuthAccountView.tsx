import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import type { PublicUser } from '@toan1/shared';
import { KeyRound, LogIn, MailCheck, Save, ShieldCheck, UserPlus } from 'lucide-react';
import { ApiError } from '../../lib/api-client';
import {
  confirmPasswordReset,
  loginWithPassword,
  logoutAccount,
  registerAccount,
  requestPasswordReset,
  resendVerificationEmail,
  useAuth,
  verifyEmailToken,
} from '../../lib/auth';
import { StudentPortal } from '../admin/StudentPortal';
import { TeacherAccountPortal } from './TeacherAccountPortal';
import './auth.css';

function readSafeNextUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const next = new URLSearchParams(window.location.search).get('next');
  if (!next || !next.startsWith('/') || next.startsWith('//')) return null;
  if (next.startsWith('/tai-khoan')) return null;
  return next;
}

function resolvePostLoginRedirect(user: PublicUser): string {
  const nextUrl = readSafeNextUrl();
  if (nextUrl) return nextUrl;

  if (typeof window !== 'undefined' && document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      if (
        refUrl.origin === window.location.origin &&
        refUrl.pathname !== '/' &&
        !refUrl.pathname.startsWith('/tai-khoan')
      ) {
        return `${refUrl.pathname}${refUrl.search}`;
      }
    } catch {
      /* ignore invalid referrer */
    }
  }

  if (user.role === 'admin' || user.role === 'teacher') {
    return '/admin/';
  }
  return '/';
}

export function AuthAccountView() {
  const { user, loading, refresh } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset' | 'verify'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState('');
  const [needVerifyHint, setNeedVerifyHint] = useState(false);

  // Reset / verify token state
  const [actionToken, setActionToken] = useState('');
  const [resetPass, setResetPass] = useState('');
  const [resetPassConfirm, setResetPassConfirm] = useState('');
  const verifiedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const m = params.get('mode');
    const tok = params.get('token') ?? '';
    if (m === 'register' || m === 'forgot' || m === 'reset' || m === 'verify') {
      setMode(m);
    }
    if (tok) {
      setActionToken(tok);
    }
    if (m === 'verify' && tok && verifiedTokenRef.current !== tok) {
      verifiedTokenRef.current = tok;
      setBusy(true);
      setError('');
      setNotice('Đang xác thực liên kết kích hoạt email...');
      void verifyEmailToken(tok)
        .then((res) => {
          setNotice(res.message || 'Kích hoạt tài khoản thành công!');
          window.location.href = resolvePostLoginRedirect(res.user);
        })
        .catch((err) => {
          setNotice('');
          setError(err instanceof Error ? err.message : 'Liên kết kích hoạt không hợp lệ.');
        })
        .finally(() => setBusy(false));
    }
  }, [refresh]);

  const handleLogin = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setNeedVerifyHint(false);
    setBusy(true);
    try {
      const res = await loginWithPassword(email.trim(), password);
      window.location.href = resolvePostLoginRedirect(res.user);
      return;
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED') {
        setNeedVerifyHint(true);
        setPendingVerifyEmail(email.trim());
      }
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
        studentCode: studentCode.trim(),
        role,
      });
      if (res.requiresVerification) {
        setPendingVerifyEmail(res.user.email);
        setNotice(
          res.message ||
            `Đã gửi email kích hoạt tới ${res.user.email}. Vui lòng mở hộp thư để xác nhận.`,
        );
        return;
      }
      window.location.href = resolvePostLoginRedirect(res.user);
      return;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async (targetEmail: string) => {
    const cleanEmail = targetEmail.trim();
    if (!cleanEmail) {
      setError('Vui lòng nhập địa chỉ email để gửi lại liên kết kích hoạt.');
      return;
    }
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await resendVerificationEmail(cleanEmail);
      setNotice(res.message);
      setNeedVerifyHint(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi lại được email kích hoạt.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await requestPasswordReset(email.trim());
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được yêu cầu đặt lại mật khẩu.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (resetPass !== resetPassConfirm) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setBusy(true);
    try {
      const res = await confirmPasswordReset(actionToken, resetPass);
      setResetPass('');
      setResetPassConfirm('');
      setMode('login');
      setNotice(res.message);
      if (typeof window !== 'undefined') {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('mode');
        cleanUrl.searchParams.delete('token');
        window.history.replaceState({}, '', cleanUrl.toString());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đặt lại được mật khẩu.');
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
    if (user.role === 'teacher' || user.role === 'admin') {
      return <TeacherAccountPortal user={user} onLogout={() => void logoutAccount()} />;
    }
    return <StudentPortal user={user} onLogout={() => void logoutAccount()} />;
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
              setNeedVerifyHint(false);
              setPendingVerifyEmail('');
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
              setNeedVerifyHint(false);
              setPendingVerifyEmail('');
            }}
          >
            <UserPlus size={15} /> Đăng ký mới
          </button>
        </div>

        {error && <div className="auth-alert is-error">{error}</div>}
        {notice && <div className="auth-alert is-success">{notice}</div>}

        {needVerifyHint && (
          <div style={{ marginBottom: '0.85rem' }}>
            <button
              type="button"
              className="auth-btn-secondary"
              disabled={busy}
              onClick={() => void handleResendVerification(pendingVerifyEmail || email)}
            >
              <MailCheck size={15} /> Gửi lại email kích hoạt qua Resend
            </button>
          </div>
        )}

        {mode === 'login' && (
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
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="auth-link-btn"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                  setNotice('');
                  setNeedVerifyHint(false);
                }}
              >
                Quên mật khẩu? Lấy lại qua email
              </button>
            </div>
            <button type="submit" className="auth-btn-primary" disabled={busy}>
              <LogIn size={16} /> {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        )}

        {mode === 'register' && pendingVerifyEmail && (
          <div className="auth-verify-box">
            <h3>
              <MailCheck size={18} /> Kiểm tra hộp thư để kích hoạt tài khoản
            </h3>
            <p>
              Chúng tôi đã gửi liên kết kích hoạt tới <strong>{pendingVerifyEmail}</strong> (qua
              Resend, hiệu lực 24 giờ). Vui lòng mở email và bấm nút kích hoạt trước khi đăng nhập.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
              <button
                type="button"
                className="auth-btn-secondary"
                disabled={busy}
                onClick={() => void handleResendVerification(pendingVerifyEmail)}
              >
                <MailCheck size={15} /> Gửi lại email kích hoạt
              </button>
              <button
                type="button"
                className="auth-btn-primary"
                onClick={() => {
                  setPendingVerifyEmail('');
                  setMode('login');
                }}
              >
                Sang màn hình Đăng nhập
              </button>
            </div>
          </div>
        )}

        {mode === 'register' && !pendingVerifyEmail && (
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
            {role === 'student' && (
              <label>
                Số báo danh (STT)
                <input
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  placeholder="Ví dụ: 015 hoặc STT 15"
                  maxLength={40}
                />
              </label>
            )}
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
              Sau khi đăng ký, hệ thống gửi email kích hoạt qua Resend tới hộp thư của bạn (trừ tài
              khoản Admin đầu tiên).
            </p>
            <button type="submit" className="auth-btn-primary" disabled={busy}>
              <UserPlus size={16} /> {busy ? 'Đang đăng ký...' : 'Tạo tài khoản D1'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form className="auth-form" onSubmit={(e) => void handleForgotPassword(e)}>
            <h2>Quên mật khẩu — Lấy lại qua email</h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#4f685d' }}>
              Nhập email đã đăng ký, hệ thống sẽ gửi liên kết đặt lại mật khẩu (hiệu lực 30 phút).
            </p>
            <label>
              Email đăng ký *
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tenban@example.com"
              />
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
              <button type="submit" className="auth-btn-primary" disabled={busy}>
                <KeyRound size={15} /> {busy ? 'Đang gửi email...' : 'Gửi liên kết đặt lại'}
              </button>
              <button
                type="button"
                className="auth-btn-secondary"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Quay lại đăng nhập
              </button>
            </div>
          </form>
        )}

        {mode === 'reset' && (
          <form className="auth-form" onSubmit={(e) => void handleResetPassword(e)}>
            <h2>Đặt lại mật khẩu mới</h2>
            {!actionToken ? (
              <p className="auth-alert is-error">
                Liên kết đặt lại mật khẩu bị thiếu mã xác thực. Vui lòng yêu cầu gửi lại email.
              </p>
            ) : (
              <>
                <label>
                  Mật khẩu mới * (tối thiểu 6 ký tự)
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={resetPass}
                    onChange={(e) => setResetPass(e.target.value)}
                    placeholder="Nhập mật khẩu mới"
                  />
                </label>
                <label>
                  Nhập lại mật khẩu mới *
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={resetPassConfirm}
                    onChange={(e) => setResetPassConfirm(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                  />
                </label>
              </>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
              {actionToken && (
                <button type="submit" className="auth-btn-primary" disabled={busy}>
                  <Save size={15} /> {busy ? 'Đang lưu...' : 'Xác nhận đổi mật khẩu'}
                </button>
              )}
              <button
                type="button"
                className="auth-btn-secondary"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Quay lại đăng nhập
              </button>
            </div>
          </form>
        )}

        {mode === 'verify' && (
          <div className="auth-verify-box">
            <h3>
              <MailCheck size={18} /> Xác thực kích hoạt tài khoản
            </h3>
            <p>
              {busy
                ? 'Đang xác thực liên kết kích hoạt...'
                : error
                  ? 'Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.'
                  : 'Tài khoản của bạn đã sẵn sàng.'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
              <button
                type="button"
                className="auth-btn-primary"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Về trang Đăng nhập
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
