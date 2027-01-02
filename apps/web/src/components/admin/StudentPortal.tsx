import { learningOwner } from '../../lib/hoc-toan/catalog-helpers';
import { useCallback, useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import type {
  AdminSubmissionSummary,
  AssignmentStatus,
  PublicUser,
  StudentAssignmentItem,
  StudentSubmissionReviewResponse,
  UserNotification,
} from '@toan1/shared';
import {
  Bell,
  BookOpen,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileCheck2,
  LogOut,
  Save,
  UserCog,
} from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { updateMyProfile } from '../../lib/auth';
import { formatDurationMinSec, formatVietnamDateTime } from '../../lib/exam/formatters';
import {
  GAME_BADGES,
  getNextRank,
  getRankForPoints,
  readGamesRewards,
} from '../../lib/games/rewards';
import {
  DISCOVERY_PROGRESS_EVENT,
  readDiscoveryProgress,
  type DiscoveryProgress,
} from '../../lib/kham-pha/passport';
import { useDiscoveryCloudSync } from '../../lib/kham-pha/passport-sync';
import {
  allLearningLessons,
  catalogForTarget,
  findLearningLesson,
  getLearningCatalog,
  learningTitle,
  lessonPath,
  readLearningEvents,
  summarizeLearning,
  type LearningLesson,
} from '../../lib/hoc-toan/service';
import ExamMathContent from '../exam/ExamMathContent';
import EssayAnswerView from '../exam/EssayAnswerView';
import { NOTIFICATIONS_UPDATED_EVENT } from '../navigation/NotificationBell';
import './admin.css';

interface Props {
  user: PublicUser;
  onLogout: () => void;
}

type StudentTab = 'assignments' | 'notifications' | 'exams' | 'lessons' | 'profile';

interface GradeProgress {
  grade: number;
  total: number;
  completed: number;
}

interface ActiveLessonItem {
  lesson: LearningLesson;
  grade: number;
  url: string;
  lastActivityAt: string;
  read: boolean;
  practiced: boolean;
  completed: boolean;
  needsReview: boolean;
  latest: number | null;
  best: number | null;
}

function readInitialStudentTab(): StudentTab {
  if (typeof window === 'undefined') return 'assignments';
  const tab = new URLSearchParams(window.location.search).get('tab');
  if (
    tab === 'assignments' ||
    tab === 'notifications' ||
    tab === 'exams' ||
    tab === 'lessons' ||
    tab === 'profile'
  ) {
    return tab;
  }
  return 'assignments';
}

function fmtDate(value?: string | null): string {
  return formatVietnamDateTime(value);
}

export function StudentPortal({ user, onLogout }: Props) {
  const [activeTab, setActiveTab] = useState<StudentTab>(readInitialStudentTab);

  // Remote LMS data
  const [assignments, setAssignments] = useState<StudentAssignmentItem[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [results, setResults] = useState<AdminSubmissionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Exam review modal
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewData, setReviewData] = useState<StudentSubmissionReviewResponse | null>(null);

  // Local learning progress & game rewards
  const [progress, setProgress] = useState<GradeProgress[]>([]);
  const [activeLessons, setActiveLessons] = useState<ActiveLessonItem[]>([]);
  const [rewards, setRewards] = useState(() => readGamesRewards());
  const [discovery, setDiscovery] = useState<DiscoveryProgress>(() => ({
    completed: [],
    visualHotspots: {},
    gradeFormats: {},
    badges: [],
  }));
  const { cloudSynced: discoveryCloudSynced } = useDiscoveryCloudSync();

  useEffect(() => {
    const syncDiscovery = () => setDiscovery(readDiscoveryProgress());
    syncDiscovery();
    window.addEventListener(DISCOVERY_PROGRESS_EVENT, syncDiscovery);
    return () => window.removeEventListener(DISCOVERY_PROGRESS_EVENT, syncDiscovery);
  }, []);

  // Profile form state
  const [editName, setEditName] = useState(user.fullName);
  const [editClass, setEditClass] = useState(user.studentClass ?? '');
  const [editCode, setEditCode] = useState(user.studentCode ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    setEditName(user.fullName);
    setEditClass(user.studentClass ?? '');
    setEditCode(user.studentCode ?? '');
  }, [user]);

  const switchTab = (tab: StudentTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const loadRemoteData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [assignRes, notifRes, resRes] = await Promise.all([
        apiRequest<{ items: StudentAssignmentItem[] }>('/api/v1/auth/my-assignments'),
        apiRequest<{ items: UserNotification[]; unreadCount: number }>(
          '/api/v1/auth/notifications?limit=50',
        ),
        apiRequest<{ items: AdminSubmissionSummary[] }>('/api/v1/auth/my-results'),
      ]);
      setAssignments(assignRes.items ?? []);
      setNotifications(notifRes.items ?? []);
      setUnreadCount(notifRes.unreadCount ?? 0);
      setResults(resRes.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu học tập.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRemoteData();

    const events = readLearningEvents(learningOwner(user.id));
    const rows: GradeProgress[] = [];
    for (let grade = 1; grade <= 5; grade += 1) {
      const catalog = getLearningCatalog(grade);
      if (!catalog) continue;
      const lessons = catalog.chapters.flatMap((c) => c.lessons);
      if (!lessons.length) continue;
      const completed = lessons.filter((l) => summarizeLearning(events, l.slug).completed).length;
      rows.push({ grade, total: lessons.length, completed });
    }
    setProgress(rows);

    const lastAtBySlug = new Map<string, string>();
    for (const ev of events) {
      const matched = findLearningLesson(ev.target);
      if (!matched) continue;
      const prev = lastAtBySlug.get(matched.slug);
      if (!prev || ev.createdAt > prev) {
        lastAtBySlug.set(matched.slug, ev.createdAt);
      }
    }

    const recent: ActiveLessonItem[] = [];
    for (const lesson of allLearningLessons) {
      const summary = summarizeLearning(events, lesson.slug);
      const lastActivityAt = lastAtBySlug.get(lesson.slug);
      if (!summary.read && !summary.practiced && !lastActivityAt) continue;
      const grade = catalogForTarget(lesson.slug)?.grade ?? 1;
      recent.push({
        lesson,
        grade,
        url: lessonPath(lesson.slug),
        lastActivityAt: lastActivityAt ?? '',
        ...summary,
      });
    }
    recent.sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
    setActiveLessons(recent);
    setRewards(readGamesRewards());
  }, [loadRemoteData, user.id]);

  const stats = useMemo(() => {
    const graded = results.filter((r) => r.gradingStatus === 'graded');
    const avg = graded.length
      ? Math.round(graded.reduce((s, r) => s + r.percentage, 0) / graded.length)
      : 0;
    const best = graded.reduce((m, r) => Math.max(m, r.percentage), 0);
    const pendingAssign = assignments.filter((a) => a.status !== 'completed').length;
    return {
      avg,
      best,
      total: results.length,
      pending: results.length - graded.length,
      pendingAssign,
    };
  }, [results, assignments]);

  const handleOpenReview = async (attemptId: string) => {
    setReviewLoading(true);
    setError('');
    try {
      const data = await apiRequest<StudentSubmissionReviewResponse>(
        `/api/v1/auth/my-results/${attemptId}`,
      );
      setReviewData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được chi tiết bài làm.');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleToggleAssignmentStatus = async (item: StudentAssignmentItem) => {
    const nextStatus: AssignmentStatus = item.status === 'completed' ? 'assigned' : 'completed';
    try {
      await apiRequest(`/api/v1/auth/my-assignments/${item.id}/status`, {
        method: 'POST',
        body: { status: nextStatus },
      });
      setAssignments((prev) =>
        prev.map((a) =>
          a.id === item.id
            ? {
                ...a,
                status: nextStatus,
                completedAt: nextStatus === 'completed' ? new Date().toISOString() : null,
              }
            : a,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được trạng thái bài giao.');
    }
  };

  const handleNotificationClick = async (item: UserNotification) => {
    if (!item.isRead) {
      setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await apiRequest(`/api/v1/auth/notifications/${item.id}/read`, { method: 'POST' });
        window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
      } catch {
        /* ignore */
      }
    }
    if (item.linkUrl && !item.linkUrl.startsWith('/tai-khoan/?tab=notifications')) {
      window.location.href = item.linkUrl;
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/v1/auth/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đánh dấu đã đọc được.');
    }
  };

  const handleUpdateProfile = async (e: SyntheticEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileNotice('');
    setProfileBusy(true);
    try {
      await updateMyProfile({
        fullName: editName.trim(),
        studentClass: editClass.trim(),
        studentCode: editCode.trim(),
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      setCurrentPassword('');
      setNewPassword('');
      setProfileNotice('Đã cập nhật thông tin tài khoản và đồng bộ với giáo viên.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Không cập nhật được thông tin.');
    } finally {
      setProfileBusy(false);
    }
  };

  const rank = getRankForPoints(rewards.points);
  const nextRank = getNextRank(rewards.points);
  const badges = GAME_BADGES.filter((b) => rewards.unlockedBadges.includes(b.id));

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div>
          <h1>🎓 Góc học tập của {user.fullName}</h1>
          <p>
            {user.studentClass ? `Lớp ${user.studentClass} · ` : ''}
            {user.studentCode ? `SBD: ${user.studentCode} · ` : ''}
            {user.email}
          </p>
        </div>
        <div className="admin-header__user">
          <span className="admin-role-pill">HỌC SINH</span>
          <a href="/hoc-toan/" className="admin-btn admin-btn-secondary">
            📚 Học Toán
          </a>
          <a href="/thi-toan/" className="admin-btn admin-btn-primary">
            🏆 Thi Toán
          </a>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onLogout}>
            <LogOut size={14} /> Đăng xuất
          </button>
        </div>
      </header>

      <nav className="admin-tabs" role="tablist" aria-label="Danh mục học sinh">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'assignments'}
          className={`admin-tab ${activeTab === 'assignments' ? 'is-active' : ''}`}
          onClick={() => switchTab('assignments')}
        >
          <ClipboardList size={16} /> Bài giáo viên giao ({stats.pendingAssign})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'notifications'}
          className={`admin-tab ${activeTab === 'notifications' ? 'is-active' : ''}`}
          onClick={() => switchTab('notifications')}
        >
          <Bell size={16} /> Thông báo ({unreadCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'exams'}
          className={`admin-tab ${activeTab === 'exams' ? 'is-active' : ''}`}
          onClick={() => switchTab('exams')}
        >
          <FileCheck2 size={16} /> Đề thi đã làm ({stats.total})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'lessons'}
          className={`admin-tab ${activeTab === 'lessons' ? 'is-active' : ''}`}
          onClick={() => switchTab('lessons')}
        >
          <BookOpen size={16} /> Bài học đang học ({activeLessons.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          className={`admin-tab ${activeTab === 'profile' ? 'is-active' : ''}`}
          onClick={() => switchTab('profile')}
        >
          <UserCog size={16} /> Sửa thông tin
        </button>
      </nav>

      {error && <div className="admin-alert is-error">{error}</div>}

      {activeTab === 'assignments' && (
        <section className="admin-card">
          <div className="admin-q-head" style={{ marginBottom: '0.85rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                📌 Bài học, Bài tập &amp; Đề thi giáo viên giao
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#4f685d' }}>
                Hoàn thành các bài học và đề thi giáo viên giao cho bạn đúng hạn.
              </p>
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => void loadRemoteData()}
            >
              Làm mới
            </button>
          </div>

          {loading && <p>Đang tải danh sách bài được giao...</p>}
          {!loading && assignments.length === 0 && (
            <p style={{ color: '#4f685d' }}>
              Hiện bạn chưa có bài học hay đề thi nào được giáo viên giao.
            </p>
          )}

          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {assignments.map((item) => {
              const typeLabel =
                item.assignmentType === 'exam'
                  ? '📝 Đề thi'
                  : item.assignmentType === 'lesson'
                    ? '📚 Bài học'
                    : '✏️ Bài tập';
              const isCompleted = item.status === 'completed';
              const targetHref =
                item.assignmentType === 'exam' && item.examSlug
                  ? `/thi-toan/lam-bai/?slug=${encodeURIComponent(item.examSlug)}`
                  : item.lessonUrl || '/hoc-toan/';
              const isExternal = /^https?:\/\//i.test(targetHref);

              return (
                <article
                  key={item.id}
                  style={{
                    border: `1.5px solid ${isCompleted ? '#a7f3d0' : '#c4dfcf'}`,
                    background: isCompleted ? '#f0fdf4' : '#ffffff',
                    borderRadius: '0.9rem',
                    padding: '0.95rem 1rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        gap: '0.4rem',
                        flexWrap: 'wrap',
                        marginBottom: '0.35rem',
                      }}
                    >
                      <span className="admin-badge">{typeLabel}</span>
                      <span className={`admin-badge ${isCompleted ? '' : 'is-warn'}`}>
                        {isCompleted ? '✅ Đã hoàn thành' : '⏳ Chưa hoàn thành'}
                      </span>
                      {item.dueAt && (
                        <span className="admin-badge">⏰ Hạn: {fmtDate(item.dueAt)}</span>
                      )}
                      {item.examBestPercentage !== null && (
                        <span className="admin-badge">
                          🏆 {item.examBestScore}/{item.examTotalPoints} ({item.examBestPercentage}
                          %)
                        </span>
                      )}
                    </div>
                    <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem', color: '#12201a' }}>
                      {item.title}
                    </h3>
                    {item.description && (
                      <p style={{ margin: '0 0 0.35rem', fontSize: '0.86rem', color: '#355044' }}>
                        {item.description}
                      </p>
                    )}
                    <div style={{ fontSize: '0.78rem', color: '#5c756a' }}>
                      Giáo viên: <strong>{item.teacherName || 'Giáo viên'}</strong> · Giao lúc{' '}
                      {fmtDate(item.createdAt)}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <a
                      href={targetHref}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      className="admin-btn admin-btn-primary"
                    >
                      {item.assignmentType === 'exam' ? '🚀 Vào làm đề thi' : '📖 Mở bài học'}
                    </a>

                    {item.assignmentType === 'exam' && item.examAttemptId && (
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary"
                        onClick={() => void handleOpenReview(item.examAttemptId!)}
                      >
                        <Eye size={14} /> Xem lại bài làm
                      </button>
                    )}

                    {item.assignmentType !== 'exam' && (
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary"
                        onClick={() => void handleToggleAssignmentStatus(item)}
                      >
                        <CheckCircle2 size={14} />
                        {isCompleted ? 'Đặt lại chưa xong' : 'Đánh dấu đã học xong'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'notifications' && (
        <section className="admin-card">
          <div className="admin-q-head" style={{ marginBottom: '0.85rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                🔔 Thông báo từ Giáo viên ({unreadCount} chưa đọc)
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#4f685d' }}>
                Mọi thông báo giao bài, nhắc lịch thi hoặc tin nhắn từ giáo viên sẽ hiện ở đây và
                trên chuông đầu trang.
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => void handleMarkAllRead()}
              >
                <CheckCheck size={14} /> Đọc tất cả
              </button>
            )}
          </div>

          {loading && <p>Đang tải thông báo...</p>}
          {!loading && notifications.length === 0 && (
            <p style={{ color: '#4f685d' }}>Chưa có thông báo nào gửi tới bạn.</p>
          )}

          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {notifications.map((n) => {
              const icon = n.type === 'exam' ? '📝' : n.type === 'assignment' ? '📚' : '📢';
              return (
                <div
                  key={n.id}
                  onClick={() => void handleNotificationClick(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') void handleNotificationClick(n);
                  }}
                  style={{
                    cursor: 'pointer',
                    padding: '0.85rem 1rem',
                    borderRadius: '0.85rem',
                    border: `1.5px solid ${n.isRead ? '#e2ede7' : '#00b06f'}`,
                    background: n.isRead ? '#ffffff' : '#f0fdf4',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      marginBottom: '0.25rem',
                    }}
                  >
                    <strong style={{ color: '#12201a' }}>
                      {icon} {n.title}
                    </strong>
                    {!n.isRead && <span className="admin-badge">Mới</span>}
                  </div>
                  {n.message && (
                    <p style={{ margin: '0 0 0.35rem', fontSize: '0.88rem', color: '#355044' }}>
                      {n.message}
                    </p>
                  )}
                  <div style={{ fontSize: '0.77rem', color: '#5c756a' }}>
                    {n.senderName ? `Từ ${n.senderName} · ` : ''}
                    {fmtDate(n.createdAt)}
                    {n.linkUrl ? ' · Bấm để mở →' : ''}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'exams' && (
        <section className="admin-card">
          <div className="admin-q-head" style={{ marginBottom: '0.75rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>📝 Đề thi đã làm &amp; Xem lại bài</h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#4f685d' }}>
                Số bài đã nộp: <strong>{stats.total}</strong> · Điểm TB:{' '}
                <strong>{stats.avg}%</strong> · Cao nhất: <strong>{stats.best}%</strong>
                {stats.pending > 0 && (
                  <>
                    {' '}
                    · Chờ chấm tự luận: <strong>{stats.pending}</strong>
                  </>
                )}
              </p>
            </div>
            <a href="/thi-toan/" className="admin-btn admin-btn-primary">
              + Làm đề mới
            </a>
          </div>

          {loading && <p>Đang tải...</p>}
          {!loading && results.length === 0 && <p>Bạn chưa nộp bài thi nào.</p>}
          {results.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Đề thi</th>
                    <th>Lần</th>
                    <th>Điểm</th>
                    <th>Đúng/Sai/Bỏ</th>
                    <th>Thời gian</th>
                    <th>Nộp lúc</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td>{r.examTitle}</td>
                      <td>{r.attemptNumber}</td>
                      <td>
                        {r.gradingStatus === 'pending'
                          ? 'Chờ chấm'
                          : `${r.score}/${r.totalPoints} (${r.percentage}%)`}
                      </td>
                      <td>
                        {r.correctCount}/{r.wrongCount}/{r.unansweredCount}
                      </td>
                      <td>{formatDurationMinSec(r.timeSpentSeconds)}</td>
                      <td>{fmtDate(r.submittedAt)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="admin-btn admin-btn-secondary"
                            disabled={reviewLoading}
                            onClick={() => void handleOpenReview(r.id)}
                          >
                            <Eye size={13} /> Xem lại
                          </button>
                          <a
                            href={`/thi-toan/lam-bai/?slug=${encodeURIComponent(r.examSlug)}`}
                            className="admin-btn admin-btn-secondary"
                          >
                            Mở đề
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'lessons' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <section className="admin-card">
            <div className="admin-q-head" style={{ marginBottom: '0.75rem' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                  📖 Bài học đang học &amp; Gần đây
                </h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#4f685d' }}>
                  Mở nhanh lại các bài bạn đã đọc hoặc luyện tập trên thiết bị này.
                </p>
              </div>
              <a href="/hoc-toan/" className="admin-btn admin-btn-primary">
                Khám phá bài học →
              </a>
            </div>

            {activeLessons.length === 0 ? (
              <p style={{ color: '#4f685d' }}>
                Bạn chưa mở bài học nào trên trình duyệt này. Vào mục{' '}
                <a href="/hoc-toan/">Học Toán</a> để bắt đầu!
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '0.6rem' }}>
                {activeLessons.slice(0, 20).map((item) => (
                  <div
                    key={item.lesson.slug}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.75rem 0.9rem',
                      borderRadius: '0.8rem',
                      border: '1.5px solid #d5e9de',
                      background: item.completed ? '#f0fdf4' : '#ffffff',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.2rem' }}>
                        <span className="admin-badge">Toán {item.grade}</span>
                        <span
                          className={`admin-badge ${
                            item.completed ? '' : item.needsReview ? 'is-warn' : ''
                          }`}
                        >
                          {item.completed
                            ? '✅ Đã hoàn thành'
                            : item.needsReview
                              ? '🔄 Cần ôn lại'
                              : '📖 Đang học'}
                        </span>
                        {item.best !== null && (
                          <span className="admin-badge">Cao nhất: {item.best}%</span>
                        )}
                      </div>
                      <strong style={{ color: '#12201a' }}>{learningTitle(item.lesson)}</strong>
                      {item.lastActivityAt && (
                        <div style={{ fontSize: '0.76rem', color: '#5c756a' }}>
                          Học gần nhất: {fmtDate(item.lastActivityAt)}
                        </div>
                      )}
                    </div>
                    <a href={item.url} className="admin-btn admin-btn-secondary">
                      Học tiếp →
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="admin-card">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>
              📚 Tiến độ theo lớp (Tiểu học KNTT)
            </h2>
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {progress.map((p) => {
                const pct = Math.round((p.completed / p.total) * 100);
                return (
                  <div key={p.grade}>
                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}
                    >
                      <a href={`/hoc-toan/lop-${p.grade}/`}>Toán Lớp {p.grade}</a>
                      <span>
                        {p.completed}/{p.total} bài ({pct}%)
                      </span>
                    </div>
                    <progress value={p.completed} max={p.total} style={{ width: '100%' }} />
                  </div>
                );
              })}
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-q-head" style={{ marginBottom: '0.6rem' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>🧭 Hộ chiếu Khám phá 12 lớp</h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#4f685d' }}>
                  Đã hoàn thành <strong>{discovery.completed.length}</strong> hoạt động ·{' '}
                  <strong>
                    {discovery.badges.filter((b) => b.startsWith('kham-pha-lop-')).length}/12
                  </strong>{' '}
                  huy hiệu Nhà Thám Hiểm
                  {discoveryCloudSynced ? ' · ☁️ Đã đồng bộ D1' : ''}
                </p>
              </div>
              <a href="/kham-pha/" className="admin-btn admin-btn-secondary">
                Mở /kham-pha/ →
              </a>
            </div>
            {discovery.badges.filter((b) => b.startsWith('kham-pha-lop-')).length === 0 ? (
              <p style={{ marginBottom: 0, color: '#4f685d', fontSize: '0.9rem' }}>
                Khám phá đủ 4 định dạng (Hình, Video, Lab, Game) trong một lớp để mở khóa huy hiệu
                Nhà Thám Hiểm Lớp N!
              </p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {discovery.badges
                  .filter((b) => b.startsWith('kham-pha-lop-'))
                  .map((b) => {
                    const gradeNum = b.replace('kham-pha-lop-', '');
                    return (
                      <a
                        key={b}
                        href={`/kham-pha/lop-${gradeNum}/`}
                        className="admin-role-pill"
                        style={{ textDecoration: 'none' }}
                      >
                        🏅 Nhà Thám Hiểm Lớp {gradeNum}
                      </a>
                    );
                  })}
              </div>
            )}
          </section>

          <section className="admin-card">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>🏆 Thành tích &amp; Huy hiệu</h2>
            <p>
              Hạng:{' '}
              <strong>
                {rank.icon} {rank.label}
              </strong>{' '}
              · Điểm: <strong>{rewards.points}</strong> · Sao: <strong>{rewards.stars}</strong> ·
              Xu: <strong>{rewards.coins}</strong>
              {nextRank && (
                <>
                  {' '}
                  · Hạng tiếp theo: {nextRank.label} (cần {nextRank.minPoints} điểm)
                </>
              )}
            </p>
            {badges.length === 0 ? (
              <p>Chưa mở huy hiệu nào. Chơi game và làm bài để nhận huy hiệu!</p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {badges.map((b) => (
                  <span key={b.id} className="admin-role-pill" title={b.description}>
                    {b.icon} {b.title}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'profile' && (
        <section className="admin-card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>
            ✏️ Sửa thông tin học sinh &amp; Đổi mật khẩu
          </h2>
          {profileError && <div className="admin-alert is-error">{profileError}</div>}
          {profileNotice && <div className="admin-alert is-success">{profileNotice}</div>}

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
                Lớp
                <input
                  autoComplete="off"
                  name="student-class"
                  value={editClass}
                  onChange={(e) => setEditClass(e.target.value)}
                  placeholder="Ví dụ: 5A1 hoặc 12A1"
                />
              </label>
              <label className="admin-field">
                Số báo danh (STT)
                <input
                  autoComplete="off"
                  name="student-code"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  placeholder="Ví dụ: 015"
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
              <button type="submit" className="admin-btn admin-btn-primary" disabled={profileBusy}>
                <Save size={15} /> {profileBusy ? 'Đang lưu...' : 'Lưu thông tin'}
              </button>
            </div>
          </form>
        </section>
      )}

      {reviewData && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Xem lại bài thi đã làm"
        >
          <div className="admin-modal">
            <div className="admin-modal__head">
              <div>
                <h3 style={{ margin: 0 }}>📋 Xem lại bài: {reviewData.submission.examTitle}</h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#4f685d' }}>
                  Điểm:{' '}
                  <strong>
                    {reviewData.submission.gradingStatus === 'pending'
                      ? 'Chờ chấm tự luận'
                      : `${reviewData.submission.score}/${reviewData.submission.totalPoints} (${reviewData.submission.percentage}%)`}
                  </strong>{' '}
                  · Thời gian:{' '}
                  <strong>{formatDurationMinSec(reviewData.submission.timeSpentSeconds)}</strong> ·
                  Nộp lúc:{' '}
                  <strong>
                    {fmtDate(reviewData.submission.submittedAt ?? reviewData.submission.createdAt)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setReviewData(null)}
              >
                Đóng ×
              </button>
            </div>

            {reviewData.hidden || !reviewData.detail ? (
              <div className="admin-alert is-warning">
                Giáo viên đã chọn chế độ tạm ẩn chi tiết đáp án và bài làm của đề thi này.
              </div>
            ) : (
              <div className="admin-q-list">
                {reviewData.detail.questions.map((q, idx) => {
                  const grade = reviewData.detail!.results.find((r) => r.questionId === q.id);
                  const studentAnswer = reviewData.detail!.answers[q.id] ?? '';
                  return (
                    <div
                      key={q.id}
                      className={`admin-q-item ${grade?.isCorrect === false ? 'has-error' : ''}`}
                    >
                      <div className="admin-q-head">
                        <div className="admin-q-badges">
                          <span className="admin-badge">Câu {idx + 1}</span>
                          <span className="admin-badge">{q.type.toUpperCase()}</span>
                          {grade && (
                            <span
                              className={`admin-badge ${
                                grade.isCorrect === null
                                  ? 'is-warn'
                                  : grade.isCorrect
                                    ? ''
                                    : 'is-err'
                              }`}
                            >
                              {grade.isCorrect === null
                                ? 'Chờ chấm'
                                : `${grade.pointsEarned}/${grade.maxPoints}đ`}
                            </span>
                          )}
                        </div>
                      </div>

                      <ExamMathContent content={q.question} />

                      <div
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.6rem 0.8rem',
                          borderRadius: '0.6rem',
                          background: '#f4faf6',
                          fontSize: '0.86rem',
                        }}
                      >
                        <div>
                          <strong>Bài làm của bạn:</strong>{' '}
                          {q.type === 'tl' ? (
                            <div style={{ marginTop: '0.35rem' }}>
                              <EssayAnswerView content={studentAnswer} />
                            </div>
                          ) : studentAnswer ? (
                            <ExamMathContent content={studentAnswer} inline />
                          ) : (
                            <em style={{ color: '#64748b' }}>(Bỏ trống)</em>
                          )}
                        </div>
                        {reviewData.showCorrectAnswers &&
                          (grade?.correctAnswer || q.correct_option) && (
                            <div style={{ marginTop: '0.3rem', color: '#047857' }}>
                              <strong>Đáp án đúng:</strong>{' '}
                              {grade?.correctAnswer || q.correct_option}
                            </div>
                          )}
                        {reviewData.showCorrectAnswers && (grade?.explanation || q.explanation) && (
                          <div style={{ marginTop: '0.35rem', color: '#1e3a2f' }}>
                            <strong>Lời giải:</strong>{' '}
                            <ExamMathContent
                              content={grade?.explanation || q.explanation || ''}
                              inline
                            />
                          </div>
                        )}
                        {grade?.teacherFeedback && (
                          <div
                            style={{
                              marginTop: '0.4rem',
                              padding: '0.45rem 0.65rem',
                              borderRadius: '0.5rem',
                              background: '#fffbeb',
                              border: '1px solid #fcd34d',
                              color: '#92400e',
                            }}
                          >
                            <strong>Nhận xét của giáo viên:</strong> {grade.teacherFeedback}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
