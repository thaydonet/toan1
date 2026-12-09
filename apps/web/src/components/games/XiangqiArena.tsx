import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  XIANGQI_PIECE_LABELS,
  analyzeXiangqiMove,
  applyXiangqiMove,
  createInitialXiangqiState,
  findXiangqiGeneral,
  formatXiangqiMove,
  getLegalXiangqiMoves,
  getXiangqiStatus,
  type XiangqiAnalysis,
  type XiangqiColor,
  type XiangqiCoord,
  type XiangqiDifficulty,
  type XiangqiMove,
  type XiangqiPiece,
  type XiangqiState,
} from '../../lib/games/xiangqi-engine';
import {
  GAMES_REWARDS_EVENT,
  awardGameReward,
  createDefaultRewardsState,
  getRankForPoints,
  readGamesRewards,
  type GamesRewardState,
} from '../../lib/games/rewards';
import './xiangqi-arena.css';

type ArenaMode = 'ai' | 'pvp';

interface TrailEntry {
  move: XiangqiMove;
  seq: number;
  captured: XiangqiPiece | null;
  color: XiangqiColor;
}

interface MoveLogEntry {
  notation: string;
  piece: XiangqiPiece;
  seq: number;
  captured: XiangqiPiece | null;
}

interface Snapshot {
  state: XiangqiState;
  capturedByR: XiangqiPiece[];
  capturedByB: XiangqiPiece[];
  lastMove: XiangqiMove | null;
  trails: TrailEntry[];
  moveLogLength: number;
}

interface AiReport {
  depth: number;
  nodes: number;
  timeMs: number;
  redScore: number;
}

type XqStyle = CSSProperties & {
  '--xq-dx'?: number;
  '--xq-dy'?: number;
  '--xq-trail-len'?: number;
};

const DIFFICULTIES: readonly {
  id: XiangqiDifficulty;
  label: string;
  hint: string;
  icon: string;
}[] = [
  { id: 'easy', label: 'Dễ', hint: '2 tầng · tập chơi', icon: '🌱' },
  { id: 'medium', label: 'Vừa', hint: '4 tầng · có quiescence', icon: '⚔️' },
  { id: 'hard', label: 'Khó', hint: '6 tầng · phản đòn sâu', icon: '🔥' },
  { id: 'master', label: 'Cao thủ', hint: '8 tầng · tính toán sâu', icon: '🐉' },
];

const COLS = 9;
const ROWS = 10;

function pieceValue(piece: XiangqiPiece | null): number {
  if (!piece) return 0;
  switch (piece.type) {
    case 'K':
      return 1000;
    case 'R':
      return 90;
    case 'C':
      return 45;
    case 'H':
      return 42;
    case 'A':
    case 'E':
      return 20;
    case 'P':
      return 10;
    default:
      return 0;
  }
}

function formatNodes(nodes: number): string {
  if (nodes >= 1_000_000) return `${(nodes / 1_000_000).toFixed(1)}M`;
  if (nodes >= 1_000) return `${Math.round(nodes / 1000)}k`;
  return String(nodes);
}

export function XiangqiArena() {
  const rawGradientId = useId();
  const trailGradId = `xq-trail-${rawGradientId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [mode, setMode] = useState<ArenaMode>('ai');
  const [difficulty, setDifficulty] = useState<XiangqiDifficulty>('medium');
  const [labelMode, setLabelMode] = useState<'han' | 'vi'>('han');
  const [flipped, setFlipped] = useState(false);

  const [state, setState] = useState<XiangqiState>(() => createInitialXiangqiState());
  const [selected, setSelected] = useState<XiangqiCoord | null>(null);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [moveLog, setMoveLog] = useState<MoveLogEntry[]>([]);
  const [capturedByR, setCapturedByR] = useState<XiangqiPiece[]>([]);
  const [capturedByB, setCapturedByB] = useState<XiangqiPiece[]>([]);
  const [lastMove, setLastMove] = useState<XiangqiMove | null>(null);
  const [trails, setTrails] = useState<TrailEntry[]>([]);
  const [lastMoveAnimSeq, setLastMoveAnimSeq] = useState(0);
  const [hintMove, setHintMove] = useState<XiangqiMove | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [aiReport, setAiReport] = useState<AiReport | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [rewards, setRewards] = useState<GamesRewardState>(() => createDefaultRewardsState());

  const rewardedRef = useRef(false);
  const aiTimerRef = useRef<number | null>(null);
  const trailSeqRef = useRef(0);
  const moveListRef = useRef<HTMLDivElement | null>(null);

  const status = useMemo(() => getXiangqiStatus(state), [state]);
  const finished = status === 'checkmate' || status === 'stalemate';
  const checkedGeneral = useMemo(
    () =>
      status === 'check' || status === 'checkmate'
        ? findXiangqiGeneral(state.board, state.turn)
        : null,
    [status, state],
  );
  const legalMoves = useMemo(
    () => (selected ? getLegalXiangqiMoves(state, selected.r, selected.c) : []),
    [state, selected],
  );

  const rank = getRankForPoints(rewards.points);

  useEffect(() => {
    setRewards(readGamesRewards());
    const sync = () => setRewards(readGamesRewards());
    window.addEventListener(GAMES_REWARDS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(GAMES_REWARDS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const el = moveListRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [moveLog.length]);

  const resetGame = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    rewardedRef.current = false;
    trailSeqRef.current = 0;
    setState(createInitialXiangqiState());
    setSelected(null);
    setHistory([]);
    setMoveLog([]);
    setCapturedByR([]);
    setCapturedByB([]);
    setLastMove(null);
    setTrails([]);
    setLastMoveAnimSeq(0);
    setHintMove(null);
    setAiThinking(false);
    setAiReport(null);
  }, []);

  const commitMove = useCallback(
    (move: XiangqiMove) => {
      const moving = state.board[move.from.r]?.[move.from.c];
      if (!moving) return;

      const target = state.board[move.to.r]?.[move.to.c] ?? null;
      const seq = trailSeqRef.current + 1;
      trailSeqRef.current = seq;

      const snapshot: Snapshot = {
        state,
        capturedByR,
        capturedByB,
        lastMove,
        trails,
        moveLogLength: moveLog.length,
      };
      const nextTrails = [
        ...trails.slice(-3),
        { move, seq, captured: target, color: moving.color } satisfies TrailEntry,
      ];
      const nextCapturedR =
        target && moving.color === 'r' ? [...capturedByR, target] : capturedByR;
      const nextCapturedB =
        target && moving.color === 'b' ? [...capturedByB, target] : capturedByB;

      const nextState = applyXiangqiMove(state, move);
      const notation = formatXiangqiMove(move, moving);

      setHistory((prev) => [...prev, snapshot]);
      setMoveLog((prev) => [...prev, { notation, piece: moving, seq, captured: target }]);
      setState(nextState);
      setSelected(null);
      setLastMove(move);
      setLastMoveAnimSeq(seq);
      setTrails(nextTrails);
      setCapturedByR(nextCapturedR);
      setCapturedByB(nextCapturedB);
      setHintMove(null);

      const nextStatus = getXiangqiStatus(nextState);
      if ((nextStatus === 'checkmate' || nextStatus === 'stalemate') && !rewardedRef.current) {
        rewardedRef.current = true;
        const winner: XiangqiColor = nextState.turn === 'r' ? 'b' : 'r';
        const playerWon = winner === 'r';
        const reward =
          mode === 'ai'
            ? awardGameReward({
                category: 'entertainment',
                gameId: 'xiangqi',
                points: playerWon
                  ? difficulty === 'master'
                    ? 230
                    : difficulty === 'hard'
                      ? 190
                      : difficulty === 'medium'
                        ? 140
                        : 95
                  : 30,
                coins: playerWon ? 45 : 8,
                stars: playerWon ? 5 : 1,
                won: playerWon,
              })
            : awardGameReward({
                category: 'entertainment',
                gameId: 'xiangqi',
                points: 85,
                coins: 22,
                stars: 3,
                won: true,
              });
        setRewards(reward.state);
        const badgeNote =
          reward.newlyUnlockedBadges.length > 0
            ? ` · Huy hiệu ${reward.newlyUnlockedBadges
                .map((badge) => `${badge.icon} ${badge.title}`)
                .join(', ')}`
            : '';
        setToast(
          `${
            mode === 'ai'
              ? playerWon
                ? '🏆 Bạn đã hạ máy!'
                : '🤖 Máy thắng ván này'
              : '🏆 Ván đấu kết thúc'
          } · +${reward.addedPoints} điểm, +${reward.addedCoins} xu, +${reward.addedStars} ⭐${badgeNote}`,
        );
      }
    },
    [state, capturedByR, capturedByB, lastMove, trails, moveLog.length, mode, difficulty],
  );

  useEffect(() => {
    if (mode !== 'ai' || state.turn !== 'b' || finished) return;

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const startedAt = performance.now();
      const analysis = analyzeXiangqiMove(state, difficulty);
      setAiThinking(false);
      setAiReport({
        depth: analysis.depth,
        nodes: analysis.nodes,
        timeMs: Math.round(performance.now() - startedAt),
        redScore: state.turn === 'r' ? analysis.score : -analysis.score,
      });
      if (analysis.move) commitMove(analysis.move);
    }, 260);
    aiTimerRef.current = timer;

    return () => {
      window.clearTimeout(timer);
      if (aiTimerRef.current === timer) aiTimerRef.current = null;
    };
  }, [mode, state, finished, difficulty, commitMove]);

  const handleCellClick = (r: number, c: number) => {
    if (aiThinking || finished) return;
    if (mode === 'ai' && state.turn === 'b') return;

    const clicked = state.board[r]?.[c];
    if (selected) {
      const match = legalMoves.find((move) => move.to.r === r && move.to.c === c);
      if (match) {
        commitMove(match);
        return;
      }
    }

    if (clicked && clicked.color === state.turn) {
      if (selected && selected.r === r && selected.c === c) {
        setSelected(null);
      } else {
        setSelected({ r, c });
      }
      setHintMove(null);
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (aiThinking || history.length === 0) return;
    const steps = mode === 'ai' && history.length >= 2 && state.turn === 'r' ? 2 : 1;
    const targetIndex = Math.max(0, history.length - steps);
    const snapshot = history[targetIndex];
    if (!snapshot) return;

    rewardedRef.current = false;
    setState(snapshot.state);
    setCapturedByR(snapshot.capturedByR);
    setCapturedByB(snapshot.capturedByB);
    setLastMove(snapshot.lastMove);
    setTrails(snapshot.trails);
    setLastMoveAnimSeq(0);
    setHistory(history.slice(0, targetIndex));
    setMoveLog(moveLog.slice(0, snapshot.moveLogLength));
    trailSeqRef.current = snapshot.trails[snapshot.trails.length - 1]?.seq ?? 0;
    setSelected(null);
    setHintMove(null);
    setAiReport(null);
  };

  const handleHint = () => {
    if (aiThinking || finished) return;
    const hintDifficulty: XiangqiDifficulty =
      difficulty === 'master' ? 'hard' : difficulty === 'easy' ? 'medium' : difficulty;
    const analysis: XiangqiAnalysis = analyzeXiangqiMove(state, hintDifficulty);
    if (!analysis.move) return;
    setHintMove(analysis.move);
    setSelected(analysis.move.from);
    const piece = state.board[analysis.move.from.r]?.[analysis.move.from.c];
    if (piece) {
      setToast(`💡 Gợi ý: ${formatXiangqiMove(analysis.move, piece)}`);
    }
  };

  const switchMode = (next: ArenaMode) => {
    if (next === mode) return;
    setMode(next);
    resetGame();
  };

  const switchDifficulty = (next: XiangqiDifficulty) => {
    if (next === difficulty) return;
    setDifficulty(next);
    resetGame();
  };

  const displayRows = useMemo(
    () => (flipped ? Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i) : Array.from({ length: ROWS }, (_, i) => i)),
    [flipped],
  );
  const displayCols = useMemo(
    () => (flipped ? Array.from({ length: COLS }, (_, i) => COLS - 1 - i) : Array.from({ length: COLS }, (_, i) => i)),
    [flipped],
  );

  const trailGeometry = useMemo(
    () =>
      trails
        .map((entry, index) => {
          const fromR = flipped ? ROWS - 1 - entry.move.from.r : entry.move.from.r;
          const fromC = flipped ? COLS - 1 - entry.move.from.c : entry.move.from.c;
          const toR = flipped ? ROWS - 1 - entry.move.to.r : entry.move.to.r;
          const toC = flipped ? COLS - 1 - entry.move.to.c : entry.move.to.c;

          const x1 = 5 + fromC * 10;
          const y1 = 5 + fromR * 10;
          const x2 = 5 + toC * 10;
          const y2 = 5 + toR * 10;
          const dx = x2 - x1;
          const dy = y2 - y1;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.1) return null;

          const ux = dx / dist;
          const uy = dy / dist;
          const trim = 2.9;
          const headLength = 2.7;
          const headHalf = 1.6;
          const tipX = x2 - ux * trim;
          const tipY = y2 - uy * trim;
          const baseX = x2 - ux * (trim + headLength);
          const baseY = y2 - uy * (trim + headLength);
          const lineX = x2 - ux * (trim + headLength - 0.7);
          const lineY = y2 - uy * (trim + headLength - 0.7);
          const shaftLen = Math.hypot(lineX - x1, lineY - y1);

          return {
            key: entry.seq,
            color: entry.color,
            captured: Boolean(entry.captured),
            isNewest: index === trails.length - 1,
            opacity: 0.24 + ((index + 1) / trails.length) * 0.62,
            x1,
            y1,
            lineX,
            lineY,
            shaftLen,
            headPoints: `${tipX},${tipY} ${baseX - uy * headHalf},${baseY + ux * headHalf} ${baseX + uy * headHalf},${baseY - ux * headHalf}`,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
    [trails, flipped],
  );

  const redEvalShare = aiReport
    ? 100 / (1 + Math.exp(-aiReport.redScore / 420))
    : 50;

  const lastEntry = moveLog.length > 0 ? moveLog[moveLog.length - 1] : null;

  return (
    <div className="xq-arena">
      <div className="xq-hud">
        <div className="xq-hud__rank">
          <span className="xq-hud__rank-icon" aria-hidden="true">
            {rank.icon}
          </span>
          <div>
            <div className="xq-hud__rank-label">{rank.label}</div>
            <div className="xq-hud__rank-points">{rewards.points} điểm tích lũy</div>
          </div>
        </div>
        <div className="xq-hud__pills">
          <span className="xq-hud__pill">⭐ {rewards.stars}</span>
          <span className="xq-hud__pill">🪙 {rewards.coins} xu</span>
          <span className="xq-hud__pill">🏅 {rewards.entertainmentWins} thắng</span>
          <a className="xq-hud__link" href="/games/">
            ← Kho game
          </a>
        </div>
      </div>

      <div className="xq-toolbar">
        <div className="xq-toolbar__group" role="group" aria-label="Chế độ chơi">
          <button
            type="button"
            className={`xq-chip ${mode === 'ai' ? 'is-active' : ''}`}
            onClick={() => switchMode('ai')}
          >
            🤖 Đấu với máy
          </button>
          <button
            type="button"
            className={`xq-chip ${mode === 'pvp' ? 'is-active' : ''}`}
            onClick={() => switchMode('pvp')}
          >
            👥 2 người
          </button>
        </div>

        {mode === 'ai' && (
          <div className="xq-toolbar__group" role="group" aria-label="Độ khó">
            {DIFFICULTIES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`xq-chip xq-chip--difficulty ${difficulty === item.id ? 'is-active' : ''}`}
                onClick={() => switchDifficulty(item.id)}
                title={item.hint}
              >
                <span aria-hidden="true">{item.icon}</span> {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="xq-toolbar__group xq-toolbar__group--end">
          <button
            type="button"
            className="xq-chip"
            onClick={() => setLabelMode((prev) => (prev === 'han' ? 'vi' : 'han'))}
          >
            {labelMode === 'han' ? '漢 → Việt' : 'Việt → 漢'}
          </button>
          <button type="button" className="xq-chip" onClick={() => setFlipped((prev) => !prev)}>
            🔄 Xoay bàn
          </button>
          <button
            type="button"
            className="xq-chip"
            onClick={handleHint}
            disabled={aiThinking || finished || (mode === 'ai' && state.turn === 'b')}
          >
            💡 Gợi ý
          </button>
          <button
            type="button"
            className="xq-chip"
            onClick={handleUndo}
            disabled={aiThinking || history.length === 0}
          >
            ↩ Đi lại
          </button>
          <button type="button" className="xq-newgame" onClick={resetGame}>
            Ván mới
          </button>
        </div>
      </div>

      <div className="xq-layout">
        <div className="xq-board-card">
          <div className="xq-board-frame">
            <div className="xq-board-stage">
              <svg className="xq-grid" viewBox="0 0 90 100" aria-hidden="true">
                <defs>
                  <linearGradient id={`${trailGradId}-river`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(59, 130, 246, 0.03)" />
                    <stop offset="50%" stopColor="rgba(14, 116, 144, 0.16)" />
                    <stop offset="100%" stopColor="rgba(59, 130, 246, 0.03)" />
                  </linearGradient>
                </defs>

                <rect x="0" y="0" width="90" height="100" fill="transparent" />
                <rect x="5" y="45" width="80" height="10" fill={`url(#${trailGradId}-river)`} />

                {Array.from({ length: ROWS }, (_, row) => (
                  <line
                    key={`h-${row}`}
                    x1={5}
                    y1={5 + row * 10}
                    x2={85}
                    y2={5 + row * 10}
                    className="xq-grid__line"
                  />
                ))}

                {Array.from({ length: COLS }, (_, col) => {
                  const x = 5 + col * 10;
                  if (col === 0 || col === COLS - 1) {
                    return (
                      <line
                        key={`v-${col}`}
                        x1={x}
                        y1={5}
                        x2={x}
                        y2={95}
                        className="xq-grid__line"
                      />
                    );
                  }
                  return (
                    <g key={`v-${col}`}>
                      <line x1={x} y1={5} x2={x} y2={45} className="xq-grid__line" />
                      <line x1={x} y1={55} x2={x} y2={95} className="xq-grid__line" />
                    </g>
                  );
                })}

                <g className="xq-grid__palace">
                  <line x1={35} y1={5} x2={55} y2={25} />
                  <line x1={55} y1={5} x2={35} y2={25} />
                  <line x1={35} y1={75} x2={55} y2={95} />
                  <line x1={55} y1={75} x2={35} y2={95} />
                </g>

                {[2, 7].map((row) =>
                  [1, 7].map((col) => {
                    const x = 5 + col * 10;
                    const y = 5 + row * 10;
                    return (
                      <g key={`cannon-mark-${row}-${col}`} className="xq-grid__marks">
                        {x > 5 && (
                          <>
                            <path d={`M${x - 2.1} ${y - 0.9} H${x - 0.95}`} />
                            <path d={`M${x - 0.9} ${y - 2.1} V${y - 0.95}`} />
                            <path d={`M${x - 2.1} ${y + 0.9} H${x - 0.95}`} />
                            <path d={`M${x - 0.9} ${y + 2.1} V${y + 0.95}`} />
                          </>
                        )}
                        {x < 85 && (
                          <>
                            <path d={`M${x + 2.1} ${y - 0.9} H${x + 0.95}`} />
                            <path d={`M${x + 0.9} ${y - 2.1} V${y - 0.95}`} />
                            <path d={`M${x + 2.1} ${y + 0.9} H${x + 0.95}`} />
                            <path d={`M${x + 0.9} ${y + 2.1} V${y + 0.95}`} />
                          </>
                        )}
                      </g>
                    );
                  }),
                )}

                {[3, 6].map((row) =>
                  [0, 2, 4, 6, 8].map((col) => {
                    const x = 5 + col * 10;
                    const y = 5 + row * 10;
                    return (
                      <g key={`pawn-mark-${row}-${col}`} className="xq-grid__marks">
                        {x > 5 && (
                          <>
                            <path d={`M${x - 2.1} ${y - 0.9} H${x - 0.95}`} />
                            <path d={`M${x - 0.9} ${y - 2.1} V${y - 0.95}`} />
                            <path d={`M${x - 2.1} ${y + 0.9} H${x - 0.95}`} />
                            <path d={`M${x - 0.9} ${y + 2.1} V${y + 0.95}`} />
                          </>
                        )}
                        {x < 85 && (
                          <>
                            <path d={`M${x + 2.1} ${y - 0.9} H${x + 0.95}`} />
                            <path d={`M${x + 0.9} ${y - 2.1} V${y - 0.95}`} />
                            <path d={`M${x + 2.1} ${y + 0.9} H${x + 0.95}`} />
                            <path d={`M${x + 0.9} ${y + 2.1} V${y + 0.95}`} />
                          </>
                        )}
                      </g>
                    );
                  }),
                )}

                <text x={25} y={51.8} className="xq-grid__river-text">
                  楚 河
                </text>
                <text x={65} y={51.8} className="xq-grid__river-text">
                  漢 界
                </text>

                {Array.from({ length: COLS }, (_, col) => (
                  <text
                    key={`file-${col}`}
                    x={5 + col * 10}
                    y={2.9}
                    className="xq-grid__coord"
                  >
                    {col + 1}
                  </text>
                ))}
              </svg>

              <svg className="xq-trails" viewBox="0 0 90 100" aria-hidden="true">
                <defs>
                  <linearGradient
                    id={trailGradId}
                    gradientUnits="userSpaceOnUse"
                    x1="0"
                    y1="0"
                    x2="90"
                    y2="100"
                  >
                    <stop offset="0%" stopColor="rgba(251, 191, 36, 0.85)" />
                    <stop offset="100%" stopColor="rgba(217, 119, 6, 0.96)" />
                  </linearGradient>
                </defs>
                {trailGeometry.map((trail) => (
                  <g key={trail.key} opacity={trail.opacity}>
                    <circle cx={trail.x1} cy={trail.y1} r="1.7" className="xq-trail-origin" />
                    <line
                      x1={trail.x1}
                      y1={trail.y1}
                      x2={trail.lineX}
                      y2={trail.lineY}
                      className={`xq-trail-line ${trail.isNewest ? 'is-animated' : ''}`}
                      stroke={trail.captured ? 'rgba(220, 38, 38, 0.9)' : `url(#${trailGradId})`}
                      style={{ '--xq-trail-len': trail.shaftLen } as XqStyle}
                    />
                    <polygon
                      points={trail.headPoints}
                      className={`xq-trail-head ${trail.isNewest ? 'is-animated' : ''}`}
                      fill={trail.captured ? 'rgba(220, 38, 38, 0.92)' : 'rgba(217, 119, 6, 0.95)'}
                    />
                  </g>
                ))}
              </svg>

              <div className="xq-cells" role="grid" aria-label="Bàn Cờ Tướng 9×10">
                {displayRows.map((r) =>
                  displayCols.map((c) => {
                    const piece = state.board[r]?.[c] ?? null;
                    const labelInfo = piece ? XIANGQI_PIECE_LABELS[piece.color][piece.type] : null;
                    const isSelected = selected?.r === r && selected?.c === c;
                    const isLegal = legalMoves.some((move) => move.to.r === r && move.to.c === c);
                    const isLastFrom = lastMove?.from.r === r && lastMove?.from.c === c;
                    const isLastTo = lastMove?.to.r === r && lastMove?.to.c === c;
                    const isChecked = checkedGeneral?.r === r && checkedGeneral?.c === c;
                    const isHintFrom = hintMove?.from.r === r && hintMove?.from.c === c;
                    const isHintTo = hintMove?.to.r === r && hintMove?.to.c === c;
                    const isArrived = isLastTo && lastMoveAnimSeq > 0 && lastMove !== null;

                    let pieceStyle: XqStyle | undefined;
                    if (isArrived && lastMove) {
                      const fromC = flipped ? COLS - 1 - lastMove.from.c : lastMove.from.c;
                      const fromR = flipped ? ROWS - 1 - lastMove.from.r : lastMove.from.r;
                      const toC = flipped ? COLS - 1 - lastMove.to.c : lastMove.to.c;
                      const toR = flipped ? ROWS - 1 - lastMove.to.r : lastMove.to.r;
                      pieceStyle = { '--xq-dx': fromC - toC, '--xq-dy': fromR - toR };
                    }

                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        className={[
                          'xq-cell',
                          isSelected ? 'is-selected' : '',
                          isLastFrom ? 'is-last-from' : '',
                          isLastTo ? 'is-last-to' : '',
                          isChecked ? 'is-check' : '',
                          isHintFrom ? 'is-hint-from' : '',
                          isHintTo ? 'is-hint-to' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => handleCellClick(r, c)}
                        aria-label={`Giao điểm hàng ${r + 1}, cột ${c + 1}${
                          labelInfo ? ` · ${labelInfo.vi}` : ''
                        }`}
                      >
                        {piece && labelInfo && (
                          <span
                            key={isArrived ? `arrived-${lastMoveAnimSeq}` : 'static'}
                            className={[
                              'xq-piece',
                              piece.color === 'r' ? 'is-red' : 'is-black',
                              labelMode === 'vi' ? 'xq-piece--vi' : '',
                              isSelected ? 'is-selected' : '',
                              isArrived ? 'is-arrived' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            style={pieceStyle}
                          >
                            {labelMode === 'han' ? labelInfo.han : labelInfo.vi}
                          </span>
                        )}
                        {isLegal && !piece && <span className="xq-legal-dot" />}
                        {isLegal && piece && <span className="xq-capture-ring" />}
                      </button>
                    );
                  }),
                )}
              </div>
            </div>
          </div>

          <div
            className={[
              'xq-status',
              finished ? 'is-win' : status === 'check' ? 'is-warn' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div className="xq-status__main">
              {finished ? (
                <span>
                  🏆 {state.turn === 'r' ? 'Đen' : 'Đỏ'} thắng ·{' '}
                  {status === 'checkmate' ? 'chiếu hết' : 'đối phương hết nước đi'}
                </span>
              ) : aiThinking ? (
                <span>
                  <span className="xq-spinner" aria-hidden="true" /> Máy đang tính nước đi…
                </span>
              ) : status === 'check' ? (
                <span>⚠️ Chiếu Tướng! Lượt {state.turn === 'r' ? 'Đỏ' : 'Đen'}</span>
              ) : (
                <span>
                  {state.turn === 'r' ? '🔴 Lượt quân Đỏ' : '⚫ Lượt quân Đen'}
                  {mode === 'ai' && state.turn === 'r' ? ' · Bạn đi trước' : ''}
                </span>
              )}
            </div>
            <div className="xq-status__meta">
              <span>Nước #{state.moveCount}</span>
              {lastEntry && <span className="xq-status__last">{lastEntry.notation}</span>}
            </div>
          </div>

          {toast && (
            <div className="xq-toast" role="status">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast(null)} aria-label="Đóng thông báo">
                ×
              </button>
            </div>
          )}

          <div className="xq-captured">
            <div className="xq-captured__side">
              <span className="xq-captured__label is-red">Đỏ đã ăn</span>
              <div className="xq-captured__chips">
                {capturedByR.length === 0 ? (
                  <span className="xq-muted">—</span>
                ) : (
                  capturedByR.map((piece, index) => (
                    <span
                      key={`${piece.type}-${index}`}
                      className={`xq-capture-chip ${piece.color === 'r' ? 'is-red' : 'is-black'}`}
                      title={`${XIANGQI_PIECE_LABELS[piece.color][piece.type].vi} (+${pieceValue(piece)})`}
                    >
                      {XIANGQI_PIECE_LABELS[piece.color][piece.type].han}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="xq-captured__side">
              <span className="xq-captured__label is-black">Đen đã ăn</span>
              <div className="xq-captured__chips">
                {capturedByB.length === 0 ? (
                  <span className="xq-muted">—</span>
                ) : (
                  capturedByB.map((piece, index) => (
                    <span
                      key={`${piece.type}-${index}`}
                      className={`xq-capture-chip ${piece.color === 'r' ? 'is-red' : 'is-black'}`}
                      title={`${XIANGQI_PIECE_LABELS[piece.color][piece.type].vi} (+${pieceValue(piece)})`}
                    >
                      {XIANGQI_PIECE_LABELS[piece.color][piece.type].han}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <aside className="xq-side">
          {mode === 'ai' && (
            <section className="xq-panel xq-panel--ai">
              <h2 className="xq-panel__title">🧠 Máy tính nước đi</h2>
              <div className="xq-ai-level">
                <span className="xq-ai-level__icon" aria-hidden="true">
                  {DIFFICULTIES.find((item) => item.id === difficulty)?.icon}
                </span>
                <div>
                  <div className="xq-ai-level__name">
                    {DIFFICULTIES.find((item) => item.id === difficulty)?.label}
                  </div>
                  <div className="xq-ai-level__hint">
                    {DIFFICULTIES.find((item) => item.id === difficulty)?.hint}
                  </div>
                </div>
              </div>

              <div className="xq-eval">
                <div className="xq-eval__labels">
                  <span className="is-red">Đỏ {aiReport ? Math.round(redEvalShare) : 50}%</span>
                  <span className="is-black">Đen {aiReport ? 100 - Math.round(redEvalShare) : 50}%</span>
                </div>
                <div className="xq-eval__track" aria-hidden="true">
                  <span className="xq-eval__red" style={{ width: `${redEvalShare}%` }} />
                </div>
              </div>

              <dl className="xq-ai-stats">
                <div>
                  <dt>Độ sâu</dt>
                  <dd>{aiReport ? `${aiReport.depth} tầng` : '—'}</dd>
                </div>
                <div>
                  <dt>Nút duyệt</dt>
                  <dd>{aiReport ? formatNodes(aiReport.nodes) : '—'}</dd>
                </div>
                <div>
                  <dt>Thời gian</dt>
                  <dd>{aiReport ? `${aiReport.timeMs} ms` : '—'}</dd>
                </div>
              </dl>
              <p className="xq-panel__note">
                Alpha-beta + bảng chuyển vị + tìm kiếm yên tĩnh, tự mở rộng khi bị chiếu. Càng lên
                cấp, máy nhìn càng nhiều nước phản đòn.
              </p>
            </section>
          )}

          <section className="xq-panel">
            <h2 className="xq-panel__title">📜 Biên bản ván đấu</h2>
            <div className="xq-move-list" ref={moveListRef}>
              {moveLog.length === 0 ? (
                <p className="xq-muted">Chưa có nước đi nào. Đỏ đi trước.</p>
              ) : (
                <ol>
                  {moveLog.map((entry, index) => (
                    <li
                      key={entry.seq}
                      className={[
                        entry.piece.color === 'r' ? 'is-red' : 'is-black',
                        index === moveLog.length - 1 ? 'is-latest' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <span className="xq-move-seq">{entry.seq}.</span>
                      <span
                        className={`xq-move-dot ${entry.piece.color === 'r' ? 'is-red' : 'is-black'}`}
                        aria-hidden="true"
                      />
                      <span className="xq-move-text">
                        {entry.notation}
                        {entry.captured && (
                          <span className="xq-move-capture">
                            ăn {XIANGQI_PIECE_LABELS[entry.captured.color][entry.captured.type].vi}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>

          <section className="xq-panel xq-panel--rules">
            <h2 className="xq-panel__title">🏮 Luật chơi nhanh</h2>
            <ul>
              <li>
                <strong>Tướng</strong> đi 1 ô trong cung, không được để hai Tướng lộ mặt.
              </li>
              <li>
                <strong>Sĩ / Tượng</strong> giữ cung và không qua sông; Tượng bị cản mắt.
              </li>
              <li>
                <strong>Mã</strong> đi chữ L, bị cản chân; <strong>Pháo</strong> cần 1 quân làm ngòi.
              </li>
              <li>
                <strong>Tốt</strong> qua sông được đi ngang; hết nước hợp lệ là thua.
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
