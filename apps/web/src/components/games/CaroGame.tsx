import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  checkCaroWinner,
  cloneCaroBoard,
  createCaroBoard,
  getCaroAiMove,
  isCaroDraw,
  type CaroCell,
  type CaroCoord,
  type CaroDifficulty,
  type CaroPlayer,
} from '../../lib/games/caro-engine';
import type { RewardAwardInput } from '../../lib/games/rewards';

interface CaroGameProps {
  onReward: (input: RewardAwardInput) => void;
}

type CaroMode = 'ai' | 'pvp';

export function CaroGame({ onReward }: CaroGameProps) {
  const [size, setSize] = useState<10 | 15>(15);
  const [mode, setMode] = useState<CaroMode>('ai');
  const [difficulty, setDifficulty] = useState<CaroDifficulty>('medium');
  const [board, setBoard] = useState<CaroCell[][]>(() => createCaroBoard(15));
  const [turn, setTurn] = useState<CaroPlayer>(1);
  const [history, setHistory] = useState<CaroCoord[]>([]);
  const [winner, setWinner] = useState<CaroPlayer | null>(null);
  const [winLine, setWinLine] = useState<CaroCoord[]>([]);
  const [draw, setDraw] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);

  const rewardedRef = useRef(false);
  const aiTimerRef = useRef<number | null>(null);

  const resetGame = useCallback(
    (nextSize: 10 | 15 = size) => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
      rewardedRef.current = false;
      setSize(nextSize);
      setBoard(createCaroBoard(nextSize));
      setTurn(1);
      setHistory([]);
      setWinner(null);
      setWinLine([]);
      setDraw(false);
      setAiThinking(false);
    },
    [size],
  );

  useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
      }
    };
  }, []);

  const finishMatch = useCallback(
    (wonPlayer: CaroPlayer | null, isDrawMatch: boolean) => {
      if (rewardedRef.current) return;
      rewardedRef.current = true;
      if (mode === 'ai') {
        if (wonPlayer === 1) {
          const pts = difficulty === 'hard' ? 120 : difficulty === 'medium' ? 90 : 60;
          onReward({
            category: 'entertainment',
            gameId: 'caro',
            points: pts,
            coins: Math.round(pts / 4),
            stars: difficulty === 'hard' ? 4 : 3,
            won: true,
          });
        } else {
          onReward({
            category: 'entertainment',
            gameId: 'caro',
            points: 20,
            coins: 6,
            stars: 1,
            won: false,
          });
        }
      } else if (wonPlayer || isDrawMatch) {
        onReward({
          category: 'entertainment',
          gameId: 'caro',
          points: 55,
          coins: 15,
          stars: 2,
          won: Boolean(wonPlayer),
        });
      }
    },
    [mode, difficulty, onReward],
  );

  const makeMove = useCallback(
    (r: number, c: number, player: CaroPlayer) => {
      const nextBoard = cloneCaroBoard(board);
      if (nextBoard[r]?.[c] !== 0) return null;
      nextBoard[r]![c] = player;

      const win = checkCaroWinner(nextBoard, r, c, 5);
      const isDrawMatch = !win && isCaroDraw(nextBoard);
      setBoard(nextBoard);
      setHistory((prev) => [...prev, { r, c }]);

      if (win) {
        setWinner(win.winner);
        setWinLine(win.line);
        finishMatch(win.winner, false);
      } else if (isDrawMatch) {
        setDraw(true);
        finishMatch(null, true);
      } else {
        setTurn(player === 1 ? 2 : 1);
      }
      return { nextBoard, finished: Boolean(win || isDrawMatch) };
    },
    [board, finishMatch],
  );

  useEffect(() => {
    if (mode !== 'ai' || turn !== 2 || winner || draw) return;
    setAiThinking(true);
    aiTimerRef.current = window.setTimeout(() => {
      const move = getCaroAiMove(board, 2, difficulty);
      setAiThinking(false);
      if (move) {
        makeMove(move.r, move.c, 2);
      }
    }, 180);

    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [mode, turn, winner, draw, board, difficulty, makeMove]);

  const handleCellClick = (r: number, c: number) => {
    if (winner || draw || aiThinking) return;
    if (mode === 'ai' && turn !== 1) return;
    if (board[r]?.[c] !== 0) return;
    makeMove(r, c, turn);
  };

  const handleUndo = () => {
    if (aiThinking || history.length === 0) return;
    const steps = mode === 'ai' && history.length >= 2 && turn === 1 ? 2 : 1;
    const nextHistory = history.slice(0, history.length - steps);
    const rebuilt = createCaroBoard(size);
    nextHistory.forEach((coord, idx) => {
      rebuilt[coord.r]![coord.c] = idx % 2 === 0 ? 1 : 2;
    });
    rewardedRef.current = false;
    setBoard(rebuilt);
    setHistory(nextHistory);
    setWinner(null);
    setWinLine([]);
    setDraw(false);
    setTurn(nextHistory.length % 2 === 0 ? 1 : 2);
  };

  const winSet = useMemo(() => new Set(winLine.map((p) => `${p.r},${p.c}`)), [winLine]);
  const lastMove = history[history.length - 1];

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div>
          <h3 className="m-0 text-lg font-extrabold">⭕ Cờ Caro (5 quân thẳng hàng)</h3>
          <p className="m-0 text-xs text-muted">
            Chạm ô để đánh X (Đỏ) hoặc O (Xanh). Đủ 5 quân ngang, dọc hoặc chéo sẽ thắng.
          </p>
        </div>
        <div className="game-toolbar__controls">
          <button
            type="button"
            className={`game-chip-btn ${mode === 'ai' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('ai');
              resetGame(size);
            }}
          >
            🤖 Đấu với Máy
          </button>
          <button
            type="button"
            className={`game-chip-btn ${mode === 'pvp' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('pvp');
              resetGame(size);
            }}
          >
            👥 2 Người
          </button>

          {mode === 'ai' && (
            <>
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`game-chip-btn ${difficulty === d ? 'is-active' : ''}`}
                  onClick={() => {
                    setDifficulty(d);
                    resetGame(size);
                  }}
                >
                  {d === 'easy' ? 'Dễ' : d === 'medium' ? 'Vừa' : 'Khó'}
                </button>
              ))}
            </>
          )}

          <button
            type="button"
            className={`game-chip-btn ${size === 10 ? 'is-active' : ''}`}
            onClick={() => resetGame(10)}
          >
            10×10
          </button>
          <button
            type="button"
            className={`game-chip-btn ${size === 15 ? 'is-active' : ''}`}
            onClick={() => resetGame(15)}
          >
            15×15
          </button>

          <button
            type="button"
            className="game-chip-btn"
            disabled={history.length === 0 || aiThinking}
            onClick={handleUndo}
          >
            ↩ Đi lại
          </button>
          <button type="button" className="btn btn-primary" onClick={() => resetGame(size)}>
            Ván mới
          </button>
        </div>
      </div>

      <div className="p-4">
        <div className={`game-status-banner mb-3 ${winner ? 'is-win' : ''}`}>
          <span>
            {winner
              ? mode === 'ai'
                ? winner === 1
                  ? '🎉 Bạn (X) đã chiến thắng! +Điểm & +Xu'
                  : '🤖 Máy (O) đã thắng ván này! Thử lại nhé'
                : `🏆 Người chơi ${winner === 1 ? 'X (Đỏ)' : 'O (Xanh)'} chiến thắng!`
              : draw
                ? '🤝 Ván cờ hòa!'
                : aiThinking
                  ? '🤖 Máy đang suy nghĩ nước đi...'
                  : mode === 'ai'
                    ? 'Lượt của bạn: X (Đỏ)'
                    : `Lượt hiện tại: ${turn === 1 ? 'X (Đỏ)' : 'O (Xanh)'}`}
          </span>
          <span className="text-xs text-muted">Số nước đã đi: {history.length}</span>
        </div>

        <div className="caro-board-wrap">
          <div
            className="caro-grid"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
            role="grid"
            aria-label={`Bàn cờ Caro ${size}x${size}`}
          >
            {board.map((row, r) =>
              row.map((cell, c) => {
                const isLast = lastMove?.r === r && lastMove?.c === c;
                const isWin = winSet.has(`${r},${c}`);
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    className={`caro-cell ${isLast ? 'is-last' : ''} ${isWin ? 'is-win' : ''}`}
                    onClick={() => handleCellClick(r, c)}
                    aria-label={`Hàng ${r + 1} cột ${c + 1}${cell === 1 ? ' X' : cell === 2 ? ' O' : ''}`}
                  >
                    {cell === 1 && <span className="caro-mark-1">✕</span>}
                    {cell === 2 && <span className="caro-mark-2">◯</span>}
                  </button>
                );
              }),
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
