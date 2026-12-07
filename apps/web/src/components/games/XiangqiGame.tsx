import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  XIANGQI_PIECE_LABELS,
  applyXiangqiMove,
  createInitialXiangqiState,
  getLegalXiangqiMoves,
  getXiangqiAiMove,
  getXiangqiStatus,
  type XiangqiCoord,
  type XiangqiDifficulty,
  type XiangqiMove,
  type XiangqiPiece,
  type XiangqiState,
} from '../../lib/games/xiangqi-engine';
import type { RewardAwardInput } from '../../lib/games/rewards';

interface XiangqiGameProps {
  onReward: (input: RewardAwardInput) => void;
}

interface XiangqiSnapshot {
  state: XiangqiState;
  capturedByR: XiangqiPiece[];
  capturedByB: XiangqiPiece[];
}

export function XiangqiGame({ onReward }: XiangqiGameProps) {
  const [mode, setMode] = useState<'ai' | 'pvp'>('ai');
  const [difficulty, setDifficulty] = useState<XiangqiDifficulty>('medium');
  const [labelMode, setLabelMode] = useState<'han' | 'vi'>('han');

  const [state, setState] = useState<XiangqiState>(() => createInitialXiangqiState());
  const [selected, setSelected] = useState<XiangqiCoord | null>(null);
  const [history, setHistory] = useState<XiangqiSnapshot[]>([]);
  const [capturedByR, setCapturedByR] = useState<XiangqiPiece[]>([]);
  const [capturedByB, setCapturedByB] = useState<XiangqiPiece[]>([]);
  const [aiThinking, setAiThinking] = useState(false);

  const rewardedRef = useRef(false);
  const aiTimerRef = useRef<number | null>(null);

  const status = useMemo(() => getXiangqiStatus(state), [state]);
  const legalMoves = useMemo(() => {
    if (!selected) return [];
    return getLegalXiangqiMoves(state, selected.r, selected.c);
  }, [state, selected]);

  useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
      }
    };
  }, []);

  const resetGame = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    rewardedRef.current = false;
    setState(createInitialXiangqiState());
    setSelected(null);
    setHistory([]);
    setCapturedByR([]);
    setCapturedByB([]);
    setAiThinking(false);
  }, []);

  const commitMove = useCallback(
    (move: XiangqiMove) => {
      const moving = state.board[move.from.r]?.[move.from.c];
      if (!moving) return;
      const target = state.board[move.to.r]?.[move.to.c] ?? null;

      const nextR = target && moving.color === 'r' ? [...capturedByR, target] : capturedByR;
      const nextB = target && moving.color === 'b' ? [...capturedByB, target] : capturedByB;

      setHistory((prev) => [...prev, { state, capturedByR, capturedByB }]);
      const nextState = applyXiangqiMove(state, move);
      setState(nextState);
      setSelected(null);
      setCapturedByR(nextR);
      setCapturedByB(nextB);

      const nextStatus = getXiangqiStatus(nextState);
      if ((nextStatus === 'checkmate' || nextStatus === 'stalemate') && !rewardedRef.current) {
        rewardedRef.current = true;
        const redWon = nextState.turn === 'b';
        if (mode === 'ai') {
          const pts = redWon
            ? difficulty === 'hard'
              ? 190
              : difficulty === 'medium'
                ? 140
                : 95
            : 30;
          onReward({
            category: 'entertainment',
            gameId: 'xiangqi',
            points: pts,
            coins: Math.round(pts / 4),
            stars: redWon ? 5 : 1,
            won: redWon,
          });
        } else {
          onReward({
            category: 'entertainment',
            gameId: 'xiangqi',
            points: 85,
            coins: 22,
            stars: 3,
            won: true,
          });
        }
      }
    },
    [state, capturedByR, capturedByB, mode, difficulty, onReward],
  );

  useEffect(() => {
    if (mode !== 'ai' || state.turn !== 'b' || status === 'checkmate' || status === 'stalemate') {
      return;
    }
    setAiThinking(true);
    aiTimerRef.current = window.setTimeout(() => {
      const move = getXiangqiAiMove(state, difficulty);
      setAiThinking(false);
      if (move) {
        commitMove(move);
      }
    }, 240);

    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [mode, state, status, difficulty, commitMove]);

  const handleCellClick = (r: number, c: number) => {
    if (aiThinking || status === 'checkmate' || status === 'stalemate') return;
    if (mode === 'ai' && state.turn === 'b') return;

    const clicked = state.board[r]?.[c];
    if (selected) {
      const match = legalMoves.find((m) => m.to.r === r && m.to.c === c);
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
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (aiThinking || history.length === 0) return;
    const steps = mode === 'ai' && history.length >= 2 && state.turn === 'r' ? 2 : 1;
    const idx = history.length - steps;
    const snap = history[idx];
    if (!snap) return;
    rewardedRef.current = false;
    setState(snap.state);
    setCapturedByR(snap.capturedByR);
    setCapturedByB(snap.capturedByB);
    setHistory(history.slice(0, idx));
    setSelected(null);
  };

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div>
          <h3 className="m-0 text-lg font-extrabold">🏮 Cờ Tướng (Xiangqi 9×10)</h3>
          <p className="m-0 text-xs text-muted">
            Chuẩn luật: cản Mã, cản Tượng, Pháo nhảy 1 quân, Tốt qua sông đi ngang &amp; chống Lộ
            mặt Tướng.
          </p>
        </div>
        <div className="game-toolbar__controls">
          <button
            type="button"
            className={`game-chip-btn ${mode === 'ai' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('ai');
              resetGame();
            }}
          >
            🤖 Đấu với Máy
          </button>
          <button
            type="button"
            className={`game-chip-btn ${mode === 'pvp' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('pvp');
              resetGame();
            }}
          >
            👥 2 Người
          </button>

          {mode === 'ai' &&
            (['easy', 'medium', 'hard'] as const).map((d) => (
              <button
                key={d}
                type="button"
                className={`game-chip-btn ${difficulty === d ? 'is-active' : ''}`}
                onClick={() => {
                  setDifficulty(d);
                  resetGame();
                }}
              >
                {d === 'easy' ? 'Dễ' : d === 'medium' ? 'Vừa' : 'Khó'}
              </button>
            ))}

          <button
            type="button"
            className="game-chip-btn"
            onClick={() => setLabelMode((prev) => (prev === 'han' ? 'vi' : 'han'))}
          >
            {labelMode === 'han' ? '漢 → Chữ Việt' : 'Việt → Chữ Hán'}
          </button>
          <button
            type="button"
            className="game-chip-btn"
            disabled={history.length === 0 || aiThinking}
            onClick={handleUndo}
          >
            ↩ Đi lại
          </button>
          <button type="button" className="btn btn-primary" onClick={resetGame}>
            Ván mới
          </button>
        </div>
      </div>

      <div className="p-4">
        <div
          className={`game-status-banner mb-3 ${
            status === 'checkmate' || status === 'stalemate'
              ? 'is-win'
              : status === 'check'
                ? 'is-warn'
                : ''
          }`}
        >
          <span>
            {status === 'checkmate' || status === 'stalemate'
              ? `🏆 Quân ${state.turn === 'r' ? 'Đen' : 'Đỏ'} chiến thắng!`
              : aiThinking
                ? '🤖 Máy (Đen) đang tính nước...'
                : status === 'check'
                  ? `⚠️ Chiếu Tướng! Lượt quân ${state.turn === 'r' ? 'Đỏ' : 'Đen'}`
                  : `Lượt đi: ${state.turn === 'r' ? 'Quân Đỏ (Bạn đi trước)' : 'Quân Đen'}`}
          </span>
          <span className="text-xs text-muted">Hiệp #{state.moveCount}</span>
        </div>

        <div className="xiangqi-board-wrap">
          <div className="xiangqi-grid-stage">
            <svg className="xiangqi-svg" viewBox="0 0 90 100" aria-hidden="true">
              {/* Horizontal lines */}
              {Array.from({ length: 10 }, (_, r) => (
                <line
                  key={`h-${r}`}
                  x1={5}
                  y1={5 + r * 10}
                  x2={85}
                  y2={5 + r * 10}
                  stroke="#5c2d0c"
                  strokeWidth="0.45"
                />
              ))}
              {/* Vertical lines (split at river except edges) */}
              {Array.from({ length: 9 }, (_, c) => {
                const x = 5 + c * 10;
                if (c === 0 || c === 8) {
                  return (
                    <line
                      key={`v-${c}`}
                      x1={x}
                      y1={5}
                      x2={x}
                      y2={95}
                      stroke="#5c2d0c"
                      strokeWidth="0.45"
                    />
                  );
                }
                return (
                  <g key={`v-${c}`}>
                    <line x1={x} y1={5} x2={x} y2={45} stroke="#5c2d0c" strokeWidth="0.45" />
                    <line x1={x} y1={55} x2={x} y2={95} stroke="#5c2d0c" strokeWidth="0.45" />
                  </g>
                );
              })}
              {/* Palaces diagonals */}
              <line x1={35} y1={5} x2={55} y2={25} stroke="#5c2d0c" strokeWidth="0.45" />
              <line x1={55} y1={5} x2={35} y2={25} stroke="#5c2d0c" strokeWidth="0.45" />
              <line x1={35} y1={75} x2={55} y2={95} stroke="#5c2d0c" strokeWidth="0.45" />
              <line x1={55} y1={75} x2={35} y2={95} stroke="#5c2d0c" strokeWidth="0.45" />
              {/* River label */}
              <text
                x={26}
                y={51.5}
                textAnchor="middle"
                fill="#78350f"
                fontSize="4.2"
                fontWeight="700"
              >
                楚河 · SỞ HÀ
              </text>
              <text
                x={64}
                y={51.5}
                textAnchor="middle"
                fill="#78350f"
                fontSize="4.2"
                fontWeight="700"
              >
                漢界 · HÁN GIỚI
              </text>
            </svg>

            <div className="xiangqi-cells" role="grid" aria-label="Bàn Cờ Tướng 9x10">
              {state.board.map((row, r) =>
                row.map((piece, c) => {
                  const isSelected = selected?.r === r && selected?.c === c;
                  const isLegal = legalMoves.some((m) => m.to.r === r && m.to.c === c);
                  const labelInfo = piece ? XIANGQI_PIECE_LABELS[piece.color][piece.type] : null;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      className="xiangqi-cell"
                      onClick={() => handleCellClick(r, c)}
                      aria-label={`Giao điểm ${r + 1},${c + 1}${labelInfo ? ` ${labelInfo.vi}` : ''}`}
                    >
                      {piece && labelInfo && (
                        <span
                          className={`xiangqi-piece ${piece.color === 'r' ? 'is-red' : 'is-black'} ${
                            labelMode === 'vi' ? 'xiangqi-piece--vi' : ''
                          } ${isSelected ? 'is-selected' : ''}`}
                        >
                          {labelMode === 'han' ? labelInfo.han : labelInfo.vi}
                        </span>
                      )}
                      {isLegal && !piece && <span className="xiangqi-legal-dot" />}
                      {isLegal && piece && <span className="xiangqi-capture-ring" />}
                    </button>
                  );
                }),
              )}
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs font-bold text-muted">
          <span>
            Đỏ ăn ({capturedByR.length}):{' '}
            {capturedByR.map((p) => XIANGQI_PIECE_LABELS[p.color][p.type].vi).join(', ') || '—'}
          </span>
          <span>
            Đen ăn ({capturedByB.length}):{' '}
            {capturedByB.map((p) => XIANGQI_PIECE_LABELS[p.color][p.type].vi).join(', ') || '—'}
          </span>
        </div>
      </div>
    </div>
  );
}
