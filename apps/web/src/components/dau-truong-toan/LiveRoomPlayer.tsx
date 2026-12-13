import { useCallback, useEffect, useState, type SyntheticEvent } from 'react';
import { apiRequest } from '../../lib/api-client';
import { playCorrect, playMilestone, playWrong } from '../../lib/dau-truong/sound-fx';
import { TEAM_AVATARS } from '../../lib/games/edu-games-engine';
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

export function LiveRoomPlayer({ initialPin }: { initialPin?: string }) {
  const [pinInput, setPinInput] = useState(initialPin ?? '');
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState<string>(TEAM_AVATARS[0]);
  const [playerId, setPlayerId] = useState('');
  const [activePin, setActivePin] = useState('');
  const [roomState, setRoomState] = useState<RoomStateResponse | null>(null);
  const [answeredIdx, setAnsweredIdx] = useState<number>(-1);
  const [lastOutcome, setLastOutcome] = useState<{
    isCorrect: boolean;
    pointsDelta: number;
    explanation?: string | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pollState = useCallback(async (pin: string) => {
    try {
      const data = await apiRequest<RoomStateResponse>(`/api/v1/arena/rooms/${pin}/state`);
      setRoomState((prev) => {
        if (prev && prev.room.currentIndex !== data.room.currentIndex) {
          setLastOutcome(null);
        }
        if (data.room.status === 'finished' && prev?.room.status !== 'finished') {
          playMilestone();
        }
        return data;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mất kết nối phòng thi.');
    }
  }, []);

  useEffect(() => {
    if (!activePin || !playerId) return;
    void pollState(activePin);
    const id = window.setInterval(() => {
      void pollState(activePin);
    }, 1800);
    return () => window.clearInterval(id);
  }, [activePin, playerId, pollState]);

  const handleJoin = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanPin = pinInput.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      setError('Mã PIN phải gồm đúng 6 chữ số.');
      return;
    }
    if (!nickname.trim()) {
      setError('Vui lòng nhập tên hiển thị của bạn.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{ playerId: string }>(
        `/api/v1/arena/rooms/${cleanPin}/join`,
        {
          method: 'POST',
          body: { nickname: nickname.trim(), avatar },
        },
      );
      setPlayerId(res.playerId);
      setActivePin(cleanPin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không vào được phòng thi.');
    } finally {
      setBusy(false);
    }
  };

  const handleAnswer = async (optIdx: number) => {
    if (!roomState || !activePin || !playerId) return;
    if (answeredIdx >= roomState.room.currentIndex || busy) return;

    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{
        isCorrect: boolean;
        pointsDelta: number;
        explanation: string | null;
      }>(`/api/v1/arena/rooms/${activePin}/answer`, {
        method: 'POST',
        body: { playerId, optionIndex: optIdx },
      });
      setAnsweredIdx(roomState.room.currentIndex);
      setLastOutcome({
        isCorrect: res.isCorrect,
        pointsDelta: res.pointsDelta,
        explanation: res.explanation,
      });
      if (res.isCorrect) playCorrect(1);
      else playWrong();
      await pollState(activePin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được đáp án.');
    } finally {
      setBusy(false);
    }
  };

  if (!activePin || !playerId) {
    return (
      <form className="dt-live-card" onSubmit={(e) => void handleJoin(e)}>
        <h2 className="m-0 text-xl font-extrabold">🎮 Tham gia Phòng Thi PIN 6 số</h2>
        <p className="m-0 text-sm text-muted">
          Nhập mã PIN 6 số do giáo viên cung cấp để thi đấu trực tiếp cùng cả lớp.
        </p>

        {error && <div className="dt-rescue-box">{error}</div>}

        <div className="dt-inline-fields">
          <label className="dt-field">
            Mã PIN (6 chữ số)
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              className="dt-input"
              placeholder="Ví dụ: 482910"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </label>

          <label className="dt-field">
            Tên của bạn
            <input
              type="text"
              maxLength={28}
              className="dt-input"
              placeholder="Ví dụ: Minh Anh 5A"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </label>
        </div>

        <div>
          <span className="dt-field-label">Chọn biểu tượng</span>
          <div className="flex flex-wrap gap-2">
            {TEAM_AVATARS.map((av) => (
              <button
                key={av}
                type="button"
                className={`dt-mini-btn ${avatar === av ? 'is-active' : ''}`}
                onClick={() => setAvatar(av)}
              >
                {av}
              </button>
            ))}
          </div>
        </div>

        <div>
          <button type="submit" className="dt-cta-btn" disabled={busy}>
            {busy ? 'Đang vào phòng...' : '🚀 Vào phòng ngay'}
          </button>
        </div>
      </form>
    );
  }

  if (!roomState) {
    return (
      <div className="dt-live-card">
        <p className="m-0 font-bold">Đang kết nối phòng {activePin}...</p>
      </div>
    );
  }

  const { room, currentQuestion, players } = roomState;
  const me = players.find((p) => p.id === playerId);
  const myRank = players.findIndex((p) => p.id === playerId) + 1;
  const alreadyAnsweredThis = answeredIdx >= room.currentIndex;

  return (
    <div className="dt-live-card">
      <div className="dt-stage__bar">
        <div>
          <span className="arena-badge">PIN: {room.pinCode}</span>
          <h2 className="mt-2 mb-0 text-xl font-extrabold">{room.title}</h2>
        </div>
        <div className="font-extrabold">
          {avatar} {nickname} · <strong>{me?.score ?? 0}đ</strong>
          {myRank > 0 ? ` (Hạng #${myRank})` : ''}
        </div>
      </div>

      {error && <div className="dt-rescue-box">{error}</div>}

      {room.status === 'waiting' && (
        <div className="dt-empty-box">
          <h3>⏳ Đã vào phòng thành công!</h3>
          <p className="m-0 text-sm text-muted">
            Chờ giáo viên bấm <strong>Bắt đầu</strong>... Hiện có {players.length} bạn trong phòng.
          </p>
        </div>
      )}

      {room.status === 'playing' && currentQuestion && (
        <div className="dt-stage dt-stage--studio">
          <div className="dt-quiz__meta">
            <span>
              Câu {room.currentIndex + 1}/{room.totalQuestions}
            </span>
            <span>{alreadyAnsweredThis ? 'Đã nộp đáp án' : 'Chọn nhanh đáp án!'}</span>
          </div>
          <div className="dt-quiz__prompt">
            <ExamMathContent content={currentQuestion.prompt} />
          </div>
          <div className="dt-quiz__options">
            {currentQuestion.options.map((opt, idx) => (
              <button
                key={`${currentQuestion.id}-${idx}`}
                type="button"
                disabled={alreadyAnsweredThis || busy}
                className="dt-quiz__opt"
                onClick={() => void handleAnswer(idx)}
              >
                <span className="dt-opt-letter">{LETTERS[idx]}.</span>
                <ExamMathContent content={opt} inline />
              </button>
            ))}
          </div>

          {lastOutcome && (
            <div className={`dt-feedback-box ${lastOutcome.isCorrect ? 'is-ok' : 'is-bad'}`}>
              <strong>
                {lastOutcome.isCorrect
                  ? `🎉 Chính xác! +${lastOutcome.pointsDelta} điểm`
                  : '😅 Chưa đúng, chờ giáo viên sang câu tiếp theo nhé!'}
              </strong>
              {lastOutcome.explanation && <ExamMathContent content={lastOutcome.explanation} />}
            </div>
          )}
        </div>
      )}

      {room.status === 'finished' && (
        <div className="dt-empty-box">
          <h3>🏆 Trận đấu đã kết thúc!</h3>
          <p className="m-0 font-bold">
            Bạn đạt {me?.score ?? 0} điểm · Xếp hạng #{myRank > 0 ? myRank : '-'} / {players.length}
          </p>
          <div className="dt-podium-others">
            {players.slice(0, 5).map((p, idx) => (
              <div key={p.id} className="dt-podium-other-row">
                <span>
                  #{idx + 1} {p.avatar} <strong>{p.nickname}</strong>
                </span>
                <strong>{p.score}đ</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
