import { useEffect, useMemo, useState } from 'react';
import type { PublicUser, UserRole } from '@toan1/shared';
import { KeyRound, RefreshCw, Trash2, UserPlus } from 'lucide-react';
import { apiRequest } from '../../lib/api-client';

interface UserManagerTabProps {
  currentUserId: string;
}

export function UserManagerTab({ currentUserId }: UserManagerTabProps) {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('teacher');
  const [newClass, setNewClass] = useState('');
  const [newCode, setNewCode] = useState('');
  const [busy, setBusy] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ items: PublicUser[] }>('/api/v1/admin/users');
      setUsers(res.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách tài khoản.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        (u.studentClass ?? '').toLowerCase().includes(q) ||
        (u.studentCode ?? '').toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [users, search]);

  const handleCreateUser = async () => {
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/v1/admin/users', {
        method: 'POST',
        body: {
          email: newEmail.trim(),
          fullName: newName.trim(),
          password: newPass,
          role: newRole,
          studentClass: newClass.trim(),
          studentCode: newCode.trim(),
        },
      });
      setUsers((prev) => [res.user, ...prev]);
      setNewEmail('');
      setNewName('');
      setNewPass('');
      setNewClass('');
      setNewCode('');
      setShowCreate(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tạo được tài khoản.');
    } finally {
      setBusy(false);
    }
  };

  const handlePatchUser = async (
    id: string,
    patch: { role?: UserRole; isActive?: boolean; emailVerified?: boolean; password?: string },
  ) => {
    setError('');
    try {
      const res = await apiRequest<{ user: PublicUser }>(`/api/v1/admin/users/${id}`, {
        method: 'PATCH',
        body: patch,
      });
      setUsers((prev) => prev.map((u) => (u.id === id ? res.user : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được tài khoản.');
    }
  };

  const handleResetUserPassword = async (u: PublicUser) => {
    const nextPassword = window.prompt(
      `Nhập mật khẩu mới cho ${u.fullName} (${u.email}) — tối thiểu 6 ký tự:`,
    );
    if (!nextPassword) return;
    if (nextPassword.length < 6) {
      setError('Mật khẩu mới phải từ 6 ký tự trở lên.');
      return;
    }
    await handlePatchUser(u.id, { password: nextPassword });
  };

  const handleDeleteUser = async (u: PublicUser) => {
    if (!window.confirm(`Xóa tài khoản ${u.email}?`)) return;
    setError('');
    try {
      await apiRequest(`/api/v1/admin/users/${u.id}`, { method: 'DELETE' });
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xóa được tài khoản.');
    }
  };

  return (
    <div className="admin-card">
      <div className="admin-q-head" style={{ marginBottom: '0.85rem' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            👥 Quản lý Người dùng D1 ({users.length})
          </h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
            Phân quyền Học sinh / Giáo viên / Admin, khóa hoặc kích hoạt tài khoản trên Cloudflare
            D1.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => void loadUsers()}
          >
            <RefreshCw size={14} /> Làm mới
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => setShowCreate((v) => !v)}
          >
            <UserPlus size={14} /> Tạo tài khoản
          </button>
        </div>
      </div>

      {error && <div className="admin-alert is-error">{error}</div>}

      {showCreate && (
        <div
          style={{
            padding: '0.9rem',
            borderRadius: '0.85rem',
            background: '#f4faf6',
            border: '1.5px solid #9cccb2',
            marginBottom: '0.9rem',
          }}
        >
          <div className="admin-form-grid" style={{ marginBottom: '0.7rem' }}>
            <label className="admin-field">
              Email *
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="giaovien@toan1.com"
              />
            </label>
            <label className="admin-field">
              Họ và tên *
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nguyễn Văn B"
              />
            </label>
            <label className="admin-field">
              Mật khẩu * (&ge; 6 ký tự)
              <input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
            </label>
            <label className="admin-field">
              Vai trò
              <select value={newRole} onChange={(e) => setNewRole(e.target.value as UserRole)}>
                <option value="student">Học sinh (student)</option>
                <option value="teacher">Giáo viên (teacher)</option>
                <option value="admin">Quản trị viên (admin)</option>
              </select>
            </label>
            <label className="admin-field">
              Lớp (nếu là học sinh)
              <input
                value={newClass}
                onChange={(e) => setNewClass(e.target.value)}
                placeholder="12A1"
              />
            </label>
            <label className="admin-field">
              Số báo danh (STT)
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="015"
                maxLength={40}
              />
            </label>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={busy}
            onClick={() => void handleCreateUser()}
          >
            {busy ? 'Đang tạo...' : 'Xác nhận tạo tài khoản'}
          </button>
        </div>
      )}

      <label className="admin-field" style={{ maxWidth: 380, marginBottom: '0.85rem' }}>
        Tìm tài khoản
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Email, họ tên, lớp, vai trò..."
        />
      </label>

      {loading ? (
        <p style={{ textAlign: 'center', padding: '1.5rem' }}>Đang tải danh sách người dùng...</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Số báo danh (STT)</th>
                <th>Họ tên &amp; Email</th>
                <th>Lớp</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const isSelf = u.id === currentUserId;
                return (
                  <tr key={u.id}>
                    <td>{u.studentCode || '—'}</td>
                    <td>
                      <strong>{u.fullName}</strong>{' '}
                      {isSelf && <span className="admin-badge">Bạn</span>}
                      <div style={{ fontSize: '0.78rem', color: '#5c756a' }}>{u.email}</div>
                    </td>
                    <td>{u.studentClass || '—'}</td>
                    <td>
                      <select
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) =>
                          void handlePatchUser(u.id, { role: e.target.value as UserRole })
                        }
                        style={{
                          padding: '0.3rem 0.5rem',
                          borderRadius: 7,
                          border: '1px solid #c4dfcf',
                        }}
                      >
                        <option value="student">Học sinh</option>
                        <option value="teacher">Giáo viên</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        disabled={isSelf}
                        className={`admin-badge ${u.isActive ? '' : 'is-err'}`}
                        style={{ border: 0, cursor: isSelf ? 'default' : 'pointer' }}
                        onClick={() => void handlePatchUser(u.id, { isActive: !u.isActive })}
                      >
                        {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </button>{' '}
                      {u.emailVerified === false && (
                        <button
                          type="button"
                          className="admin-badge is-warn"
                          style={{ border: 0, cursor: 'pointer' }}
                          title="Bấm để kích hoạt email thủ công"
                          onClick={() => void handlePatchUser(u.id, { emailVerified: true })}
                        >
                          Chờ xác thực mail
                        </button>
                      )}
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString('vi-VN')}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          title="Đặt lại mật khẩu"
                          onClick={() => void handleResetUserPassword(u)}
                        >
                          <KeyRound size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          className="admin-btn admin-btn-danger"
                          onClick={() => void handleDeleteUser(u)}
                          title={isSelf ? 'Không thể tự xóa' : 'Xóa người dùng'}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
