import { useEffect, useState } from 'react';
import type { AdminOverviewStats, AdminSubmissionSummary } from '@toan1/shared';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { fetchQuizBankStats } from '../../lib/exam/quizbankApi';

interface AdminOverviewTabProps {
  onOpenCreate: (source: 'bank' | 'json' | 'latex' | 'word' | 'pdf' | 'ai') => void;
  onOpenTab: (tab: 'bank' | 'exams' | 'results' | 'users') => void;
  isAdmin: boolean;
}

const QUICK_SOURCES = [
  {
    id: 'bank' as const,
    icon: '🏦',
    title: 'Từ Ngân hàng',
    desc: 'api.hoc.io.vn (10–12) · D1 (Toán 1–9)',
  },
  { id: 'json' as const, icon: '📋', title: 'Từ File JSON', desc: 'Nhập nhanh & sửa lỗi' },
  { id: 'latex' as const, icon: '📐', title: 'Từ File LaTeX', desc: 'Ex_TeX & TikZ SVG' },
  { id: 'word' as const, icon: '📝', title: 'Từ File Word', desc: '.docx + MathType' },
  { id: 'pdf' as const, icon: '📄', title: 'Từ File PDF', desc: 'Scan & đề tương tự' },
  { id: 'ai' as const, icon: '🤖', title: 'Tạo bằng AI', desc: 'Ma trận chuẩn 2026' },
];

export function AdminOverviewTab({ onOpenCreate, onOpenTab, isAdmin }: AdminOverviewTabProps) {
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [recent, setRecent] = useState<AdminSubmissionSummary[]>([]);
  const [mysqlBankTotal, setMysqlBankTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [overviewRes, resultsRes] = await Promise.all([
        apiRequest<{ stats: AdminOverviewStats }>('/api/v1/admin/overview'),
        apiRequest<{ items: AdminSubmissionSummary[] }>('/api/v1/admin/results'),
      ]);
      setStats(overviewRes.stats);
      setRecent((resultsRes.items ?? []).slice(0, 6));
    } catch {
      /* ignore transient */
    } finally {
      setLoading(false);
    }

    try {
      const qbStats = await fetchQuizBankStats();
      setMysqlBankTotal(qbStats.total_questions);
    } catch {
      /* ignore if upstream is unreachable */
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="admin-card">
        <div className="admin-q-head" style={{ marginBottom: '0.75rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>📊 Tổng quan hệ thống D1</h2>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => void load()}
          >
            <RefreshCw size={14} /> Làm mới
          </button>
        </div>

        <div className="admin-kpi-grid">
          <div className="admin-kpi">
            <span>Tổng đề thi</span>
            <strong>{loading ? '...' : (stats?.totalExams ?? 0)}</strong>
          </div>
          <div className="admin-kpi">
            <span>Đề đang công khai</span>
            <strong>{loading ? '...' : (stats?.publishedExams ?? 0)}</strong>
          </div>
          <div className="admin-kpi">
            <span>Lượt học sinh nộp bài</span>
            <strong>{loading ? '...' : (stats?.totalSubmissions ?? 0)}</strong>
          </div>
          <div className="admin-kpi">
            <span>Chờ chấm tự luận</span>
            <strong>{loading ? '...' : (stats?.pendingEssays ?? 0)}</strong>
          </div>
          <div className="admin-kpi">
            <span>Điểm trung bình (%)</span>
            <strong>{loading ? '...' : `${stats?.averageScorePercent ?? 0}%`}</strong>
          </div>
          <div className="admin-kpi">
            <span>Ngân hàng (api.hoc.io.vn)</span>
            <strong>
              {mysqlBankTotal !== null ? mysqlBankTotal.toLocaleString('vi-VN') : '...'}
            </strong>
          </div>
          {isAdmin && (
            <div className="admin-kpi">
              <span>Tổng tài khoản D1</span>
              <strong>{loading ? '...' : (stats?.totalUsers ?? 0)}</strong>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            marginBottom: '0.6rem',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '0.98rem' }}>🚀 Tạo đề thi mới từ 6 nguồn</h3>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => onOpenTab('bank')}
          >
            🏦 Mở Ngân hàng câu hỏi
          </button>
        </div>
        <div className="admin-source-grid">
          {QUICK_SOURCES.map((src) => (
            <button
              key={src.id}
              type="button"
              className="admin-source-btn"
              onClick={() => onOpenCreate(src.id)}
            >
              <strong>
                {src.icon} {src.title}
              </strong>
              <span>{src.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-q-head" style={{ marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.02rem' }}>📝 Bài nộp gần đây</h3>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => onOpenTab('exams')}
            >
              Quản lý đề thi
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() => onOpenTab('results')}
            >
              Xem tất cả kết quả
            </button>
          </div>
        </div>

        {recent.length === 0 ? (
          <p style={{ margin: 0, color: '#5c756a', fontSize: '0.88rem' }}>
            Chưa có lượt nộp bài nào. Hãy xuất bản đề thi và chia sẻ link cho học sinh!
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Học sinh</th>
                  <th>Lớp</th>
                  <th>Đề thi</th>
                  <th>Điểm</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.studentName}</strong>
                    </td>
                    <td>{r.studentClass || '—'}</td>
                    <td>{r.examTitle}</td>
                    <td>
                      <strong>
                        {r.score}/{r.totalPoints}
                      </strong>{' '}
                      ({r.percentage}%)
                    </td>
                    <td>
                      <span
                        className={`admin-badge ${r.gradingStatus === 'pending' ? 'is-warn' : ''}`}
                      >
                        {r.gradingStatus === 'pending' ? 'Chờ chấm TL' : 'Đã chấm'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
