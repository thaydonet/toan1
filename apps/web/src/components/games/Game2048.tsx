import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { createSeededRng } from '../../lib/games/edu-games-engine';
import {
  create2048State,
  getMaxTile2048,
  slide2048,
  suggest2048Move,
  type Game2048Dir,
  type Game2048Merge,
  type Game2048State,
} from '../../lib/games/game2048-engine';
import type { RewardAwardInput } from '../../lib/games/rewards';

interface Game2048Props {
  onReward: (input: RewardAwardInput) => void;
}

const DIR_LABEL: Record<Game2048Dir, string> = {
  up: 'lên',
  down: 'xuống',
  left: 'trái',
  right: 'phải',
};

const DIR_ARROW: Record<Game2048Dir, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

const MERGE_GUIDE: readonly string[] = [
  '2 + 2 = 4',
  '4 + 4 = 8',
  '8 + 8 = 16',
  '16 + 16 = 32',
  '32 + 32 = 64',
  '64 + 64 = 128',
  '128 + 128 = 256',
  '256 + 256 = 512',
  '512 + 512 = 1024',
  '1024 + 1024 = 2048',
];

const MAX_UNDO = 10;

function cellKey(r: number, c: number): string {
  return `${r}-${c}`;
}

export function Game2048({ onReward }: Game2048Props) {
  const [state, setState] = useState<Game2048State>(() =>
    create2048State(createSeededRng('2048-ssr')),
  );
  const [bestScore, setBestScore] = useState(0);
  const [history, setHistory] = useState<Game2048State[]>([]);

  const [moveSeq, setMoveSeq] = useState(0);
  const [lastDir, setLastDir] = useState<Game2048Dir | null>(null);
  const [lastGain, setLastGain] = useState(0);
  const [lastMerges, setLastMerges] = useState<Game2048Merge[]>([]);
  const [mergedKeys, setMergedKeys] = useState<string[]>([]);
  const [spawnedKey, setSpawnedKey] = useState<string | null>(null);
  const [hintDir, setHintDir] = useState<Game2048Dir | null>(null);

  const [drag, setDrag] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [dragging, setDragging] = useState(false);

  const milestoneRef = useRef(new Set<number>());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setState(create2048State());
    try {
      const saved = Number(window.localStorage.getItem('toan1:2048-best') || 0);
      if (saved > 0) setBestScore(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const handleRestart = () => {
    milestoneRef.current.clear();
    setHistory([]);
    setLastDir(null);
    setLastGain(0);
    setLastMerges([]);
    setMergedKeys([]);
    setSpawnedKey(null);
    setHintDir(null);
    setMoveSeq((n) => n + 1);
    setState(create2048State());
  };

  const move = useCallback(
    (dir: Game2048Dir) => {
      if (state.gameOver) return;
      const res = slide2048(state, dir);
      if (!res.moved) return;

      setHistory((prev) => [...prev.slice(-(MAX_UNDO - 1)), state]);
      setState(res.state);
      setLastDir(dir);
      setLastGain(res.gained);
      setLastMerges(res.merges);
      setMergedKeys(res.mergedCells.map((cell) => cellKey(cell.r, cell.c)));
      setSpawnedKey(res.spawned ? cellKey(res.spawned.r, res.spawned.c) : null);
      setHintDir(null);
      setMoveSeq((n) => n + 1);

      if (res.state.score > bestScore) {
        setBestScore(res.state.score);
        try {
          window.localStorage.setItem('toan1:2048-best', String(res.state.score));
        } catch {
          /* ignore */
        }
      }

      const maxTile = getMaxTile2048(res.state.board);
      for (const milestone of [256, 512, 1024, 2048]) {
        if (maxTile >= milestone && !milestoneRef.current.has(milestone)) {
          milestoneRef.current.add(milestone);
          const pts =
            milestone === 2048 ? 200 : milestone === 1024 ? 120 : milestone === 512 ? 70 : 40;
          onReward({
            category: 'entertainment',
            gameId: '2048',
            points: pts,
            coins: Math.round(pts / 4),
            stars: milestone >= 1024 ? 4 : 2,
            won: milestone === 2048,
          });
        }
      }

      if (res.state.gameOver && milestoneRef.current.size === 0 && res.state.score >= 200) {
        onReward({
          category: 'entertainment',
          gameId: '2048',
          points: 25,
          coins: 8,
          stars: 1,
          won: false,
        });
      }
    },
    [state, bestScore, onReward],
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    if (last) {
      setState(last);
      setLastDir(null);
      setLastGain(0);
      setLastMerges([]);
      setMergedKeys([]);
      setSpawnedKey(null);
      setHintDir(null);
      setMoveSeq((n) => n + 1);
    }
    setHistory((prev) => prev.slice(0, -1));
  }, [history]);

  const handleHint = useCallback(() => {
    setHintDir(suggest2048Move(state));
  }, [state]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const map: Record<string, Game2048Dir> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
      };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      move(dir);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [move]);

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) {
      touchStartRef.current = { x: t.clientX, y: t.clientY };
      setDragging(true);
      setDrag({ dx: 0, dy: 0 });
    }
  };

  const onTouchMove = (e: TouchEvent) => {
    const start = touchStartRef.current;
    const t = e.touches[0];
    if (!start || !t) return;
    // Follow the finger a little so the swipe feels physical, capped so the board stays put.
    const rawX = t.clientX - start.x;
    const rawY = t.clientY - start.y;
    const limit = 26;
    const dx = Math.max(-limit, Math.min(limit, rawX));
    const dy = Math.max(-limit, Math.min(limit, rawY));
    setDrag({ dx, dy });
  };

  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    setDragging(false);
    setDrag({ dx: 0, dy: 0 });
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      move(dx > 0 ? 'right' : 'left');
    } else {
      move(dy > 0 ? 'down' : 'up');
    }
  };

  const onTouchCancel = () => {
    touchStartRef.current = null;
    setDragging(false);
    setDrag({ dx: 0, dy: 0 });
  };

  const mergeSummary = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const m of lastMerges) {
      const label = `${m.from} + ${m.from} = ${m.to}`;
      if (seen.has(label)) continue;
      seen.add(label);
      out.push(label);
    }
    return out;
  }, [lastMerges]);

  const mergedSet = useMemo(() => new Set(mergedKeys), [mergedKeys]);

  const swipeHint = useMemo(() => {
    if (!dragging) return null;
    const { dx, dy } = drag;
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return null;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }, [dragging, drag]);

  const boardTransform = dragging ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined;

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div>
          <h3 className="m-0 text-lg font-extrabold">🧩 2048 — Ghép lũy thừa của 2</h3>
          <p className="m-0 text-xs text-muted">
            Vuốt trên bàn cờ (hoặc phím mũi tên / nút) để trượt. Hai ô giống nhau gặp nhau sẽ gộp
            thành số gấp đôi: 2 + 2 = 4, 4 + 4 = 8...
          </p>
        </div>
        <div className="game-toolbar__controls">
          <span className="badge badge--secondary">Điểm: {state.score}</span>
          <span className="badge">Kỷ lục: {bestScore}</span>
          <button
            type="button"
            className="game-chip-btn"
            disabled={history.length === 0}
            onClick={handleUndo}
          >
            ↩ Lùi lại{history.length > 0 ? ` (${history.length})` : ''}
          </button>
          <button type="button" className="game-chip-btn" onClick={handleHint}>
            💡 Gợi ý nước đi
          </button>
          <button type="button" className="btn btn-primary" onClick={handleRestart}>
            Chơi lại
          </button>
        </div>
      </div>

      <div className="p-4 text-center">
        {(state.won || state.gameOver) && (
          <div className={`game-status-banner mb-3 ${state.won ? 'is-win' : 'is-warn'}`}>
            <span>
              {state.won
                ? '🏆 Xuất sắc! Bạn đã tạo được ô 2048! (Có thể chơi tiếp để phá kỷ lục)'
                : 'Hết nước đi! Nhấn Chơi lại để chinh phục điểm cao hơn.'}
            </span>
          </div>
        )}

        <div className="g2048-status" aria-live="polite">
          {mergeSummary.length > 0 ? (
            <span className="g2048-merge-log">
              {mergeSummary.map((label) => (
                <span key={label} className="g2048-merge-chip">
                  {label}
                </span>
              ))}
            </span>
          ) : (
            <span className="g2048-merge-hint">
              {lastDir ? `Đã trượt ${DIR_LABEL[lastDir]} · chưa có ô nào gộp` : 'Vuốt để bắt đầu'}
            </span>
          )}
          {lastGain > 0 && (
            <span key={moveSeq} className="g2048-gain-pop">
              +{lastGain}
            </span>
          )}
        </div>

        {hintDir && (
          <div className="g2048-hint-banner">
            💡 Nước đi gợi ý: vuốt <strong>{DIR_LABEL[hintDir]}</strong> {DIR_ARROW[hintDir]}
          </div>
        )}

        <div
          className="g2048-board-shell"
          style={{ transform: boardTransform }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchCancel}
        >
          <div
            key={moveSeq}
            ref={boardRef}
            className={`g2048-board${lastDir ? ` g2048-board--from-${lastDir}` : ''}`}
            role="grid"
            aria-label="Bàn chơi 2048 4x4"
          >
            {state.board.map((row, r) =>
              row.map((val, c) => {
                const k = cellKey(r, c);
                const isMerged = mergedSet.has(k);
                const isNew = spawnedKey === k;
                return (
                  <div
                    key={k}
                    className={`g2048-tile${isMerged ? ' is-merged' : ''}${isNew ? ' is-new' : ''}`}
                    data-val={val}
                  >
                    {val > 0 ? val : ''}
                  </div>
                );
              }),
            )}
          </div>

          {swipeHint && (
            <span
              className={`g2048-swipe-arrow g2048-swipe-arrow--${swipeHint}`}
              aria-hidden="true"
            >
              {DIR_ARROW[swipeHint]}
            </span>
          )}
        </div>

        <div className="mx-auto mt-4 grid max-w-[190px] grid-cols-3 gap-2">
          <div />
          <button
            type="button"
            className="game-chip-btn"
            onClick={() => move('up')}
            aria-label="Trượt lên"
          >
            ↑
          </button>
          <div />
          <button
            type="button"
            className="game-chip-btn"
            onClick={() => move('left')}
            aria-label="Trượt trái"
          >
            ←
          </button>
          <button
            type="button"
            className="game-chip-btn"
            onClick={() => move('down')}
            aria-label="Trượt xuống"
          >
            ↓
          </button>
          <button
            type="button"
            className="game-chip-btn"
            onClick={() => move('right')}
            aria-label="Trượt phải"
          >
            →
          </button>
        </div>

        <div className="g2048-guide">
          <h4 className="g2048-guide__title">📘 Cách ghép số</h4>
          <p className="g2048-guide__text">
            Chỉ hai ô <strong>giống nhau</strong> đứng cạnh nhau theo hướng bạn trượt mới gộp lại,
            và số mới bằng tổng hai ô đó. Mỗi ô chỉ gộp một lần trong một lượt.
          </p>
          <div className="g2048-guide__grid">
            {MERGE_GUIDE.map((item) => (
              <span key={item} className="g2048-guide__chip">
                {item}
              </span>
            ))}
          </div>
          <ul className="g2048-guide__tips">
            <li>
              <strong>Giữ ô lớn nhất ở một góc</strong> (thường là góc dưới trái) và hạn chế vuốt
              ngược lên trên — đó là mẹo sống còn của 2048.
            </li>
            <li>
              <strong>Ưu tiên 3 hướng</strong>: trái, phải, xuống. Vuốt lên nhiều sẽ làm ô lớn rời
              góc.
            </li>
            <li>
              <strong>Xếp theo bậc</strong>: hàng dưới cùng giữ dãy 8 – 16 – 32 – 64 từ lớn tới nhỏ,
              khi đó chỉ cần vuốt trái/phải là gộp được.
            </li>
            <li>
              Bí quá thì bấm <strong>💡 Gợi ý nước đi</strong> hoặc <strong>↩ Lùi lại</strong> (lùi
              được tối đa {MAX_UNDO} bước).
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
