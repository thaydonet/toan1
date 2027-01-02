import { useState, useEffect } from 'react';
import { apiRequest, ApiError } from '../../lib/api-client';

interface Session {
  sessionId: string;
  expiresAt: number;
  durationMs?: number;
  questions: { prompt: string; options: number[] }[];
}
interface Result {
  nickname: string;
  score: number;
  correct_count: number;
  duration_seconds: number;
  best_combo: number;
}

export function RankedArena({ grade }: { grade: string }) {
  const [session, setSession] = useState<Session | null>(null);
  const [nickname, setNickname] = useState('');
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [board, setBoard] = useState<Result[] | null>([]);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!session) return;
    const tick = () => setSeconds(Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [session]);
  useEffect(() => {
    if (session) return;
    let active = true;
    void apiRequest<{ items: Result[] }>(
      `/api/v1/arena/leaderboard?grade=${grade}&format=ranked&limit=10`,
    )
      .then((data) => {
        if (active) setBoard(data.items);
      })
      .catch(() => {
        if (active) setBoard(null);
      });
    return () => {
      active = false;
    };
  }, [grade, session]);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (!session) {
        const data = await apiRequest<Session>('/api/v1/arena/sessions', {
          method: 'POST',
          body: { grade },
        });
        const localExpiresAt =
          typeof data.durationMs === 'number' && data.durationMs > 0
            ? Date.now() + data.durationMs
            : data.expiresAt;
        setSeconds(Math.max(0, Math.ceil((localExpiresAt - Date.now()) / 1000)));
        setSession({ ...data, expiresAt: localExpiresAt });
        setResult(null);
        setAnswers(Array(data.questions.length).fill(-1));
      } else {
        const data = await apiRequest<{ run: Result }>('/api/v1/arena/runs', {
          method: 'POST',
          body: { sessionId: session.sessionId, answers, nickname },
        });
        setResult(data.run);
        setSession(null);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setSession(null);
      setError(err instanceof Error ? err.message : 'Không thể kết nối. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h3>Thi xếp hạng · 10 câu trong 5 phút</h3>
      <p>
        Mỗi câu đúng được 10 điểm. Nếu bằng điểm, người nộp nhanh hơn xếp trên. Chỉ lượt thi trực
        tuyến tại đây được xếp hạng.
      </p>
      {error && <p role="alert">{error}</p>}
      {!session ? (
        <>
          {result && (
            <p role="status">
              <strong>{result.score}/100 điểm</strong> · Đúng {result.correct_count}/10 · Chuỗi đúng
              dài nhất {result.best_combo} · {result.duration_seconds} giây
            </p>
          )}
          <div className="dt-controls-row">
            <label>
              Biệt danh công khai{' '}
              <input
                className="dt-select"
                maxLength={24}
                placeholder="Học sinh"
                disabled={busy}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </label>
            <button type="button" className="dt-cta-btn" disabled={busy} onClick={submit}>
              {busy ? 'Đang lấy đề…' : 'Bắt đầu thi'}
            </button>
          </div>
          <h4>Top 10 theo lớp</h4>
          {board === null ? (
            <p>Chưa tải được bảng điểm.</p>
          ) : board.length === 0 ? (
            <p>Chưa có kết quả.</p>
          ) : (
            <ol>
              {board.map((row, i) => (
                <li key={i}>
                  {row.nickname} · {row.score} điểm · {row.duration_seconds} giây
                </li>
              ))}
            </ol>
          )}
        </>
      ) : (
        <>
          <p role="timer">
            Còn {Math.floor(seconds / 60)} phút {seconds % 60} giây · Đã chọn{' '}
            {answers.filter((x) => x >= 0).length}/10
          </p>
          {session.questions.map((q, i) => (
            <fieldset key={i} disabled={busy || !seconds}>
              <legend>
                {i + 1}. {q.prompt}
              </legend>
              <div className="dt-controls-row">
                {q.options.map((option, j) => (
                  <label className={`dt-mode-chip ${answers[i] === j ? 'is-active' : ''}`} key={j}>
                    <input
                      type="radio"
                      name={'ranked-' + i}
                      checked={answers[i] === j}
                      onChange={() => setAnswers((prev) => prev.map((v, k) => (i === k ? j : v)))}
                    />{' '}
                    {option}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {seconds === 0 && !busy ? (
            <button type="button" className="dt-cta-btn" onClick={() => setSession(null)}>
              Hết giờ · Về bảng điểm
            </button>
          ) : (
            <button
              type="button"
              className="dt-cta-btn"
              disabled={busy || answers.includes(-1)}
              onClick={submit}
            >
              {busy ? 'Đang chấm…' : 'Nộp bài'}
            </button>
          )}
        </>
      )}
    </div>
  );
}
