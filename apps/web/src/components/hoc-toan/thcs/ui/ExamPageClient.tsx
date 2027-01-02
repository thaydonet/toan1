import {useAuth} from '../../../../lib/auth';
import {learningOwner} from '../../../../lib/hoc-toan/catalog-helpers';
/**
 * ExamPageClient.tsx — Wrapper client-side cho trang thi
 * Quản lý màn hình cấu hình → thi → kết quả + lịch sử
 */
import { useState, useEffect } from 'react';
import ExamSession, { type ExamQuestion, type ExamConfig } from './ExamSession';

interface HistoryEntry {
  date: string;
  score: number;
  total: number;
  timeTaken: number;
  mode: string;
}

function loadHistory(key: string): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(`exam_history_${key}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface Props {
  questions: ExamQuestion[];
  lessonTitle: string;
  gradeLabel: string;
  storageKey: string;
  totalQuestions: number;
}

type Screen = 'config' | 'exam';



export default function ExamPageClient(props: Props) {
  const { user } = useAuth();
  const key = `${props.storageKey}:${learningOwner(user?.id)}`;
  return <OwnedExam key={key} {...props} storageKey={key} />;
}

function OwnedExam({ questions, lessonTitle, gradeLabel, storageKey, totalQuestions }: Props) {
  const [screen, setScreen] = useState<Screen>('config');
  const [config, setConfig] = useState<ExamConfig>({
    totalTime: 600, // 10 phút
    mode: 'practice',
    difficultyFilter: 'all',
    storageKey,
    selectionMode: 'random',
    maxQuestions: 10,
    customDistribution: { mcq: 10, msq: 0, sa: 0, tl: 0 },
  });
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    setHistory(loadHistory(storageKey));
  }, [storageKey, screen]); // reload after exam

  const startExam = () => setScreen('exam');
  const backToConfig = () => {
    setScreen('config');
    setHistory(loadHistory(storageKey)); // refresh history
  };

  // ── Config screen ────────────────────────────────────────────────────────
  if (screen === 'config') {
    const actualCount = config.selectionMode === 'custom' 
      ? Object.values(config.customDistribution).reduce((a, b) => a + b, 0)
      : (config.maxQuestions === 0 ? totalQuestions : Math.min(config.maxQuestions, totalQuestions));

    return (
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1e293b', margin: '0 0 .4rem' }}>
            {lessonTitle}
          </h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '.9rem' }}>
            {gradeLabel} · {totalQuestions} câu hỏi trong ngân hàng
          </p>
        </div>

        {/* Config card */}
        <div style={{ background: 'white', border: '2px solid #e2e8f0', borderRadius: 16, padding: '2rem', boxShadow: '0 4px 16px rgba(0,0,0,.06)', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1e293b', margin: '0 0 1.5rem', display: 'flex', alignItems: 'center', gap: '.5rem' }}>
            ⚙️ Cấu hình bài thi
          </h2>

          {/* Mode */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontWeight: 700, color: '#374151', marginBottom: '.6rem', fontSize: '.9rem' }}>
              🎯 Chế độ thi
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              {[
                { value: 'practice', icon: '📖', label: 'Luyện tập', desc: 'Xem đáp án ngay sau mỗi câu' },
                { value: 'exam', icon: '🎯', label: 'Thi thật', desc: 'Ẩn đáp án, nộp bài mới xem' },
              ].map(opt => (
                <button key={opt.value} onClick={() => setConfig(c => ({ ...c, mode: opt.value as 'practice' | 'exam' }))}
                  style={{
                    padding: '1rem', borderRadius: 12, border: `2px solid ${config.mode === opt.value ? '#6366f1' : '#e2e8f0'}`,
                    background: config.mode === opt.value ? '#eef2ff' : 'white',
                    cursor: 'pointer', textAlign: 'left', transition: 'all .15s',
                  }}>
                  <div style={{ fontSize: '1.3rem', marginBottom: '.3rem' }}>{opt.icon}</div>
                  <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '.9rem' }}>{opt.label}</div>
                  <div style={{ fontSize: '.78rem', color: '#64748b', marginTop: '.2rem' }}>{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Number of questions */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, color: '#374151', marginBottom: '.6rem', fontSize: '.9rem' }}>
              <span>📋 Số câu hỏi</span>
              <div style={{ display: 'flex', gap: '.5rem', background: '#f1f5f9', padding: '.25rem', borderRadius: 8 }}>
                <button onClick={() => setConfig(c => ({ ...c, selectionMode: 'random' }))}
                  style={{ padding: '.3rem .8rem', borderRadius: 6, border: 'none', background: config.selectionMode === 'random' ? 'white' : 'transparent', fontWeight: 600, fontSize: '.8rem', cursor: 'pointer', boxShadow: config.selectionMode === 'random' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', color: config.selectionMode === 'random' ? '#1e293b' : '#64748b' }}>
                  Ngẫu nhiên
                </button>
                <button onClick={() => setConfig(c => ({ ...c, selectionMode: 'custom' }))}
                  style={{ padding: '.3rem .8rem', borderRadius: 6, border: 'none', background: config.selectionMode === 'custom' ? 'white' : 'transparent', fontWeight: 600, fontSize: '.8rem', cursor: 'pointer', boxShadow: config.selectionMode === 'custom' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', color: config.selectionMode === 'custom' ? '#1e293b' : '#64748b' }}>
                  Tuỳ chỉnh
                </button>
              </div>
            </label>
            
            {config.selectionMode === 'random' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: '#f8fafc', padding: '1rem', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '.85rem', fontWeight: 600, color: '#1e293b', marginBottom: '.3rem' }}>Tổng số câu</div>
                  <div style={{ fontSize: '.75rem', color: '#64748b' }}>Hệ thống tự chia 70% là câu Trắc nghiệm, 30% cho các loại khác.</div>
                </div>
                <input type="number" min={1} max={totalQuestions || 100}
                  value={config.maxQuestions}
                  onChange={e => setConfig(c => ({ ...c, maxQuestions: parseInt(e.target.value) || 0 }))}
                  style={{ width: 80, padding: '.6rem', borderRadius: 8, border: '2px solid #cbd5e1', fontSize: '1rem', textAlign: 'center', fontWeight: 700, outline: 'none' }} />
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '.75rem', background: '#f8fafc', padding: '1rem', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                {(['mcq', 'msq', 'sa', 'tl'] as const).map(type => (
                  <div key={type} style={{ display: 'flex', flexDirection: 'column', gap: '.3rem' }}>
                    <label style={{ fontSize: '.75rem', fontWeight: 600, color: '#475569', textTransform: 'uppercase', textAlign: 'center' }}>
                      {type === 'mcq' ? 'Trắc nghiệm' : type === 'msq' ? 'Nhiều L.Chọn' : type === 'sa' ? 'Tr.Lời ngắn' : 'Tự luận'}
                    </label>
                    <input type="number" min={0}
                      value={config.customDistribution[type]}
                      onChange={e => setConfig(c => ({ 
                        ...c, 
                        customDistribution: { ...c.customDistribution, [type]: parseInt(e.target.value) || 0 } 
                      }))}
                      style={{ padding: '.5rem', borderRadius: 6, border: '2px solid #cbd5e1', fontSize: '.9rem', textAlign: 'center', outline: 'none' }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Time */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontWeight: 700, color: '#374151', marginBottom: '.6rem', fontSize: '.9rem' }}>
              ⏱ Thời gian (phút)
            </label>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <input type="number" min={0}
                value={config.totalTime > 0 ? Math.floor(config.totalTime / 60) : 0}
                onChange={e => setConfig(c => ({ ...c, totalTime: (parseInt(e.target.value) || 0) * 60 }))}
                style={{ width: 100, padding: '.6rem', borderRadius: 8, border: '2px solid #cbd5e1', fontSize: '1rem', textAlign: 'center', fontWeight: 700, outline: 'none' }} />
              <span style={{ fontSize: '.85rem', color: '#64748b' }}>Nhập 0 để không giới hạn thời gian</span>
            </div>
          </div>

          {/* Difficulty */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontWeight: 700, color: '#374151', marginBottom: '.6rem', fontSize: '.9rem' }}>
              📊 Độ khó
            </label>
            <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
              {[
                { value: 'all', label: 'Tất cả', color: '#6366f1' },
                { value: 'easy', label: '🟢 Dễ', color: '#22c55e' },
                { value: 'medium', label: '🟡 Trung bình', color: '#f59e0b' },
                { value: 'hard', label: '🔴 Khó', color: '#ef4444' },
              ].map(opt => (
                <button key={opt.value} onClick={() => setConfig(c => ({ ...c, difficultyFilter: opt.value as ExamConfig['difficultyFilter'] }))}
                  style={{
                    padding: '.5rem 1.1rem', borderRadius: 8, border: `2px solid ${config.difficultyFilter === opt.value ? opt.color : '#e2e8f0'}`,
                    background: config.difficultyFilter === opt.value ? opt.color + '15' : 'white',
                    fontWeight: 700, fontSize: '.88rem', color: config.difficultyFilter === opt.value ? opt.color : '#374151',
                    cursor: 'pointer', transition: 'all .15s',
                  }}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Summary + Start */}
          <div style={{ padding: '1rem 1.2rem', background: '#f8fafc', borderRadius: 10, border: '2px solid #e2e8f0', marginBottom: '1.2rem', fontSize: '.9rem', color: '#475569' }}>
            📌 Sẽ thi <strong>{actualCount} câu</strong>
            {config.totalTime > 0 && <> trong <strong>{formatTime(config.totalTime)}</strong></>}
            {config.difficultyFilter !== 'all' && <> · Độ khó: <strong>{config.difficultyFilter === 'easy' ? 'Dễ' : config.difficultyFilter === 'medium' ? 'Trung bình' : 'Khó'}</strong></>}
            {' · '}Chế độ: <strong>{config.mode === 'practice' ? 'Luyện tập' : 'Thi thật'}</strong>
          </div>

          <button onClick={startExam}
            style={{
              width: '100%', padding: '1rem', borderRadius: 12, border: 'none',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: 'white', fontSize: '1.1rem', fontWeight: 800, cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(99,102,241,.4)', transition: 'all .2s',
            }}
            onMouseOver={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
            onMouseOut={e => (e.currentTarget.style.transform = '')}>
            🚀 Bắt đầu thi
          </button>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div style={{ background: 'white', border: '2px solid #e2e8f0', borderRadius: 16, padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,.05)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1e293b', margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '.5rem' }}>
              📊 Lịch sử gần đây
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
              {history.slice(0, 5).map((h, i) => {
                const pct = Math.round((h.score / h.total) * 100);
                const color = pct >= 70 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
                return (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.6rem .8rem', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '.85rem' }}>
                    <div style={{ color: '#64748b' }}>
                      {h.date} · {h.mode === 'practice' ? 'Luyện tập' : 'Thi thật'} · ⏱ {formatTime(h.timeTaken)}
                    </div>
                    <div style={{ fontWeight: 700, color }}>
                      {h.score}/{h.total} ({pct}%)
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Exam screen ──────────────────────────────────────────────────────────
  return (
    <ExamSession
      questions={questions}
      lessonTitle={lessonTitle}
      config={config}
      onExit={backToConfig}
    />
  );
}
