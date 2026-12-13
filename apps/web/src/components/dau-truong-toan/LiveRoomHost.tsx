import { useCallback, useEffect, useState } from 'react';
import { Copy, Play, SkipForward, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { loadArenaQuestionSet } from '../../lib/dau-truong/question-provider';
import { ARENA_CLASS_GRADES, type ArenaClassGrade } from '../../lib/math-arena';
import ExamMathContent from '../exam/ExamMathContent';

interface RoomStateResponse {
  room: {
    id: string;
    pinCode: string;
    title: string;
    grade: string;
    format: string;
    status: 'waiting' | 'playing' | 'finished';
    currentIndex: number;
    totalQuestions: number;
    expiresAt: string;
  };
  currentQuestion: {
    id: string;
    prompt: string;
    options: string[];
  } | null;
  players: Array<{
    id: string;
    nickname: string;
    avatar: string;
    score: number;
    combo: number;
    answeredCurrent: boolean;
  }>;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function LiveRoomHost({ initialExamId }: { initialExamId?: string }) {
  const [title, setTitle] = useState('Phòng Game Show Lớp học');
  const [grade, setGrade] = useState<ArenaClassGrade>('lop-5');
  const [questionCount, setQuestionCount] = useState(10);
  const [examId, setExamId] = useState(initialExamId ?? '');
  const [pinCode, setPinCode] = useState('');
  const [roomState, setRoomState] = useState<RoomStateResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copiedPin, setCopiedPin] = useState(false);

  const pollState = useCallback(async (pin: string) => {
    try {
      const data = await apiRequest<RoomStateResponse>(`/api/v1/arena/rooms/${pin}/state`);
      setRoomState(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được trạng thái phòng.');
    }
  }, []);

  useEffect(() => {
    if (!pinCode) return;
    void pollState(pinCode);
    const id = window.setInterval(() => {
      void pollState(pinCode);
    }, 1800);
    return () => window.clearInterval(id);
  }, [pinCode, pollState]);

  const handleCreateRoom = async () => {
    setBusy(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        title: title.trim() || `Phòng Game Show ${grade.toUpperCase()}`,
        grade,
        format: 'golden-bell',
      };

      if (examId.trim()) {
        payload.examId = examId.trim();
      } else {
        const set = await loadArenaQuestionSet({
          grade,
          count: questionCount,
          seed: `live-${Date.now()}`,
        });
        payload.questions = set.questions;
      }

      const res = await apiRequest<{ room: { pinCode: string } }>('/api/v1/arena/rooms', {
        method: 'POST',
        body: payload,
      });
      setPinCode(res.room.pinCode);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không tạo được phòng. Hãy đăng nhập tài khoản giáo viên ở /admin/ trước.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAdvance = async () => {
    if (!pinCode) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/v1/arena/rooms/${pinCode}/next`, { method: 'POST' });
      await pollState(pinCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không chuyển được câu hỏi.');
    } finally {
      setBusy(false);
    }
  };

  const copyJoinUrl = async () => {
    if (!pinCode || typeof window === 'undefined') return;
    const url = `${window.location.origin}/dau-truong-toan/phong/?pin=${pinCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedPin(true);
      window.setTimeout(() => setCopiedPin(false), 2000);
    } catch {
      /* ignore */
    }
  };

  if (!pinCode || !roomState) {
    return (
      <div className="dt-live-card">
        <h2 className="m-0 text-xl font-extrabold">📡 Giáo viên mở Phòng Game Show PIN 6 số</h2>
        <p className="m-0 text-sm text-muted">
          Tạo phòng từ ngân hàng lớp 1–12 hoặc từ đề thi có sẵn trong `/admin/`. Yêu cầu đăng nhập
          tài khoản giáo viên/admin.
        </p>

        {error && <div className="dt-rescue-box">{error}</div>}

        <div className="dt-inline-fields">
          <label className="dt-field">
            Tên phòng thi
            <input
              type="text"
              className="dt-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <label className="dt-field">
            Chọn lớp
            <select
              className="dt-select"
              value={grade}
              onChange={(e) => setGrade(e.target.value as ArenaClassGrade)}
            >
              {ARENA_CLASS_GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label} — {g.sub}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="dt-inline-fields">
          <label className="dt-field">
            Số câu hỏi
            <select
              className="dt-select"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
            >
              <option value={5}>5 câu (Nhanh)</option>
              <option value={10}>10 câu (Chuẩn)</option>
              <option value={15}>15 câu (Đầy đủ)</option>
            </select>
          </label>

          <label className="dt-field">
            ID đề thi có sẵn (tùy chọn)
            <input
              type="text"
              className="dt-input"
              value={examId}
              placeholder="Để trống để lấy tự động theo lớp"
              onChange={(e) => setExamId(e.target.value)}
            />
          </label>
        </div>

        <div>
          <button
            type="button"
            className="dt-cta-btn"
            disabled={busy}
            onClick={() => void handleCreateRoom()}
          >
            {busy ? 'Đang tạo phòng...' : '🚀 Tạo Phòng PIN 6 số'}
          </button>
        </div>
      </div>
    );
  }

  const { room, currentQuestion, players } = roomState;

  return (
    <div className="dt-live-card">
      <div className="dt-stage__bar">
        <div>
          <span className="arena-badge">
            {room.status === 'waiting'
              ? '⏳ Đang chờ học sinh vào phòng'
              : room.status === 'playing'
                ? `🎬 Câu ${room.currentIndex + 1}/${room.totalQuestions}`
                : '🏆 Đã kết thúc'}
          </span>
          <h2 className="mt-2 mb-0 text-xl font-extrabold">{room.title}</h2>
        </div>

        <div className="dt-pin-display">
          <span>PIN: {room.pinCode}</span>
          <button type="button" className="dt-mini-btn" onClick={() => void copyJoinUrl()}>
            <Copy size={14} /> {copiedPin ? 'Đã chép' : 'Copy link'}
          </button>
        </div>
      </div>

      {error && <div className="dt-rescue-box">{error}</div>}

      {room.status === 'playing' && currentQuestion && (
        <div className="dt-stage dt-stage--studio">
          <div className="dt-quiz__prompt">
            <ExamMathContent content={currentQuestion.prompt} />
          </div>
          <div className="dt-quiz__options">
            {currentQuestion.options.map((opt, idx) => (
              <div key={idx} className="dt-quiz__opt">
                <span className="dt-opt-letter">{LETTERS[idx]}.</span>
                <ExamMathContent content={opt} inline />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-bold">
          <Users size={16} /> {players.length} học sinh tham gia
        </div>

        {room.status !== 'finished' && (
          <button
            type="button"
            className="dt-cta-btn"
            disabled={busy}
            onClick={() => void handleAdvance()}
          >
            {room.status === 'waiting' ? (
              <>
                <Play size={15} /> Bắt đầu câu 1
              </>
            ) : room.currentIndex + 1 >= room.totalQuestions ? (
              '🏁 Kết thúc & Vinh danh'
            ) : (
              <>
                <SkipForward size={15} /> Câu tiếp theo
              </>
            )}
          </button>
        )}
      </div>

      {players.length > 0 && (
        <div className="dt-podium-others">
          {players.map((p, idx) => (
            <div
              key={p.id}
              className="dt-podium-other-row"
              style={{ background: '#f4faf6', border: '1px solid #c4dfcf' }}
            >
              <span>
                #{idx + 1} {p.avatar} <strong>{p.nickname}</strong>{' '}
                {room.status === 'playing' && (p.answeredCurrent ? '✅' : '⏳')}
              </span>
              <strong>
                {p.score}đ {p.combo >= 2 ? `· 🔥${p.combo}` : ''}
              </strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
