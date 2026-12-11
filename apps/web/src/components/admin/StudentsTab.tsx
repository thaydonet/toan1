import { useEffect, useMemo, useState } from 'react';
import type { AdminSubmissionSummary } from '@toan1/shared';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { formatVietnamDateTime } from '../../lib/exam/formatters';

interface StudentRow {
  key: string;
  studentCode: string;
  name: string;
  email: string;
  className: string;
  attempts: number;
  avg: number;
  best: number;
  last: string;
}

/** Danh sách học sinh đã làm đề của giáo viên (tổng hợp từ kết quả bài nộp). */
export function StudentsTab() {
  const [items, setItems] = useState<AdminSubmissionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ items: AdminSubmissionSummary[] }>('/api/v1/admin/results');
      setItems(res.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách học sinh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const rows = useMemo<StudentRow[]>(() => {
    const map = new Map<string, AdminSubmissionSummary[]>();
    for (const s of items) {
      const key = s.userId || s.studentEmail || s.studentName;
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    const q = search.trim().toLowerCase();
    return [...map.entries()]
      .map(([key, list]) => {
        const graded = list.filter((s) => s.gradingStatus === 'graded');
        const first = list[0]!;
        return {
          key,
          studentCode: first.studentCode || '',
          name: first.studentName,
          email: first.studentEmail,
          className: first.studentClass,
          attempts: list.length,
          avg: graded.length
            ? Math.round(graded.reduce((a, s) => a + s.percentage, 0) / graded.length)
            : 0,
          best: graded.reduce((m, s) => Math.max(m, s.percentage), 0),
          last:
            list
              .map((s) => s.submittedAt ?? '')
              .sort()
              .pop() ?? '',
        };
      })
      .filter(
        (r) =>
          !q ||
          r.studentCode.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.className.toLowerCase().includes(q),
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [items, search]);

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.15rem', flex: 1 }}>🧑‍🎓 Học sinh ({rows.length})</h2>
        <input
          type="search"
          placeholder="Tìm tên, email, lớp..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '0.4rem 0.7rem', borderRadius: 8, border: '1.5px solid #c4dfcf' }}
        />
        <button type="button" className="admin-btn admin-btn-secondary" onClick={() => void load()}>
          <RefreshCw size={14} /> Tải lại
        </button>
      </div>
      {loading && <p>Đang tải...</p>}
      {error && (
        <p role="alert" style={{ color: '#991b1b' }}>
          {error}
        </p>
      )}
      {!loading && !error && rows.length === 0 && <p>Chưa có học sinh nào làm đề của bạn.</p>}
      {rows.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>SBD (STT)</th>
                <th>Học sinh</th>
                <th>Lớp</th>
                <th>Email</th>
                <th>Số bài</th>
                <th>Điểm TB</th>
                <th>Cao nhất</th>
                <th>Gần nhất</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td>{r.studentCode || '—'}</td>
                  <td>{r.name}</td>
                  <td>{r.className || '—'}</td>
                  <td>{r.email}</td>
                  <td>{r.attempts}</td>
                  <td>{r.avg}%</td>
                  <td>{r.best}%</td>
                  <td>{formatVietnamDateTime(r.last)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
