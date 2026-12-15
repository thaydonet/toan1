import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createSeededRng } from '../../lib/games/edu-games-engine';
import {
  checkMathMatchBoard,
  evaluateMathMatch,
  generateMathMatchPuzzle,
  type MathMatchPuzzle,
} from '../../lib/games/math-match-engine';
import type { RewardAwardInput } from '../../lib/games/rewards';

interface MathMatchGameProps {
  onReward: (input: RewardAwardInput) => void;
}

type Cell = { r: number; c: number };

const LEVEL_LABEL: Record<number, string> = {
  1: 'Cộng & trừ',
  2: 'Thêm phép nhân',
  3: 'Đủ 4 phép tính',
};

function cellKey(r: number, c: number): string {
  return `${r}-${c}`;
}

const EMPTY_BOARD: Array<Array<number | null>> = [
  [null, null, null],
  [null, null, null],
  [null, null, null],
];

export function MathMatchGame({ onReward }: MathMatchGameProps) {
  const [level, setLevel] = useState(1);
  const [puzzle, setPuzzle] = useState<MathMatchPuzzle>(() =>
    generateMathMatchPuzzle(1, createSeededRng('math-match-ssr')),
  );
  const [board, setBoard] = useState<Array<Array<number | null>>>(() =>
    EMPTY_BOARD.map((row) => [...row]),
  );
  const [selectedTile, setSelectedTile] = useState<number | null>(null);
  const [selectedCell, setSelectedCell] = useState<Cell | null>(null);
  const [hintsLeft, setHintsLeft] = useState(3);
  const [wrongFlash, setWrongFlash] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);
  const [drag, setDrag] = useState<{
    value: number;
    x: number;
    y: number;
    overKey: string | null;
  } | null>(null);

  const dragRef = useRef<{
    value: number;
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const rewardedRef = useRef(false);

  useEffect(() => {
    setPuzzle(generateMathMatchPuzzle(1));
  }, []);

  const startLevel = useCallback((nextLevel: number) => {
    const next = generateMathMatchPuzzle(nextLevel);
    setLevel(nextLevel);
    setPuzzle(next);
    setBoard(EMPTY_BOARD.map((row) => [...row]));
    setSelectedTile(null);
    setSelectedCell(null);
    setHintsLeft(3);
    setWrongFlash([]);
    setSolved(false);
    rewardedRef.current = false;
  }, []);

  const check = useMemo(() => checkMathMatchBoard(board, puzzle), [board, puzzle]);

  const usedValues = useMemo(() => {
    const set = new Set<number>();
    for (const row of board) {
      for (const val of row) {
        if (val !== null) set.add(val);
      }
    }
    return set;
  }, [board]);

  const correctKeys = useMemo(() => new Set(check.correct.map(([r, c]) => cellKey(r, c))), [check]);

  const finishIfSolved = useCallback(
    (nextBoard: Array<Array<number | null>>) => {
      const res = checkMathMatchBoard(nextBoard, puzzle);
      if (!res.solved) return;
      setSolved(true);
      setSolvedCount((n) => n + 1);
      if (!rewardedRef.current) {
        rewardedRef.current = true;
        const pts = level >= 3 ? 90 : level === 2 ? 70 : 50;
        onReward({
          category: 'entertainment',
          gameId: 'math-match',
          points: pts,
          coins: Math.round(pts / 4),
          stars: level >= 3 ? 3 : 2,
          won: true,
        });
      }
    },
    [puzzle, level, onReward],
  );

  const placeTile = useCallback(
    (value: number, r: number, c: number) => {
      if (solved) return;
      const next = board.map((row) => [...row]);
      const current = next[r]?.[c] ?? null;

      // Move the value instead of duplicating it: clear wherever it already sits.
      for (let rr = 0; rr < 3; rr += 1) {
        for (let cc = 0; cc < 3; cc += 1) {
          if (next[rr]?.[cc] === value) next[rr]![cc] = null;
        }
      }
      next[r]![c] = value;

      setBoard(next);
      // Swapping with an occupied cell sends the old number back to the tray.
      setSelectedTile(current !== null && current !== value ? current : null);
      setSelectedCell(null);
      setWrongFlash([]);
      finishIfSolved(next);
    },
    [board, solved, finishIfSolved],
  );

  const clearCell = useCallback(
    (r: number, c: number) => {
      if (solved) return;
      const next = board.map((row) => [...row]);
      const current = next[r]?.[c] ?? null;
      next[r]![c] = null;
      setBoard(next);
      if (current !== null) setSelectedTile(current);
      setSelectedCell(null);
      setWrongFlash([]);
    },
    [board, solved],
  );

  const handleCellClick = (r: number, c: number) => {
    if (solved) return;
    const current = board[r]?.[c] ?? null;
    if (selectedTile !== null) {
      placeTile(selectedTile, r, c);
      return;
    }
    if (current !== null) {
      clearCell(r, c);
      return;
    }
    setSelectedCell((prev) => (prev && prev.r === r && prev.c === c ? null : { r, c }));
  };

  const handleTileClick = (value: number) => {
    if (solved) return;
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (usedValues.has(value)) {
      // Pull the tile back out of the board.
      const next = board.map((row) => [...row]);
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          if (next[r]?.[c] === value) next[r]![c] = null;
        }
      }
      setBoard(next);
      setSelectedTile(value);
      setWrongFlash([]);
      return;
    }
    if (selectedCell !== null) {
      placeTile(value, selectedCell.r, selectedCell.c);
      return;
    }
    setSelectedTile((prev) => (prev === value ? null : value));
  };

  const handleCheck = () => {
    if (check.solved) return;
    if (check.empty.length > 0) {
      setWrongFlash(check.empty.map(([r, c]) => cellKey(r, c)));
      return;
    }
    setWrongFlash(check.wrong.map(([r, c]) => cellKey(r, c)));
  };

  const handleHint = () => {
    if (solved || hintsLeft <= 0) return;
    const target = check.empty[0] ?? check.wrong[0];
    if (!target) return;
    const [r, c] = target;
    const value = puzzle.solution[r]?.[c];
    if (value === undefined) return;
    setHintsLeft((n) => n - 1);
    placeTile(value, r, c);
  };

  /* ---------- Pointer drag (mouse and touch) ---------- */
  const findCellAt = (x: number, y: number): string | null => {
    const el = document.elementFromPoint(x, y);
    const cellEl = el?.closest('[data-mm-cell]') as HTMLElement | null;
    return cellEl?.dataset.mmCell ?? null;
  };

  const onTilePointerDown = (e: ReactPointerEvent<HTMLButtonElement>, value: number) => {
    if (solved || usedValues.has(value)) return;
    dragRef.current = {
      value,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onTilePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const dragState = dragRef.current;
    if (!dragState || dragState.pointerId !== e.pointerId) return;
    // Only start a real drag after the finger/cursor travels a little, so a plain
    // tap still works as "select this number" through the click handler.
    if (!dragState.moved) {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (Math.hypot(dx, dy) < 8) return;
      dragState.moved = true;
      setSelectedTile(dragState.value);
    }
    setDrag({
      value: dragState.value,
      x: e.clientX,
      y: e.clientY,
      overKey: findCellAt(e.clientX, e.clientY),
    });
  };

  const onTilePointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const dragState = dragRef.current;
    if (!dragState || dragState.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (!dragState.moved) {
      setDrag(null);
      return;
    }
    const key = findCellAt(e.clientX, e.clientY);
    setDrag(null);
    // A drag just finished: swallow the click the browser fires afterwards.
    suppressClickRef.current = true;
    if (!key) return;
    const [r, c] = key.split('-').map(Number);
    if (r === undefined || c === undefined || Number.isNaN(r) || Number.isNaN(c)) return;
    placeTile(dragState.value, r, c);
  };

  const onTilePointerCancel = () => {
    dragRef.current = null;
    setDrag(null);
  };

  useEffect(() => {
    if (!drag) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dragRef.current = null;
        setDrag(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drag]);

  const cellClass = (r: number, c: number): string => {
    const key = cellKey(r, c);
    const val = board[r]?.[c] ?? null;
    const classes = ['mm-cell'];
    if (val !== null) classes.push('is-filled');
    if (val !== null && correctKeys.has(key)) classes.push('is-correct');
    if (wrongFlash.includes(key)) classes.push('is-wrong');
    if (selectedCell && selectedCell.r === r && selectedCell.c === c) classes.push('is-selected');
    if (drag?.overKey === key) classes.push('is-drop-target');
    return classes.join(' ');
  };

  const rowEquation = (r: number): string => {
    const ops = puzzle.rowOps[r];
    if (!ops) return '';
    const [a, b, c] = [board[r]?.[0] ?? null, board[r]?.[1] ?? null, board[r]?.[2] ?? null];
    if (a === null || b === null || c === null) return '';
    const res = evaluateMathMatch(a, ops[0], b, ops[1], c);
    return res === null ? '?' : String(res);
  };

  const colEquation = (c: number): string => {
    const ops = puzzle.colOps[c];
    if (!ops) return '';
    const [a, b, cc] = [board[0]?.[c] ?? null, board[1]?.[c] ?? null, board[2]?.[c] ?? null];
    if (a === null || b === null || cc === null) return '';
    const res = evaluateMathMatch(a, ops[0], b, ops[1], cc);
    return res === null ? '?' : String(res);
  };

  const filledCount = 9 - check.empty.length;

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div>
          <h3 className="m-0 text-lg font-extrabold">🔢 Math Match — Ghép số vào phép tính chéo</h3>
          <p className="m-0 text-xs text-muted">
            Kéo (hoặc chạm) một con số vào ô trống sao cho mọi hàng ngang và cột dọc đều đúng. Mỗi
            số 1–9 dùng đúng một lần.
          </p>
        </div>
        <div className="game-toolbar__controls">
          <span className="badge badge--secondary">Cấp {level}</span>
          <span className="badge">{LEVEL_LABEL[level] ?? 'Đủ 4 phép tính'}</span>
          <span className="badge">Đã giải: {solvedCount}</span>
          <button
            type="button"
            className="game-chip-btn"
            disabled={solved || hintsLeft <= 0}
            onClick={handleHint}
          >
            💡 Gợi ý ({hintsLeft})
          </button>
          <button type="button" className="game-chip-btn" onClick={handleCheck}>
            ✓ Kiểm tra
          </button>
          <button type="button" className="btn btn-primary" onClick={() => startLevel(level)}>
            Ván mới
          </button>
        </div>
      </div>

      <div className="p-4">
        {solved && (
          <div className="game-status-banner is-win mb-3">
            <span>
              🎉 Chính xác! Bạn đã giải xong cấp {level}. Bấm “Cấp tiếp theo” để thử thách hơn.
            </span>
            <button type="button" className="btn btn-primary" onClick={() => startLevel(level + 1)}>
              Cấp tiếp theo →
            </button>
          </div>
        )}

        <div className="mm-layout">
          <div className="mm-board-wrap">
            <div className="mm-board" role="grid" aria-label="Bảng phép tính chéo 3x3">
              {[0, 1, 2].map((r) => (
                <Fragment key={`row-${r}`}>
                  <div className="mm-line" role="row">
                    {[0, 1, 2].map((c) => (
                      <Fragment key={cellKey(r, c)}>
                        <button
                          type="button"
                          role="gridcell"
                          data-mm-cell={cellKey(r, c)}
                          className={cellClass(r, c)}
                          onClick={() => handleCellClick(r, c)}
                          aria-label={`Ô hàng ${r + 1} cột ${c + 1}${
                            board[r]?.[c] !== null ? `, đang là ${board[r]?.[c]}` : ', trống'
                          }`}
                        >
                          {board[r]?.[c] ?? ''}
                        </button>
                        {c < 2 && (
                          <span className="mm-op" aria-hidden="true">
                            {puzzle.rowOps[r]?.[c] ?? '+'}
                          </span>
                        )}
                      </Fragment>
                    ))}
                    <span className="mm-eq" aria-hidden="true">
                      =
                    </span>
                    <span
                      className={`mm-result${
                        rowEquation(r) !== '' && rowEquation(r) === String(puzzle.rowResults[r])
                          ? ' is-ok'
                          : ''
                      }`}
                    >
                      {puzzle.rowResults[r]}
                    </span>
                  </div>

                  {r < 2 && (
                    <div className="mm-line mm-line--colops" aria-hidden="true">
                      {[0, 1, 2].map((c) => (
                        <Fragment key={`colop-${r}-${c}`}>
                          <span className="mm-op">{puzzle.colOps[c]?.[r] ?? '+'}</span>
                          {c < 2 && <span className="mm-op mm-op--ghost" />}
                        </Fragment>
                      ))}
                      <span className="mm-eq mm-eq--ghost" />
                      <span className="mm-result mm-result--ghost" />
                    </div>
                  )}
                </Fragment>
              ))}

              <div className="mm-line mm-line--colres" aria-hidden="true">
                {[0, 1, 2].map((c) => (
                  <Fragment key={`colres-${c}`}>
                    <span
                      className={`mm-result${
                        colEquation(c) !== '' && colEquation(c) === String(puzzle.colResults[c])
                          ? ' is-ok'
                          : ''
                      }`}
                    >
                      {puzzle.colResults[c]}
                    </span>
                    {c < 2 && <span className="mm-op mm-op--ghost" />}
                  </Fragment>
                ))}
                <span className="mm-eq mm-eq--ghost" />
                <span className="mm-result mm-result--ghost" />
              </div>
            </div>

            <p className="mm-progress">
              Đã điền {filledCount}/9 ô · {check.correct.length} ô đúng
              {check.empty.length === 0 && check.wrong.length > 0
                ? ' · còn ô sai, bấm “Kiểm tra” để xem ô nào'
                : ''}
            </p>
          </div>

          <aside className="mm-side">
            <div className="mm-tray">
              <h4 className="mm-tray__title">Khay số</h4>
              <div className="mm-tray__grid">
                {puzzle.tiles.map((value) => {
                  const used = usedValues.has(value);
                  return (
                    <button
                      key={value}
                      type="button"
                      className={`mm-tile${used ? ' is-used' : ''}${
                        selectedTile === value ? ' is-selected' : ''
                      }`}
                      onClick={() => handleTileClick(value)}
                      onPointerDown={(e) => onTilePointerDown(e, value)}
                      onPointerMove={onTilePointerMove}
                      onPointerUp={onTilePointerUp}
                      onPointerCancel={onTilePointerCancel}
                      aria-label={`Số ${value}${used ? ' (đã dùng)' : ''}`}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
              <p className="mm-tray__hint">
                Kéo số vào ô, hoặc chạm số rồi chạm ô. Chạm vào ô đã điền để lấy số về khay.
              </p>
            </div>

            <div className="mm-guide">
              <h4 className="mm-guide__title">📘 Cách chơi</h4>
              <ul className="mm-guide__list">
                <li>Mỗi hàng ngang là một phép tính, kết quả in bên phải dấu “=”.</li>
                <li>Mỗi cột dọc cũng là một phép tính, kết quả in ở dòng cuối.</li>
                <li>
                  Nhân và chia làm trước, cộng trừ làm sau (ví dụ <strong>2 + 3 × 4 = 14</strong>).
                </li>
                <li>Chín số 1–9, mỗi số dùng đúng một lần, không bỏ số nào.</li>
                <li>Bí quá thì bấm 💡 Gợi ý — mỗi ván được 3 lượt.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {drag && (
        <div className="mm-drag-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          {drag.value}
        </div>
      )}
    </div>
  );
}
