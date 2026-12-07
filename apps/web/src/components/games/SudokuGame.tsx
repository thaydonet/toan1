import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng } from '../../lib/games/edu-games-engine';
import {
  findSudokuConflicts,
  generateSudoku,
  getSudokuHint,
  isSudokuSolved,
  type SudokuDifficulty,
  type SudokuPuzzleData,
} from '../../lib/games/sudoku-engine';
import { consumeBooster, type RewardAwardInput } from '../../lib/games/rewards';

interface SudokuGameProps {
  hintBoosterCount: number;
  onReward: (input: RewardAwardInput) => void;
  onBoosterUsed: () => void;
}

export function SudokuGame({ hintBoosterCount, onReward, onBoosterUsed }: SudokuGameProps) {
  const [difficulty, setDifficulty] = useState<SudokuDifficulty>('easy');
  const [data, setData] = useState<SudokuPuzzleData>(() =>
    generateSudoku('easy', createSeededRng('sudoku-ssr')),
  );
  const [grid, setGrid] = useState<number[][]>(() => data.puzzle.map((r) => [...r]));
  const [notes, setNotes] = useState<Record<string, number[]>>({});
  const [noteMode, setNoteMode] = useState(false);
  const [selected, setSelected] = useState<{ r: number; c: number } | null>({ r: 0, c: 0 });
  const [freeHints, setFreeHints] = useState(2);
  const [seconds, setSeconds] = useState(0);
  const [undoStack, setUndoStack] = useState<number[][][]>([]);
  const [solved, setSolved] = useState(false);

  const rewardedRef = useRef(false);

  const conflicts = useMemo(() => findSudokuConflicts(grid), [grid]);

  const startNew = useCallback((diff: SudokuDifficulty) => {
    const next = generateSudoku(diff);
    rewardedRef.current = false;
    setDifficulty(diff);
    setData(next);
    setGrid(next.puzzle.map((r) => [...r]));
    setNotes({});
    setUndoStack([]);
    setFreeHints(2);
    setSeconds(0);
    setSolved(false);
    setSelected({ r: 0, c: 0 });
  }, []);

  useEffect(() => {
    startNew('easy');
  }, [startNew]);

  useEffect(() => {
    if (solved) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [solved]);

  const updateCell = useCallback(
    (r: number, c: number, num: number) => {
      if (solved) return;
      if ((data.puzzle[r]?.[c] ?? 0) !== 0) return;

      if (noteMode && num !== 0) {
        const key = `${r},${c}`;
        setNotes((prev) => {
          const existing = prev[key] ?? [];
          const nextNums = existing.includes(num)
            ? existing.filter((n) => n !== num)
            : [...existing, num].sort((a, b) => a - b);
          return { ...prev, [key]: nextNums };
        });
        return;
      }

      setUndoStack((prev) => [...prev.slice(-20), grid.map((row) => [...row])]);
      const nextGrid = grid.map((row) => [...row]);
      nextGrid[r]![c] = num;
      setGrid(nextGrid);

      if (num !== 0) {
        const key = `${r},${c}`;
        setNotes((prev) => {
          if (!prev[key]) return prev;
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
      }

      if (isSudokuSolved(nextGrid) && !rewardedRef.current) {
        rewardedRef.current = true;
        setSolved(true);
        const pts = difficulty === 'hard' ? 180 : difficulty === 'medium' ? 130 : 90;
        onReward({
          category: 'entertainment',
          gameId: 'sudoku',
          points: pts,
          coins: Math.round(pts / 4),
          stars: difficulty === 'hard' ? 5 : 3,
          won: true,
        });
      }
    },
    [data.puzzle, difficulty, grid, noteMode, onReward, solved],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selected || solved) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key >= '1' && e.key <= '9') {
        updateCell(selected.r, selected.c, Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        updateCell(selected.r, selected.c, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected((s) => (s ? { r: (s.r + 8) % 9, c: s.c } : { r: 0, c: 0 }));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected((s) => (s ? { r: (s.r + 1) % 9, c: s.c } : { r: 0, c: 0 }));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelected((s) => (s ? { r: s.r, c: (s.c + 8) % 9 } : { r: 0, c: 0 }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelected((s) => (s ? { r: s.r, c: (s.c + 1) % 9 } : { r: 0, c: 0 }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected, solved, updateCell]);

  const handleHint = () => {
    if (solved) return;
    if (freeHints <= 0) {
      if (hintBoosterCount <= 0) return;
      const used = consumeBooster('sudokuHint');
      if (!used.ok) return;
      onBoosterUsed();
    } else {
      setFreeHints((h) => h - 1);
    }

    const hint = getSudokuHint(grid, data.solution);
    if (!hint) return;
    setSelected({ r: hint.r, c: hint.c });
    const nextGrid = grid.map((row) => [...row]);
    nextGrid[hint.r]![hint.c] = hint.value;
    setGrid(nextGrid);

    if (isSudokuSolved(nextGrid) && !rewardedRef.current) {
      rewardedRef.current = true;
      setSolved(true);
      const pts = difficulty === 'hard' ? 160 : difficulty === 'medium' ? 115 : 80;
      onReward({
        category: 'entertainment',
        gameId: 'sudoku',
        points: pts,
        coins: Math.round(pts / 4),
        stars: 3,
        won: true,
      });
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || solved) return;
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    setGrid(prev);
    setUndoStack((s) => s.slice(0, -1));
  };

  const selectedVal = selected ? (grid[selected.r]?.[selected.c] ?? 0) : 0;
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div>
          <h3 className="m-0 text-lg font-extrabold">🔢 Sudoku 9×9</h3>
          <p className="m-0 text-xs text-muted">
            Điền các số 1–9 sao cho mỗi hàng, cột và khối 3×3 không trùng nhau.
          </p>
        </div>
        <div className="game-toolbar__controls">
          {(['easy', 'medium', 'hard'] as const).map((d) => (
            <button
              key={d}
              type="button"
              className={`game-chip-btn ${difficulty === d ? 'is-active' : ''}`}
              onClick={() => startNew(d)}
            >
              {d === 'easy' ? 'Dễ' : d === 'medium' ? 'Trung bình' : 'Khó'}
            </button>
          ))}
          <button type="button" className="btn btn-primary" onClick={() => startNew(difficulty)}>
            Bảng mới
          </button>
        </div>
      </div>

      <div className="p-4">
        <div
          className={`game-status-banner mb-4 ${solved ? 'is-win' : conflicts.size > 0 ? 'is-warn' : ''}`}
        >
          <span>
            {solved
              ? `🎉 Hoàn thành Sudoku trong ${mins}:${secs}! Đã cộng điểm & xu`
              : conflicts.size > 0
                ? '⚠️ Có ô bị trùng số ở hàng, cột hoặc khối 3×3!'
                : 'Chọn ô trống rồi nhấn số 1–9 bên dưới (hoặc bàn phím)'}
          </span>
          <span className="mono text-sm">
            ⏱️ {mins}:{secs}
          </span>
        </div>

        <div className="sudoku-layout">
          <div className="sudoku-grid" role="grid" aria-label="Bảng Sudoku 9x9">
            {grid.map((row, r) =>
              row.map((val, c) => {
                const isGiven = (data.puzzle[r]?.[c] ?? 0) !== 0;
                const isSelected = selected?.r === r && selected?.c === c;
                const isSame = selectedVal !== 0 && val === selectedVal && !isSelected;
                const isRelated =
                  selected !== null &&
                  !isSelected &&
                  (selected.r === r ||
                    selected.c === c ||
                    (Math.floor(selected.r / 3) === Math.floor(r / 3) &&
                      Math.floor(selected.c / 3) === Math.floor(c / 3)));
                const isConflict = conflicts.has(`${r},${c}`);
                const cellNotes = notes[`${r},${c}`] ?? [];

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    className={`sudoku-cell ${c === 2 || c === 5 ? 'is-box-right' : ''} ${
                      r === 2 || r === 5 ? 'is-box-bottom' : ''
                    } ${isGiven ? 'is-given' : ''} ${isRelated ? 'is-related' : ''} ${
                      isSame ? 'is-same' : ''
                    } ${isSelected ? 'is-selected' : ''} ${isConflict ? 'is-conflict' : ''}`}
                    onClick={() => setSelected({ r, c })}
                    aria-label={`Ô hàng ${r + 1} cột ${c + 1}${val ? ` số ${val}` : ' trống'}`}
                  >
                    {val !== 0 ? (
                      val
                    ) : cellNotes.length > 0 ? (
                      <span className="sudoku-notes">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                          <span key={n}>{cellNotes.includes(n) ? n : ''}</span>
                        ))}
                      </span>
                    ) : null}
                  </button>
                );
              }),
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div className="sudoku-numpad" role="group" aria-label="Bàn phím số Sudoku">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  type="button"
                  className="sudoku-num-btn"
                  onClick={() => selected && updateCell(selected.r, selected.c, num)}
                >
                  {num}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={`game-chip-btn ${noteMode ? 'is-active' : ''}`}
                onClick={() => setNoteMode((p) => !p)}
              >
                ✏️ Nháp: {noteMode ? 'Bật' : 'Tắt'}
              </button>
              <button
                type="button"
                className="game-chip-btn"
                onClick={() => selected && updateCell(selected.r, selected.c, 0)}
              >
                🧹 Xóa ô
              </button>
              <button
                type="button"
                className="game-chip-btn"
                disabled={undoStack.length === 0 || solved}
                onClick={handleUndo}
              >
                ↩ Hoàn tác
              </button>
              <button
                type="button"
                className="game-chip-btn"
                disabled={(freeHints <= 0 && hintBoosterCount <= 0) || solved}
                onClick={handleHint}
              >
                💡 Gợi ý ({freeHints > 0 ? `${freeHints} free` : `${hintBoosterCount} túi`})
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
