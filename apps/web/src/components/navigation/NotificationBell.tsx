import { useCallback, useEffect, useRef, useState } from 'react';
import type { UserNotification } from '@toan1/shared';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest, getStoredAuthToken } from '../../lib/api-client';
import { AUTH_UPDATED_EVENT, getStoredUser } from '../../lib/auth';
import { formatVietnamDateTime } from '../../lib/exam/formatters';
import './notification-bell.css';

export const NOTIFICATIONS_UPDATED_EVENT = 'toan1:notifications-updated';

function isActiveExamPage(): boolean {
  return (
    typeof window !== 'undefined' && window.location.pathname.startsWith('/thi-toan/lam-bai')
  );
}

export function NotificationBell() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    const token = getStoredAuthToken();
    const user = getStoredUser();
    if (!token || !user) {
      setLoggedIn(false);
      setItems([]);
      setUnreadCount(0);
      return;
    }
    setLoggedIn(true);
    setLoading(true);
    try {
      const res = await apiRequest<{ items: UserNotification[]; unreadCount: number }>(
        '/api/v1/auth/notifications?limit=15',
      );
      setItems(res.items ?? []);
      setUnreadCount(res.unreadCount ?? 0);
    } catch {
      /* ignore transient background polling errors */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isActiveExamPage()) {
      setLoggedIn(false);
      return;
    }

    void loadNotifications();

    const onSync = () => {
      void loadNotifications();
    };
    const onFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void loadNotifications();
      }
    };

    window.addEventListener(AUTH_UPDATED_EVENT, onSync);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, onSync);
    window.addEventListener('storage', onSync);
    window.addEventListener('focus', onFocus);

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void loadNotifications();
      }
    }, 60_000);

    return () => {
      window.removeEventListener(AUTH_UPDATED_EVENT, onSync);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, onSync);
      window.removeEventListener('storage', onSync);
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!loggedIn) return null;

  const handleItemClick = async (item: UserNotification) => {
    if (!item.isRead) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await apiRequest(`/api/v1/auth/notifications/${item.id}/read`, { method: 'POST' });
        window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
      } catch {
        /* ignore */
      }
    }
    setOpen(false);
    const targetUrl = item.linkUrl || '/tai-khoan/?tab=notifications';
    if (typeof window !== 'undefined') {
      window.location.href = targetUrl;
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/v1/auth/notifications/read-all', { method: 'POST' });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="notif-bell-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`notif-bell-btn ${unreadCount > 0 ? 'has-unread' : ''}`}
        aria-label={unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : 'Thông báo'}
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="notif-bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-popover" role="dialog" aria-label="Thông báo học tập">
          <div className="notif-popover__head">
            <strong>🔔 Thông báo ({unreadCount} mới)</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-readall-btn"
                onClick={() => void handleMarkAllRead()}
              >
                <CheckCheck size={13} style={{ verticalAlign: 'text-bottom' }} /> Đã đọc tất cả
              </button>
            )}
          </div>

          <div className="notif-popover__list">
            {loading && items.length === 0 && (
              <div className="notif-empty">Đang tải thông báo...</div>
            )}
            {!loading && items.length === 0 && (
              <div className="notif-empty">Bạn chưa có thông báo mới nào.</div>
            )}
            {items.map((item) => {
              const icon = item.type === 'exam' ? '📝' : item.type === 'assignment' ? '📚' : '📢';
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`notif-item ${item.isRead ? '' : 'is-unread'}`}
                  onClick={() => void handleItemClick(item)}
                >
                  <span className={`notif-item__dot ${item.isRead ? 'is-read' : ''}`} />
                  <div className="notif-item__body">
                    <div className="notif-item__title">
                      {icon} {item.title}
                    </div>
                    {item.message && <div className="notif-item__msg">{item.message}</div>}
                    <div className="notif-item__meta">
                      {item.senderName ? `${item.senderName} · ` : ''}
                      {formatVietnamDateTime(item.createdAt)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="notif-popover__foot">
            <a href="/tai-khoan/?tab=notifications" onClick={() => setOpen(false)}>
              Xem tất cả thông báo &amp; bài giao →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
