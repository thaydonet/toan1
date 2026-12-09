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
  CHESS_PIECE_NAMES_VI,
  CHESS_UNICODE,
  applyChessMove,
  createInitialChessState,
  findKing,
  formatChessMove,
  getChessAiMove,
  getChessStatus,
  getLegalChessMoves,
  type ChessCoord,
  type ChessDifficulty,
  type ChessMove,
  type ChessPiece,
  type ChessState,
} from '../../lib/games/chess-engine';
import type { RewardAwardInput } from '../../lib/games/rewards';

interface ChessGameProps {
  onReward: (input: RewardAwardInput) => void;
}

interface ChessSnapshot {
  state: ChessState;
  notation: string;
  lastMove: ChessMove | null;
  capturedByW: ChessPiece[];
  capturedByB: ChessPiece[];
}

type ChessPieceStyle = CSSProperties & {
  '--chess-dx'?: number;
  '--chess-dy'?: number;
};

type ChessTrailLineStyle = CSSProperties & {
  '--trail-len'?: number;
};

export function ChessGame({ onReward }: ChessGameProps) {
  const trailGradId = useId();
  const [mode, setMode] = useState<'ai' | 'pvp'>('ai');
  const [difficulty, setDifficulty] = useState<ChessDifficulty>('medium');
  const [flipped, setFlipped] = useState(false);

  const [state, setState] = useState<ChessState>(() => createInitialChessState());
  const [selected, setSelected] = useState<ChessCoord | null>(null);
  const [lastMove, setLastMove] = useState<ChessMove | null>(null);
  const [lastMoveAnimSeq, setLastMoveAnimSeq] = useState(0);
  const [history, setHistory] = useState<ChessSnapshot[]>([]);
  const [capturedByW, setCapturedByW] = useState<ChessPiece[]>([]);
  const [capturedByB, setCapturedByB] = useState<ChessPiece[]>([]);
  const [pendingPromo, setPendingPromo] = useState<{
    from: ChessCoord;
    to: ChessCoord;
  } | null>(null);
  const [aiThinking, setAiThinking] = useState(false);

  const rewardedRef = useRef(false);
  const aiTimerRef = useRef<number | null>(null);

  const status = useMemo(() => getChessStatus(state), [state]);
  const checkedKing = useMemo(
    () => (status === 'check' || status === 'checkmate' ? findKing(state.board, state.turn) : null),
    [status, state],
  );

  const legalMovesForSelected = useMemo(() => {
    if (!selected) return [];
    return getLegalChessMoves(state, selected.r, selected.c);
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
    setState(createInitialChessState());
    setSelected(null);
    setLastMove(null);
    setLastMoveAnimSeq(0);
    setHistory([]);
    setCapturedByW([]);
    setCapturedByB([]);
    setPendingPromo(null);
    setAiThinking(false);
  }, []);

  const commitMove = useCallback(
    (move: ChessMove) => {
      const movingPiece = state.board[move.from.r]?.[move.from.c];
      if (!movingPiece) return;

      let captured = state.board[move.to.r]?.[move.to.c] ?? null;
      if (move.isEnPassant) {
        captured = state.board[move.from.r]?.[move.to.c] ?? null;
      }

      const nextCapturedW =
        captured && movingPiece.color === 'w' ? [...capturedByW, captured] : capturedByW;
      const nextCapturedB =
        captured && movingPiece.color === 'b' ? [...capturedByB, captured] : capturedByB;

      const snapshot: ChessSnapshot = {
        state,
        notation: formatChessMove(move, movingPiece.type),
        lastMove,
        capturedByW,
        capturedByB,
      };

      const nextState = applyChessMove(state, move);
      setHistory((prev) => [...prev, snapshot]);
      setState(nextState);
      setSelected(null);
      setLastMove(move);
      setLastMoveAnimSeq((seq) => seq + 1);
      setCapturedByW(nextCapturedW);
      setCapturedByB(nextCapturedB);

      const nextStatus = getChessStatus(nextState);
      if ((nextStatus === 'checkmate' || nextStatus === 'stalemate') && !rewardedRef.current) {
        rewardedRef.current = true;
        const whiteWon = nextStatus === 'checkmate' && nextState.turn === 'b';
        if (mode === 'ai') {
          const pts = whiteWon
            ? difficulty === 'hard'
              ? 180
              : difficulty === 'medium'
                ? 130
                : 90
            : 30;
          onReward({
            category: 'entertainment',
            gameId: 'chess',
            points: pts,
            coins: Math.round(pts / 4),
            stars: whiteWon ? 5 : 1,
            won: whiteWon,
          });
        } else {
          onReward({
            category: 'entertainment',
            gameId: 'chess',
            points: 80,
            coins: 20,
            stars: 3,
            won: nextStatus === 'checkmate',
          });
        }
      }
    },
    [state, lastMove, capturedByW, capturedByB, mode, difficulty, onReward],
  );

  useEffect(() => {
    if (mode !== 'ai' || state.turn !== 'b' || status === 'checkmate' || status === 'stalemate') {
      return;
    }
    setAiThinking(true);
    aiTimerRef.current = window.setTimeout(() => {
      const aiMove = getChessAiMove(state, difficulty);
      setAiThinking(false);
      if (aiMove) {
        commitMove(aiMove);
      }
    }, 240);

    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [mode, state, status, difficulty, commitMove]);

  const handleSquareClick = (r: number, c: number) => {
    if (aiThinking || pendingPromo || status === 'checkmate' || status === 'stalemate') return;
    if (mode === 'ai' && state.turn === 'b') return;

    const clickedPiece = state.board[r]?.[c];
    if (selected) {
      const matching = legalMovesForSelected.filter((m) => m.to.r === r && m.to.c === c);
      if (matching.length > 0) {
        const promoMoves = matching.filter((m) => m.promotion);
        if (promoMoves.length > 1) {
          setPendingPromo({ from: selected, to: { r, c } });
        } else {
          commitMove(matching[0]!);
        }
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === state.turn) {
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
    const steps = mode === 'ai' && history.length >= 2 && state.turn === 'w' ? 2 : 1;
    const targetIdx = history.length - steps;
    const snap = history[targetIdx];
    if (!snap) return;
    rewardedRef.current = false;
    setState(snap.state);
    setLastMove(snap.lastMove);
    setLastMoveAnimSeq(0);
    setCapturedByW(snap.capturedByW);
    setCapturedByB(snap.capturedByB);
    setHistory(history.slice(0, targetIdx));
    setSelected(null);
    setPendingPromo(null);
  };

  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const moveTrail = useMemo(() => {
    if (!lastMove) return null;
    const fromCol = flipped ? 7 - lastMove.from.c : lastMove.from.c;
    const fromRow = flipped ? 7 - lastMove.from.r : lastMove.from.r;
    const toCol = flipped ? 7 - lastMove.to.c : lastMove.to.c;
    const toRow = flipped ? 7 - lastMove.to.r : lastMove.to.r;

    const x1 = fromCol * 100 + 50;
    const y1 = fromRow * 100 + 50;
    const x2 = toCol * 100 + 50;
    const y2 = toRow * 100 + 50;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return null;

    const ux = dx / dist;
    const uy = dy / dist;
    const tipTrim = 24;
    const headLength = 20;
    const headHalfWidth = 11;

    const tx = x2 - ux * tipTrim;
    const ty = y2 - uy * tipTrim;
    const bx = x2 - ux * (tipTrim + headLength);
    const by = y2 - uy * (tipTrim + headLength);
    // Overlap 4 units inside arrowhead base to avoid any visible seam.
    const lx = x2 - ux * (tipTrim + headLength - 4);
    const ly = y2 - uy * (tipTrim + headLength - 4);
    const shaftLen = Math.hypot(lx - x1, ly - y1);

    const headPoints = `${tx},${ty} ${bx - uy * headHalfWidth},${by + ux * headHalfWidth} ${bx + uy * headHalfWidth},${by - ux * headHalfWidth}`;

    return {
      x1,
      y1,
      x2,
      y2,
      lx,
      ly,
      shaftLen,
      headPoints,
      pieceDx: fromCol - toCol,
      pieceDy: fromRow - toRow,
    };
  }, [lastMove, flipped]);

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div>
          <h3 className="m-0 text-lg font-extrabold">♟️ Cờ Vua Quốc tế (Chess)</h3>
          <p className="m-0 text-xs text-muted">
            Đầy đủ luật: nhập thành, bắt tốt qua đường, phong cấp và chiếu hết.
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

          <button type="button" className="game-chip-btn" onClick={() => setFlipped((p) => !p)}>
            🔄 Xoay bàn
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
            status === 'checkmate' ? 'is-win' : status === 'check' ? 'is-warn' : ''
          }`}
        >
          <span>
            {status === 'checkmate'
              ? `🏆 Chiếu hết! Quân ${state.turn === 'w' ? 'Đen' : 'Trắng'} thắng!`
              : status === 'stalemate'
                ? '🤝 Hòa cờ (Hết nước đi hợp lệ)!'
                : aiThinking
                  ? '🤖 Máy (Đen) đang tính nước...'
                  : status === 'check'
                    ? `⚠️ Chiếu tướng! Lượt quân ${state.turn === 'w' ? 'Trắng' : 'Đen'}`
                    : `Lượt đi: ${state.turn === 'w' ? 'Quân Trắng (Bạn)' : 'Quân Đen'}`}
          </span>
          <span className="text-xs text-muted">Nước #{state.moveCount}</span>
        </div>

        {pendingPromo && (
          <div className="game-status-banner is-warn mb-3">
            <span>Chọn quân để phong cấp Tốt:</span>
            <div className="flex gap-2">
              {(['Q', 'R', 'B', 'N'] as const).map((promoType) => (
                <button
                  key={promoType}
                  type="button"
                  className="game-chip-btn"
                  onClick={() => {
                    const promoMove: ChessMove = {
                      from: pendingPromo.from,
                      to: pendingPromo.to,
                      promotion: promoType,
                    };
                    setPendingPromo(null);
                    commitMove(promoMove);
                  }}
                >
                  {CHESS_UNICODE[state.turn][promoType]} {CHESS_PIECE_NAMES_VI[promoType]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="chess-layout">
          <div>
            <div className="chess-board-stage">
              <div className="chess-board" role="grid" aria-label="Bàn cờ Vua 8x8">
                {rows.map((r) =>
                  cols.map((c) => {
                    const isLight = (r + c) % 2 === 0;
                    const piece = state.board[r]?.[c];
                    const isSelected = selected?.r === r && selected?.c === c;
                    const isLastFrom = lastMove?.from.r === r && lastMove?.from.c === c;
                    const isLastTo = lastMove?.to.r === r && lastMove?.to.c === c;
                    const isLast = isLastFrom || isLastTo;
                    const isChecked = checkedKing?.r === r && checkedKing?.c === c;
                    const legalTarget = legalMovesForSelected.some(
                      (m) => m.to.r === r && m.to.c === c,
                    );
                    const isArrived = isLastTo && lastMoveAnimSeq > 0 && moveTrail !== null;
                    const pieceStyle: ChessPieceStyle | undefined = isArrived
                      ? { '--chess-dx': moveTrail.pieceDx, '--chess-dy': moveTrail.pieceDy }
                      : undefined;

                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        className={`chess-sq ${isLight ? 'is-light' : 'is-dark'} ${isLast ? 'is-last' : ''} ${isLastFrom ? 'is-last-from' : ''} ${isLastTo ? 'is-last-to' : ''} ${isSelected ? 'is-selected' : ''} ${isChecked ? 'is-check' : ''}`}
                        onClick={() => handleSquareClick(r, c)}
                        aria-label={`Ô ${String.fromCharCode(97 + c)}${8 - r}${piece ? ` ${CHESS_PIECE_NAMES_VI[piece.type]}` : ''}`}
                      >
                        {piece && (
                          <span
                            key={isArrived ? `arrived-${lastMoveAnimSeq}` : 'static'}
                            className={`chess-piece ${piece.color === 'w' ? 'chess-piece-w' : 'chess-piece-b'} ${isArrived ? 'chess-piece--arrived' : ''}`}
                            style={pieceStyle}
                          >
                            {CHESS_UNICODE[piece.color][piece.type]}
                          </span>
                        )}
                        {legalTarget && !piece && <span className="chess-legal-dot" />}
                        {legalTarget && piece && <span className="chess-legal-ring" />}
                      </button>
                    );
                  }),
                )}
              </div>

              {moveTrail && (
                <svg
                  key={lastMoveAnimSeq > 0 ? `trail-${lastMoveAnimSeq}` : 'trail-static'}
                  className={`chess-move-trail ${lastMoveAnimSeq > 0 ? 'chess-move-trail--animated' : ''}`}
                  viewBox="0 0 800 800"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id={trailGradId}
                      gradientUnits="userSpaceOnUse"
                      x1={moveTrail.x1}
                      y1={moveTrail.y1}
                      x2={moveTrail.x2}
                      y2={moveTrail.y2}
                    >
                      <stop offset="0%" stopColor="rgba(245, 158, 11, 0.36)" />
                      <stop offset="100%" stopColor="rgba(217, 119, 6, 0.9)" />
                    </linearGradient>
                  </defs>
                  <g className="chess-move-trail__origin">
                    <circle
                      cx={moveTrail.x1}
                      cy={moveTrail.y1}
                      r="16"
                      fill="rgba(245, 158, 11, 0.28)"
                    />
                    <circle
                      cx={moveTrail.x1}
                      cy={moveTrail.y1}
                      r="8"
                      fill="rgba(217, 119, 6, 0.82)"
                    />
                  </g>
                  <line
                    className="chess-move-trail__line"
                    x1={moveTrail.x1}
                    y1={moveTrail.y1}
                    x2={moveTrail.lx}
                    y2={moveTrail.ly}
                    stroke={`url(#${trailGradId})`}
                    strokeWidth="12"
                    strokeLinecap="round"
                    style={{ '--trail-len': moveTrail.shaftLen } as ChessTrailLineStyle}
                  />
                  <polygon
                    className="chess-move-trail__head"
                    points={moveTrail.headPoints}
                    fill="rgba(217, 119, 6, 0.9)"
                  />
                </svg>
              )}
            </div>
          </div>

          <aside className="flex flex-col gap-3">
            <div className="rounded-lg border border-border-strong bg-surface-raised p-3">
              <div className="text-xs font-extrabold text-muted">Quân đã ăn</div>
              <div className="mt-1 text-lg">
                <span className="text-xs font-bold">Trắng ăn: </span>
                {capturedByW.length > 0
                  ? capturedByW.map((p, idx) => (
                      <span key={idx}>{CHESS_UNICODE[p.color][p.type]}</span>
                    ))
                  : '—'}
              </div>
              <div className="mt-1 text-lg">
                <span className="text-xs font-bold">Đen ăn: </span>
                {capturedByB.length > 0
                  ? capturedByB.map((p, idx) => (
                      <span key={idx}>{CHESS_UNICODE[p.color][p.type]}</span>
                    ))
                  : '—'}
              </div>
            </div>

            <div className="rounded-lg border border-border-strong bg-surface-raised p-3">
              <div className="mb-2 text-xs font-extrabold text-muted">
                Lịch sử nước đi ({history.length})
              </div>
              <div className="max-h-56 overflow-y-auto font-mono text-xs">
                {history.length === 0 ? (
                  <span className="text-muted">Chưa có nước đi nào.</span>
                ) : (
                  <ol className="m-0 list-decimal pl-4">
                    {history.map((item, idx) => (
                      <li key={idx} className="py-0.5">
                        {idx % 2 === 0 ? 'Trắng' : 'Đen'}: {item.notation}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
