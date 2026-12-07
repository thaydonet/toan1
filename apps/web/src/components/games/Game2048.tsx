import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { createSeededRng } from '../../lib/games/edu-games-engine';
import {
  create2048State,
  getMaxTile2048,
  slide2048,
  type Game2048Dir,
  type Game2048State,
} from '../../lib/games/game2048-engine';
import type { RewardAwardInput } from '../../lib/games/rewards';

interface Game2048Props {
  onReward: (input: RewardAwardInput) => void;
}

export function Game2048({ onReward }: Game2048Props) {
  const [state, setState] = useState<Game2048State>(() =>
    create2048State(createSeededRng('2048-ssr')),
  );
  const [bestScore, setBestScore] = useState(0);
  const [prevState, setPrevState] = useState<Game2048State | null>(null);

  const milestoneRef = useRef(new Set<number>());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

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
    setPrevState(null);
    setState(create2048State());
  };

  const move = useCallback(
    (dir: Game2048Dir) => {
      if (state.gameOver) return;
      const res = slide2048(state, dir);
      if (!res.moved) return;

      setPrevState(state);
      setState(res.state);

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
    }
  };

  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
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

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div>
          <h3 className="m-0 text-lg font-extrabold">🧩 2048 — Ghép lũy thừa của 2</h3>
          <p className="m-0 text-xs text-muted">
            Vuốt trên điện thoại hoặc dùng phím mũi tên / nút bấm để gộp các ô giống nhau tới 2048.
          </p>
        </div>
        <div className="game-toolbar__controls">
          <span className="badge badge--secondary">Điểm: {state.score}</span>
          <span className="badge">Kỷ lục: {bestScore}</span>
          <button
            type="button"
            className="game-chip-btn"
            disabled={!prevState}
            onClick={() => {
              if (!prevState) return;
              setState(prevState);
              setPrevState(null);
            }}
          >
            ↩ Lùi 1 bước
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

        <div
          className="g2048-board"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          role="grid"
          aria-label="Bàn chơi 2048 4x4"
        >
          {state.board.map((row, r) =>
            row.map((val, c) => (
              <div key={`${r}-${c}`} className="g2048-tile" data-val={val}>
                {val > 0 ? val : ''}
              </div>
            )),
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
      </div>
    </div>
  );
}
