import { useEffect, useMemo, useState } from 'react';
import type { AdminSubmissionSummary, PublicUser } from '@toan1/shared';
import { LogOut } from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import {
  getLearningCatalog,
  readLearningEvents,
  summarizeLearning,
} from '../../lib/hoc-toan/service';
import {
  GAME_BADGES,
  getNextRank,
  getRankForPoints,
  readGamesRewards,
} from '../../lib/games/rewards';
import { formatDurationMinSec, formatVietnamDateTime } from '../../lib/exam/formatters';

interface Props {
  user: PublicUser;
  onLogout: () => void;
}

interface GradeProgress {
  grade: number;
  total: number;
  completed: number;
}

function fmtDate(value?: string | null): string {
  return formatVietnamDateTime(value);
}

export function StudentPortal({ user, onLogout }: Props) {
  const [results, setResults] = useState<AdminSubmissionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<GradeProgress[]>([]);
  const [rewards, setRewards] = useState(() => readGamesRewards());

  useEffect(() => {
    apiRequest<{ items: AdminSubmissionSummary[] }>('/api/v1/auth/my-results')
      .then((res) => setResults(res.items ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tải được điểm.'))
      .finally(() => setLoading(false));

    // Tiến độ học bài lưu trên thiết bị (localStorage).
    const events = readLearningEvents();
    const rows: GradeProgress[] = [];
    for (let grade = 1; grade <= 12; grade += 1) {
      const catalog = getLearningCatalog(grade);
      if (!catalog) continue;
      const lessons = catalog.chapters.flatMap((c) => c.lessons);
      if (!lessons.length) continue;
      const completed = lessons.filter((l) => summarizeLearning(events, l.slug).completed).length;
      rows.push({ grade, total: lessons.length, completed });
    }
    setProgress(rows);
    setRewards(readGamesRewards());
  }, []);

  const stats = useMemo(() => {
    const graded = results.filter((r) => r.gradingStatus === 'graded');
    const avg = graded.length
      ? Math.round(graded.reduce((s, r) => s + r.percentage, 0) / graded.length)
      : 0;
    const best = graded.reduce((m, r) => Math.max(m, r.percentage), 0);
    return { avg, best, total: results.length, pending: results.length - graded.length };
  }, [results]);

  const rank = getRankForPoints(rewards.points);
  const nextRank = getNextRank(rewards.points);
  const badges = GAME_BADGES.filter((b) => rewards.unlockedBadges.includes(b.id));

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div>
          <h1>🎓 Góc học tập của {user.fullName}</h1>
          <p>Thông tin cá nhân · Điểm làm bài · Tiến độ học bài · Thành tích</p>
        </div>
        <div className="admin-header__user">
          <span className="admin-role-pill">HỌC SINH</span>
          <a href="/thi-toan/" className="admin-btn admin-btn-secondary">
            Làm bài thi
          </a>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onLogout}>
            <LogOut size={14} /> Đăng xuất
          </button>
        </div>
      </header>

      <div style={{ display: 'grid', gap: '1rem' }}>
        <section className="admin-card">
          <h2 style={{ marginTop: 0 }}>👤 Thông tin cá nhân</h2>
          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'max-content 1fr',
              gap: '0.35rem 1rem',
              margin: 0,
            }}
          >
            <dt>Họ tên</dt>
            <dd style={{ margin: 0 }}>{user.fullName}</dd>
            <dt>Email</dt>
            <dd style={{ margin: 0 }}>{user.email}</dd>
            <dt>Lớp</dt>
            <dd style={{ margin: 0 }}>{user.studentClass || '—'}</dd>
            <dt>Số báo danh (STT)</dt>
            <dd style={{ margin: 0 }}>{user.studentCode || '—'}</dd>
            <dt>Ngày tham gia</dt>
            <dd style={{ margin: 0 }}>{fmtDate(user.createdAt)}</dd>
          </dl>
          <p style={{ marginBottom: 0 }}>
            <a href="/tai-khoan/">Chỉnh sửa hồ sơ / đổi mật khẩu →</a>
          </p>
        </section>

        <section className="admin-card">
          <h2 style={{ marginTop: 0 }}>📝 Điểm làm bài</h2>
          <p style={{ color: '#4f685d' }}>
            Số bài đã nộp: <strong>{stats.total}</strong> · Điểm TB: <strong>{stats.avg}%</strong> ·
            Cao nhất: <strong>{stats.best}%</strong>
            {stats.pending > 0 && (
              <>
                {' '}
                · Chờ chấm tự luận: <strong>{stats.pending}</strong>
              </>
            )}
          </p>
          {loading && <p>Đang tải...</p>}
          {error && (
            <p role="alert" style={{ color: '#991b1b' }}>
              {error}
            </p>
          )}
          {!loading && !error && results.length === 0 && <p>Bạn chưa nộp bài thi nào.</p>}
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-card">
          <h2 style={{ marginTop: 0 }}>📚 Tiến độ học bài</h2>
          {progress.length === 0 && <p>Chưa có dữ liệu bài học.</p>}
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {progress.map((p) => {
              const pct = Math.round((p.completed / p.total) * 100);
              return (
                <div key={p.grade}>
                  <div
                    style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}
                  >
                    <a href={`/hoc-toan/lop-${p.grade}/`}>Lớp {p.grade}</a>
                    <span>
                      {p.completed}/{p.total} bài ({pct}%)
                    </span>
                  </div>
                  <progress value={p.completed} max={p.total} style={{ width: '100%' }} />
                </div>
              );
            })}
          </div>
          <p style={{ fontSize: '0.8rem', color: '#5c756a', marginBottom: 0 }}>
            Tiến độ được lưu trên thiết bị này.
          </p>
        </section>

        <section className="admin-card">
          <h2 style={{ marginTop: 0 }}>🏆 Thành tích</h2>
          <p>
            Hạng:{' '}
            <strong>
              {rank.icon} {rank.label}
            </strong>{' '}
            · Điểm: <strong>{rewards.points}</strong> · Sao: <strong>{rewards.stars}</strong> · Xu:{' '}
            <strong>{rewards.coins}</strong>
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
    </div>
  );
}
