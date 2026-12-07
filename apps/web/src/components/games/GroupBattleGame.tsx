import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  TEAM_AVATARS,
  TEAM_PRESETS,
  computeEduRewards,
  createGroupMatch,
  getGradeInfo,
  isGroupFinalRound,
  rankGroupPlayers,
  recordGroupAnswer,
  type GroupMatchState,
  type GroupPlayerConfig,
} from '../../lib/games/edu-games-engine';
import type { RewardAwardInput } from '../../lib/games/rewards';

interface GroupBattleGameProps {
  grade: number;
  initialChallengeSeed?: string;
  onReward: (input: RewardAwardInput) => void;
}

type GroupPhase = 'lobby' | 'playing' | 'turn-feedback' | 'podium';

export function GroupBattleGame({ grade, initialChallengeSeed, onReward }: GroupBattleGameProps) {
  const [players, setPlayers] = useState<GroupPlayerConfig[]>(() => [...TEAM_PRESETS[0]!.players]);
  const [roundsPerPlayer, setRoundsPerPlayer] = useState<number>(3);
  const [turnSeconds, setTurnSeconds] = useState<number>(20);
  const [seedInput, setSeedInput] = useState<string>(
    () => initialChallengeSeed || `toan${grade}-1001`,
  );

  useEffect(() => {
    if (!initialChallengeSeed) {
      setSeedInput(`toan${grade}-${Math.floor(1000 + Math.random() * 9000)}`);
    }
  }, [grade, initialChallengeSeed]);
  const [copiedLink, setCopiedLink] = useState(false);

  const [phase, setPhase] = useState<GroupPhase>('lobby');
  const [match, setMatch] = useState<GroupMatchState | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [lastFeedback, setLastFeedback] = useState<{
    playerName: string;
    playerAvatar: string;
    chosen: number | null;
    correctAnswer: number;
    isCorrect: boolean;
    pointsEarned: number;
    explanation: string;
  } | null>(null);

  const rewardedRef = useRef(false);
  const gradeInfo = useMemo(() => getGradeInfo(grade), [grade]);

  const applyPreset = (presetId: string) => {
    const preset = TEAM_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setPlayers(preset.players.map((p) => ({ ...p })));
    }
  };

  const addPlayer = () => {
    if (players.length >= 6) return;
    const idx = players.length + 1;
    const avatar = TEAM_AVATARS[(idx - 1) % TEAM_AVATARS.length] ?? '🌟';
    setPlayers((prev) => [...prev, { id: `p-${Date.now()}-${idx}`, name: `Đội ${idx}`, avatar }]);
  };

  const removePlayer = (id: string) => {
    if (players.length <= 2) return;
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  };

  const updatePlayer = (id: string, patch: Partial<GroupPlayerConfig>) => {
    setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleCopyChallengeLink = async () => {
    if (typeof window === 'undefined') return;
    const levelId = grade <= 5 ? 'tieu-hoc' : grade <= 9 ? 'thcs' : 'thpt';
    const url = `${window.location.origin}/games/?tab=hoc-tap&cap=${levelId}&lop=${grade}&mode=nhom&challenge=${encodeURIComponent(seedInput)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      /* ignore clipboard refusal */
    }
  };

  const startMatch = () => {
    rewardedRef.current = false;
    const created = createGroupMatch({
      grade,
      players,
      roundsPerPlayer,
      turnSeconds,
      seed: seedInput.trim() || `toan${grade}`,
    });
    setMatch(created);
    setTimeLeft(turnSeconds);
    setLastFeedback(null);
    setPhase('playing');
  };

  const submitAnswer = useCallback(
    (chosen: number | null) => {
      if (!match || phase !== 'playing') return;
      const activePlayer = match.players[match.currentPlayerIndex];
      const question = match.currentQuestion;
      const outcome = recordGroupAnswer(match, chosen, timeLeft);

      setLastFeedback({
        playerName: activePlayer?.name ?? 'Người chơi',
        playerAvatar: activePlayer?.avatar ?? '🌟',
        chosen,
        correctAnswer: outcome.correctAnswer,
        isCorrect: outcome.isCorrect,
        pointsEarned: outcome.pointsEarned,
        explanation: question.explanation,
      });
      setMatch(outcome.nextState);
      setPhase('turn-feedback');
    },
    [match, phase, timeLeft],
  );

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      submitAnswer(null);
    }
  }, [phase, timeLeft, submitAnswer]);

  const handleContinueNextTurn = () => {
    if (!match) return;
    if (match.finished) {
      setPhase('podium');
      if (!rewardedRef.current) {
        rewardedRef.current = true;
        const totalCorrect = match.players.reduce((s, p) => s + p.correct, 0);
        const totalAnswered = match.players.reduce((s, p) => s + p.answered, 0);
        const topCombo = Math.max(...match.players.map((p) => p.bestCombo), 0);
        const reward = computeEduRewards({
          correct: totalCorrect,
          total: totalAnswered,
          bestCombo: topCombo,
          isGroup: true,
        });
        onReward({
          category: 'edu',
          gameId: 'group-battle',
          points: reward.points,
          coins: reward.coins,
          stars: reward.stars,
          isGroup: true,
          combo: topCombo,
        });
      }
      return;
    }

    setTimeLeft(match.config.turnSeconds);
    setPhase('playing');
  };

  if (phase === 'lobby') {
    return (
      <div className="game-stage-panel">
        <div className="game-toolbar">
          <div>
            <h3 className="m-0 text-lg font-extrabold">
              👥 Đấu Nhóm / Lớp học — {gradeInfo.label} ({gradeInfo.sub})
            </h3>
            <p className="m-0 text-xs text-muted">
              Thi đấu luân phiên 2–6 người hoặc chia tổ ngay trên lớp học / máy chiếu / điện thoại.
            </p>
          </div>
          <div className="game-toolbar__controls">
            {TEAM_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="game-chip-btn"
                onClick={() => applyPreset(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 p-4 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="m-0 text-sm font-extrabold">
                Danh sách người chơi / đội ({players.length}/6)
              </h4>
              <button
                type="button"
                className="game-chip-btn"
                disabled={players.length >= 6}
                onClick={addPlayer}
              >
                + Thêm đội / bạn
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {players.map((p, idx) => (
                <div key={p.id} className="group-player-row">
                  <button
                    type="button"
                    className="game-chip-btn"
                    title="Đổi biểu tượng"
                    onClick={() => {
                      const curIdx = TEAM_AVATARS.indexOf(
                        p.avatar as (typeof TEAM_AVATARS)[number],
                      );
                      const nextAvatar = TEAM_AVATARS[(curIdx + 1) % TEAM_AVATARS.length] ?? '🌟';
                      updatePlayer(p.id, { avatar: nextAvatar });
                    }}
                  >
                    {p.avatar}
                  </button>
                  <input
                    type="text"
                    className="rounded-md border border-border-strong bg-white px-3 py-2 text-sm font-bold text-ink"
                    value={p.name}
                    maxLength={24}
                    aria-label={`Tên người chơi ${idx + 1}`}
                    onChange={(e) => updatePlayer(p.id, { name: e.target.value })}
                  />
                  <button
                    type="button"
                    className="game-chip-btn"
                    disabled={players.length <= 2}
                    onClick={() => removePlayer(p.id)}
                    aria-label={`Xóa ${p.name}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-border-strong bg-surface-raised p-4">
            <div className="flex flex-col gap-3">
              <div>
                <span className="mb-1.5 block text-xs font-extrabold text-muted">
                  Số vòng mỗi người / đội (Vòng cuối x2 điểm 🔥)
                </span>
                <div className="flex flex-wrap gap-2">
                  {[3, 5, 8].map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`game-chip-btn ${roundsPerPlayer === r ? 'is-active' : ''}`}
                      onClick={() => setRoundsPerPlayer(r)}
                    >
                      {r} vòng
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-extrabold text-muted">
                  Thời gian mỗi lượt
                </span>
                <div className="flex flex-wrap gap-2">
                  {[15, 20, 30].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className={`game-chip-btn ${turnSeconds === sec ? 'is-active' : ''}`}
                      onClick={() => setTurnSeconds(sec)}
                    >
                      {sec} giây
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-extrabold text-muted"
                  htmlFor="group-seed-input"
                >
                  Mã đề thi chung (Chia sẻ để bạn bè thi cùng bộ câu hỏi)
                </label>
                <div className="flex gap-2">
                  <input
                    id="group-seed-input"
                    type="text"
                    className="w-full rounded-md border border-border-strong bg-white px-3 py-2 font-mono text-xs font-bold text-ink"
                    value={seedInput}
                    onChange={(e) => setSeedInput(e.target.value)}
                  />
                  <button type="button" className="game-chip-btn" onClick={handleCopyChallengeLink}>
                    {copiedLink ? '✓ Đã chép' : '🔗 Chia sẻ'}
                  </button>
                </div>
              </div>
            </div>

            <button type="button" className="btn btn-primary w-full" onClick={startMatch}>
              🚀 Bắt đầu Trận Đấu Nhóm ({players.length} đội · {players.length * roundsPerPlayer}{' '}
              lượt)
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'podium' && match) {
    const ranked = rankGroupPlayers(match.players);
    return (
      <div className="game-stage-panel p-5">
        <div className="mb-4 text-center">
          <span className="badge badge--success">🏆 Tổng kết Đấu Nhóm · {gradeInfo.label}</span>
          <h3 className="mt-2 mb-1 text-2xl font-extrabold">Bục Vinh Danh</h3>
          <p className="m-0 text-sm text-muted">
            Chúc mừng tất cả các đội đã hoàn thành trận đấu! Điểm &amp; xu thưởng đã được cộng vào
            hồ sơ.
          </p>
        </div>

        <div className="podium-grid mb-5">
          {ranked.map((player) => (
            <div key={player.id} className={`podium-card ${player.rank === 1 ? 'rank-1' : ''}`}>
              <div className="text-3xl">
                {player.rank === 1
                  ? '🥇'
                  : player.rank === 2
                    ? '🥈'
                    : player.rank === 3
                      ? '🥉'
                      : '🎖️'}
              </div>
              <div className="mt-1 text-2xl">{player.avatar}</div>
              <h4 className="mt-1 mb-0 text-base font-extrabold">{player.name}</h4>
              <div className="mt-2 font-mono text-xl font-black text-brand">
                {player.score} điểm
              </div>
              <div className="mt-1 text-xs text-muted">
                Đúng {player.correct}/{player.answered} câu · Chuỗi max {player.bestCombo}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="btn btn-primary" onClick={startMatch}>
            🔄 Đấu lại bộ này
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setPhase('lobby')}>
            ⚙️ Đổi đội / Cài đặt lại
          </button>
        </div>
      </div>
    );
  }

  if (!match) return null;
  const activePlayer = match.players[match.currentPlayerIndex]!;
  const isFinal = isGroupFinalRound(match);

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div className="flex items-center gap-2">
          <span className="badge badge--success">{gradeInfo.label}</span>
          <span className="badge">
            Vòng {match.currentRound}/{match.config.roundsPerPlayer}
          </span>
          {isFinal && <span className="badge badge--secondary">🔥 Vòng cuối x2 Điểm!</span>}
        </div>
        <button type="button" className="game-chip-btn" onClick={() => setPhase('lobby')}>
          ← Thoát trận
        </button>
      </div>

      <div className="p-4">
        <div className="group-leaderboard mb-4">
          {match.players.map((p, idx) => (
            <div
              key={p.id}
              className={`group-score-card ${
                phase === 'playing' && idx === match.currentPlayerIndex ? 'is-turn' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-sm font-extrabold">
                <span>
                  {p.avatar} {p.name}
                </span>
                <span className="text-brand">{p.score}đ</span>
              </div>
              <div className="mt-1 text-xs text-muted">
                Đúng {p.correct}/{p.answered} {p.combo >= 2 ? `· 🔥${p.combo}` : ''}
              </div>
            </div>
          ))}
        </div>

        {phase === 'playing' ? (
          <div className="rounded-xl border-2 border-brand bg-surface-raised p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-base font-extrabold">
                🎯 Lượt của:{' '}
                <span className="text-brand">
                  {activePlayer.avatar} {activePlayer.name}
                </span>
              </div>
              <div className="mono rounded-full bg-brand px-3 py-1 text-sm font-black text-white">
                ⏱️ {timeLeft}s
              </div>
            </div>

            {match.currentQuestion.visual && (
              <div className="mb-2 text-center text-2xl">{match.currentQuestion.visual}</div>
            )}

            <div className="my-4 text-center font-mono text-2xl font-black text-ink sm:text-3xl">
              {match.currentQuestion.prompt}
            </div>

            <div className="edu-options-grid">
              {match.currentQuestion.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className="edu-opt-btn"
                  onClick={() => submitAnswer(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          lastFeedback && (
            <div className="rounded-xl border-2 border-border-strong bg-surface-raised p-5 text-center">
              <div className="text-3xl">{lastFeedback.playerAvatar}</div>
              <h4 className="mt-1 mb-1 text-lg font-extrabold">
                {lastFeedback.playerName}:{' '}
                {lastFeedback.isCorrect
                  ? `Chính xác! +${lastFeedback.pointsEarned} điểm 🎉`
                  : lastFeedback.chosen === null
                    ? 'Hết giờ! ⏱️'
                    : 'Chưa chính xác!'}
              </h4>
              <p className="mb-4 text-sm text-muted">
                Đáp án đúng: <strong>{lastFeedback.correctAnswer}</strong> —{' '}
                {lastFeedback.explanation}
              </p>
              <button type="button" className="btn btn-primary" onClick={handleContinueNextTurn}>
                {match.finished
                  ? '🏆 Xem Bục Vinh Danh →'
                  : `Chuyển lượt tiếp: ${match.players[match.currentPlayerIndex]?.avatar ?? ''} ${match.players[match.currentPlayerIndex]?.name ?? ''} →`}
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
