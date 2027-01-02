import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import {
  SNAKE_DIFFICULTY,
  createSnakeState,
  queueSnakeDirection,
  snakeLength,
  stepSnake,
  type SnakeDifficulty,
  type SnakeDir,
  type SnakeState,
} from '../../lib/games/snake-engine';
import type { RewardAwardInput } from '../../lib/games/rewards';

interface SnakeGameProps {
  onReward: (input: RewardAwardInput) => void;
}

const BEST_KEY = 'toan1:snake-best';

const DIR_LABEL: Record<SnakeDir, string> = {
  up: 'lên',
  down: 'xuống',
  left: 'trái',
  right: 'phải',
};

const DIR_ARROW: Record<SnakeDir, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

function drawSnake(ctx: CanvasRenderingContext2D, state: SnakeState, cell: number, pulse: number) {
  const { cols, rows } = state;

  // Board background + checkerboard.
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, cols * cell, rows * cell);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if ((r + c) % 2 === 0) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
  }

  // Food: pulsing apple.
  if (state.food) {
    const cx = state.food.c * cell + cell / 2;
    const cy = state.food.r * cell + cell / 2;
    const radius = cell * (0.3 + 0.05 * pulse);
    ctx.beginPath();
    ctx.fillStyle = '#ef4444';
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.arc(cx - radius * 0.3, cy - radius * 0.3, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Snake body, tail to head so the head paints on top.
  const total = state.snake.length;
  for (let i = total - 1; i >= 0; i -= 1) {
    const seg = state.snake[i]!;
    const t = total <= 1 ? 0 : i / (total - 1);
    const pad = cell * 0.08;
    const radius = cell * 0.28;
    const x = seg.c * cell + pad;
    const y = seg.r * cell + pad;
    const w = cell - pad * 2;

    if (i === 0) {
      ctx.fillStyle = '#22c55e';
    } else {
      // Head bright green, tail darker teal.
      const g = Math.round(197 - t * 70);
      const b = Math.round(94 + t * 60);
      ctx.fillStyle = `rgb(34, ${g}, ${b})`;
    }

    ctx.beginPath();
    ctx.roundRect(x, y, w, w, radius);
    ctx.fill();
  }

  // Eyes on the head.
  const head = state.snake[0];
  if (head) {
    const cx = head.c * cell + cell / 2;
    const cy = head.r * cell + cell / 2;
    const off = cell * 0.2;
    const eyeR = Math.max(1.5, cell * 0.09);
    const dx = state.dir === 'left' ? -off : state.dir === 'right' ? off : 0;
    const dy = state.dir === 'up' ? -off : state.dir === 'down' ? off : 0;
    const spreadX = state.dir === 'up' || state.dir === 'down' ? off * 0.7 : 0;
    const spreadY = state.dir === 'left' || state.dir === 'right' ? off * 0.7 : 0;

    ctx.fillStyle = '#ffffff';
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dx + spreadX * sign, cy + dy + spreadY * sign, eyeR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0f172a';
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(
        cx + dx + spreadX * sign + dx * 0.25,
        cy + dy + spreadY * sign + dy * 0.25,
        eyeR * 0.55,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
}

export function SnakeGame({ onReward }: SnakeGameProps) {
  const [difficulty, setDifficulty] = useState<SnakeDifficulty>('normal');
  const [state, setState] = useState<SnakeState>(() => createSnakeState('normal'));
  const [running, setRunning] = useState(false);
  const [best, setBest] = useState(0);
  const [touchHint, setTouchHint] = useState<SnakeDir | null>(null);

  const stateRef = useRef(state);
  const runningRef = useRef(running);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const rewardedRef = useRef(false);
  const scoreRef = useRef(0);

  stateRef.current = state;
  runningRef.current = running;

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(BEST_KEY) || 0);
      if (saved > 0) setBest(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const startNewRun = useCallback(
    (nextDifficulty: SnakeDifficulty = difficulty) => {
      const fresh = createSnakeState(nextDifficulty);
      rewardedRef.current = false;
      scoreRef.current = 0;
      setState(fresh);
      // Wait for the player's first key/swipe/tap before the snake starts moving.
      setRunning(false);
      setTouchHint(null);
    },
    [difficulty],
  );

  const changeDifficulty = (next: SnakeDifficulty) => {
    setDifficulty(next);
    startNewRun(next);
  };

  const turn = useCallback((dir: SnakeDir) => {
    setState((prev) => queueSnakeDirection(prev, dir));
    setTouchHint(dir);
    // Any direction input starts (or resumes) the run.
    if (stateRef.current.alive) setRunning(true);
  }, []);

  const finishRun = useCallback(
    (finalScore: number) => {
      if (rewardedRef.current) return;
      rewardedRef.current = true;
      if (finalScore > best) {
        setBest(finalScore);
        try {
          window.localStorage.setItem(BEST_KEY, String(finalScore));
        } catch {
          /* ignore */
        }
      }
      if (finalScore >= 10) {
        const pts = Math.min(120, 20 + Math.floor(finalScore / 5));
        onReward({
          category: 'entertainment',
          gameId: 'snake',
          points: pts,
          coins: Math.round(pts / 4),
          stars: finalScore >= 60 ? 3 : 2,
          won: finalScore >= 60,
        });
      }
    },
    [best, onReward],
  );

  /* ---------- Game loop ---------- */
  useEffect(() => {
    if (!running) return;
    const tickMs = SNAKE_DIFFICULTY[difficulty].tickMs;
    const timer = window.setInterval(() => {
      const current = stateRef.current;
      if (!current.alive) return;
      const res = stepSnake(current);
      setState(res.state);
      scoreRef.current = res.state.score;
      if (res.died) {
        setRunning(false);
        finishRun(res.state.score);
      } else if (res.state.won) {
        setRunning(false);
        finishRun(res.state.score);
      }
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [running, difficulty, finishRun]);

  /* ---------- Keyboard ---------- */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const map: Record<string, SnakeDir> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
        W: 'up',
        S: 'down',
        A: 'left',
        D: 'right',
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        if (!runningRef.current && stateRef.current.alive) setRunning(true);
        turn(dir);
        return;
      }
      if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        if (stateRef.current.alive) setRunning((r) => !r);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [turn]);

  /* ---------- Canvas drawing ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 20;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssSize = canvas.clientWidth || 360;
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = cssSize / size;
    drawSnake(ctx, state, cell, 0.5);
  }, [state]);

  /* ---------- Swipe ---------- */
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    const dir: SnakeDir =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    if (!runningRef.current && stateRef.current.alive) setRunning(true);
    turn(dir);
  };

  const cfg = SNAKE_DIFFICULTY[difficulty];
  const length = snakeLength(state);

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div>
          <h3 className="m-0 text-lg font-extrabold">🐍 Rắn Săn Mồi</h3>
          <p className="m-0 text-xs text-muted">
            Điều khiển rắn ăn mồi đỏ để dài ra. Vuốt trên bàn chơi hoặc dùng phím mũi tên / WASD.
            Đụng tường hoặc cắn vào thân là hết lượt.
          </p>
        </div>
        <div className="game-toolbar__controls">
          <span className="badge badge--secondary">Điểm: {state.score}</span>
          <span className="badge">Dài: {length}</span>
          <span className="badge">Kỷ lục: {best}</span>
          {(['easy', 'normal', 'hard'] as const).map((d) => (
            <button
              key={d}
              type="button"
              className={`game-chip-btn ${difficulty === d ? 'is-active' : ''}`}
              onClick={() => changeDifficulty(d)}
            >
              {SNAKE_DIFFICULTY[d].label}
            </button>
          ))}
          <button
            type="button"
            className="game-chip-btn"
            disabled={!state.alive}
            onClick={() => setRunning((r) => !r)}
          >
            {running
              ? '⏸ Tạm dừng'
              : state.score === 0 && state.eaten === 0
                ? '▶ Bắt đầu'
                : '▶ Tiếp tục'}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => startNewRun()}>
            Ván mới
          </button>
        </div>
      </div>

      <div className="p-4">
        {!state.alive && (
          <div className="game-status-banner is-warn mb-3">
            <span>
              💥 Hết lượt! Điểm: <strong>{state.score}</strong> · Dài {length} ·{' '}
              {state.score >= best && state.score > 0 ? 'Kỷ lục mới!' : `Kỷ lục hiện tại ${best}`} —
              bấm Ván mới để chơi lại.
            </span>
          </div>
        )}
        {state.won && (
          <div className="game-status-banner is-win mb-3">
            <span>🏆 Tuyệt vời! Rắn đã phủ kín bàn chơi!</span>
          </div>
        )}
        {state.alive && !running && (
          <div className="game-status-banner mb-3">
            <span>
              {state.eaten === 0 && state.score === 0
                ? '🐍 Sẵn sàng! Bấm phím mũi tên / WASD, vuốt trên bàn chơi hoặc bấm nút hướng để rắn bắt đầu bò.'
                : '⏸ Đang tạm dừng — bấm “Tiếp tục” hoặc vuốt / bấm phím mũi tên để chạy tiếp.'}
            </span>
          </div>
        )}

        <div className="snake-layout">
          <div className="snake-board-wrap">
            <canvas
              ref={canvasRef}
              className="snake-canvas"
              width={400}
              height={400}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
              aria-label="Bàn chơi Rắn Săn Mồi 20x20"
              role="img"
            />
            <div className="snake-dpad" aria-label="Nút điều khiển hướng">
              <div />
              <button
                type="button"
                className="game-chip-btn"
                onClick={() => turn('up')}
                aria-label="Đi lên"
              >
                ↑
              </button>
              <div />
              <button
                type="button"
                className="game-chip-btn"
                onClick={() => turn('left')}
                aria-label="Đi trái"
              >
                ←
              </button>
              <button
                type="button"
                className="game-chip-btn"
                onClick={() => turn('down')}
                aria-label="Đi xuống"
              >
                ↓
              </button>
              <button
                type="button"
                className="game-chip-btn"
                onClick={() => turn('right')}
                aria-label="Đi phải"
              >
                →
              </button>
            </div>
            {touchHint && (
              <p className="snake-hint">
                Hướng đang chọn: {DIR_ARROW[touchHint]} {DIR_LABEL[touchHint]}
              </p>
            )}
          </div>

          <aside className="snake-side">
            <div className="snake-info">
              <h4 className="snake-info__title">🎮 Cách chơi</h4>
              <ul className="snake-info__list">
                <li>Rắn tự bò liên tục theo hướng đang chọn.</li>
                <li>
                  Ăn quả đỏ để dài thêm 1 đốt và được <strong>+{cfg.points} điểm</strong> (chế độ{' '}
                  {cfg.label.toLowerCase()}).
                </li>
                <li>Không được quay đầu 180° ngay lập tức.</li>
                <li>Đụng tường hoặc cắn vào thân là kết thúc.</li>
                <li>Trên điện thoại: vuốt trên bàn chơi theo hướng muốn đi.</li>
              </ul>
            </div>
            <div className="snake-legend">
              <span className="snake-legend__item">
                <i className="snake-dot snake-dot--head" /> Đầu rắn
              </span>
              <span className="snake-legend__item">
                <i className="snake-dot snake-dot--body" /> Thân rắn
              </span>
              <span className="snake-legend__item">
                <i className="snake-dot snake-dot--food" /> Mồi (+điểm)
              </span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
