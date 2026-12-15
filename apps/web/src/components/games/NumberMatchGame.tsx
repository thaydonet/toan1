import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createSeededRng } from '../../lib/games/edu-games-engine';
import {
  NUMBER_MATCH_CLEAR_BONUS,
  NUMBER_MATCH_COLS,
  addRemainingNumbers,
  countRemaining,
  createNumberMatchState,
  findHint,
  findPartners,
  getCellPosition,
  removePair,
  useHint,
  type NumberMatchState,
} from '../../lib/games/number-match-engine';
import type { RewardAwardInput } from '../../lib/games/rewards';

interface NumberMatchGameProps {
  onReward: (input: RewardAwardInput) => void;
}

const MAX_UNDO = 20;
const BEST_KEY = 'toan1:number-match-best';

export function NumberMatchGame({ onReward }: NumberMatchGameProps) {
  const [state, setState] = useState<NumberMatchState>(() =>
    createNumberMatchState(createSeededRng('number-match-ssr')),
  );
  const [bestScore, setBestScore] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [hintPair, setHintPair] = useState<{ from: number; to: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [lastGain, setLastGain] = useState(0);
  const [gainSeq, setGainSeq] = useState(0);
  const [history, setHistory] = useState<NumberMatchState[]>([]);
  const rewardedRef = useRef(false);

  useEffect(() => {
    setState(createNumberMatchState());
    try {
      const saved = Number(window.localStorage.getItem(BEST_KEY) || 0);
      if (saved > 0) setBestScore(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const partners = useMemo(
    () => (selected === null ? [] : findPartners(state.cells, selected)),
    [selected, state.cells],
  );
  const partnerSet = useMemo(() => new Set(partners), [partners]);
  const hasMovesNow = useMemo(() => findHint(state.cells) !== null, [state.cells]);
  const remaining = countRemaining(state.cells);

  const rows = useMemo(() => {
    const result: Array<Array<{ index: number; value: number | null }>> = [];
    for (let start = 0; start < state.cells.length; start += NUMBER_MATCH_COLS) {
      const row: Array<{ index: number; value: number | null }> = [];
      for (let c = 0; c < NUMBER_MATCH_COLS && start + c < state.cells.length; c += 1) {
        row.push({ index: start + c, value: state.cells[start + c] ?? null });
      }
      result.push(row);
    }
    return result;
  }, [state.cells]);

  const rememberBest = useCallback(
    (score: number) => {
      if (score > bestScore) {
        setBestScore(score);
        try {
          window.localStorage.setItem(BEST_KEY, String(score));
        } catch {
          /* ignore */
        }
      }
    },
    [bestScore],
  );

  const maybeRewardFinish = useCallback(
    (next: NumberMatchState) => {
      if (rewardedRef.current || next.status === 'playing') return;
      rewardedRef.current = true;
      if (next.status === 'won') {
        onReward({
          category: 'entertainment',
          gameId: 'number-match',
          points: 150,
          coins: 40,
          stars: 5,
          won: true,
        });
      } else if (next.score >= 200) {
        onReward({
          category: 'entertainment',
          gameId: 'number-match',
          points: 25,
          coins: 8,
          stars: 1,
          won: false,
        });
      }
    },
    [onReward],
  );

  const pushHistory = useCallback(() => {
    setHistory((prev) => [...prev.slice(-(MAX_UNDO - 1)), state]);
  }, [state]);

  const handleRestart = () => {
    rewardedRef.current = false;
    setHistory([]);
    setSelected(null);
    setHintPair(null);
    setMessage(null);
    setLastGain(0);
    setState(createNumberMatchState());
  };

  const handleCellClick = (index: number) => {
    if (state.status !== 'playing') return;
    const value = state.cells[index];
    if (value === null || value === undefined) return;

    setHintPair(null);

    if (selected === null) {
      setSelected(index);
      setMessage(null);
      return;
    }
    if (selected === index) {
      setSelected(null);
      return;
    }

    if (!partnerSet.has(index)) {
      const selectedValue = state.cells[selected];
      setMessage(
        `Chưa ghép được ${selectedValue} với ${value}: cần hai số bằng nhau hoặc tổng bằng 10, nối theo hàng ngang, hàng dọc, chéo liền kề hoặc vòng sang hàng sau.`,
      );
      setSelected(index);
      return;
    }

    pushHistory();
    const res = removePair(state, selected, index);
    if (!res.removed) {
      setSelected(index);
      return;
    }
    setState(res.state);
    setSelected(null);
    setLastGain(res.gained);
    setGainSeq((n) => n + 1);
    rememberBest(res.state.score);

    const a = value;
    const b = state.cells[selected];
    const pairLabel = a === b ? `${a} = ${b}` : `${b} + ${a} = 10`;
    const notes: string[] = [`Ghép ${pairLabel}`];
    if (res.connection === 'far') notes.push('nối xa +4');
    if (res.rowsCleared > 0)
      notes.push(`xoá trọn ${res.rowsCleared} hàng +${res.rowsCleared * 10}`);
    if (res.state.status === 'won') notes.push(`xoá sạch bàn +${NUMBER_MATCH_CLEAR_BONUS}!`);
    setMessage(`${notes.join(' · ')} (+${res.gained})`);

    maybeRewardFinish(res.state);
  };

  const handleAddRemaining = () => {
    if (state.status !== 'playing') return;
    pushHistory();
    const res = addRemainingNumbers(state);
    if (!res.added) return;
    setState(res.state);
    setSelected(null);
    setHintPair(null);
    setMessage(`Đã thêm ${res.addedCount} số còn lại vào cuối bàn.`);
    maybeRewardFinish(res.state);
  };

  const handleHint = () => {
    if (state.status !== 'playing' || state.hintsLeft <= 0) return;
    pushHistory();
    const res = useHint(state);
    if (!res.hint) {
      setMessage('Không còn cặp nào ghép được — hãy dùng nút Thêm hàng số.');
      return;
    }
    setState(res.state);
    setHintPair({ from: res.hint.from, to: res.hint.to });
    setSelected(null);
    setMessage('Đây là một cặp ghép được — bấm vào hai ô được khoanh vàng.');
  };

  const handleUndo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setState(last);
    setHistory((prev) => prev.slice(0, -1));
    setSelected(null);
    setHintPair(null);
    setLastGain(0);
    rewardedRef.current = false;
    setMessage('Đã hoàn lại nước vừa rồi.');
  };

  const statusMessage =
    state.status === 'won'
      ? '🏆 Thắng rồi! Bạn đã xoá sạch bàn số. Nhấn Chơi lại để phá kỷ lục!'
      : state.status === 'lost'
        ? 'Hết nước đi và đã hết lượt thêm số. Nhấn Chơi lại để thử vận may khác!'
        : null;

  return (
    <div className="game-stage-panel">
      <div className="game-toolbar">
        <div>
          <h3 className="m-0 text-lg font-extrabold">🔟 Number Match — Ghép số tổng bằng 10</h3>
          <p className="m-0 text-xs text-muted">
            Chạm hai số <strong>bằng nhau</strong> (6 – 6) hoặc <strong>cộng lại bằng 10</strong> (3
            + 7) ở các ô nối được để xoá chúng khỏi bàn.
          </p>
        </div>
        <div className="game-toolbar__controls">
          <span className="badge badge--secondary">Điểm: {state.score}</span>
          <span className="badge">Kỷ lục: {bestScore}</span>
          <span className="badge badge--secondary">Còn lại: {remaining} số</span>
          <button
            type="button"
            className="game-chip-btn"
            disabled={history.length === 0}
            onClick={handleUndo}
          >
            ↩ Hoàn nước{history.length > 0 ? ` (${history.length})` : ''}
          </button>
          <button type="button" className="btn btn-primary" onClick={handleRestart}>
            Chơi lại
          </button>
        </div>
      </div>

      <div className="p-4 text-center">
        {statusMessage && (
          <div
            className={`game-status-banner mb-3 ${state.status === 'won' ? 'is-win' : 'is-warn'}`}
            role="status"
          >
            <span>{statusMessage}</span>
          </div>
        )}

        <div className="g2048-status" aria-live="polite">
          {message ? (
            <span className="g2048-merge-hint">{message}</span>
          ) : (
            <span className="g2048-merge-hint">
              {selected === null
                ? 'Chạm vào một số để xem các số ghép được với nó'
                : 'Đã chọn — các ô xanh lá là số ghép được, chạm vào một ô đó để xoá cả cặp'}
            </span>
          )}
          {lastGain > 0 && (
            <span key={gainSeq} className="g2048-gain-pop">
              +{lastGain}
            </span>
          )}
        </div>

        <div className="nm-board" role="grid" aria-label="Bàn Number Match 9 cột">
          {rows.map((row, rowIndex) => (
            <div className="nm-row" role="row" key={rowIndex}>
              {row.map(({ index, value }) => {
                if (value === null) {
                  return <span key={index} className="nm-cell nm-cell--empty" aria-hidden="true" />;
                }
                const { row: r, col: c } = getCellPosition(index);
                const classes = [
                  'nm-cell',
                  selected === index ? 'is-selected' : '',
                  partnerSet.has(index) ? 'is-partner' : '',
                  hintPair && (hintPair.from === index || hintPair.to === index) ? 'is-hint' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <button
                    key={index}
                    type="button"
                    className={classes}
                    data-val={value}
                    role="gridcell"
                    aria-label={`Ô hàng ${r + 1} cột ${c + 1}, số ${value}`}
                    aria-pressed={selected === index}
                    disabled={state.status !== 'playing'}
                    onClick={() => handleCellClick(index)}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="nm-actions">
          <button
            type="button"
            className="game-chip-btn"
            disabled={state.status !== 'playing' || state.addsLeft <= 0 || remaining === 0}
            onClick={handleAddRemaining}
            title="Chép các số còn lại xuống cuối bàn thành hàng mới"
          >
            ＋ Thêm hàng số ({state.addsLeft})
          </button>
          <button
            type="button"
            className="game-chip-btn"
            disabled={state.status !== 'playing' || state.hintsLeft <= 0 || !hasMovesNow}
            onClick={handleHint}
            title="Khoanh một cặp ghép được"
          >
            💡 Gợi ý ({state.hintsLeft})
          </button>
          <button type="button" className="game-chip-btn" onClick={handleRestart}>
            🔄 Ván mới
          </button>
        </div>

        <div className="g2048-guide">
          <h4 className="g2048-guide__title">📘 Cách chơi Number Match</h4>
          <p className="g2048-guide__text">
            Xoá hết các số trên bàn để thắng. Mỗi lượt chạm hai số <strong>bằng nhau</strong> (4 –
            4) hoặc <strong>tổng bằng 10</strong> (2 + 8, 5 + 5...) ở hai ô nối được:
          </p>
          <div className="g2048-guide__grid">
            <span className="g2048-guide__chip">↔ Hàng ngang liền kề</span>
            <span className="g2048-guide__chip">↕ Cột dọc</span>
            <span className="g2048-guide__chip">⤢ Chéo liền kề</span>
            <span className="g2048-guide__chip">↵ Cuối hàng → đầu hàng sau</span>
            <span className="g2048-guide__chip">Qua ô đã xoá ở cùng hàng/cột</span>
          </div>
          <ul className="g2048-guide__tips">
            <li>
              <strong>Điểm:</strong> mỗi cặp +10; nối xa (qua ô trống hoặc vòng hàng) +4; xoá trọn
              một hàng +10; xoá sạch bàn thưởng lớn +150.
            </li>
            <li>
              <strong>Hết nước?</strong> Bấm ＋ Thêm hàng số ({state.addsLeft} lượt) để chép các số
              còn lại xuống cuối bàn — chỉ còn {state.addsLeft} lượt, hãy tính kỹ.
            </li>
            <li>
              <strong>Mẹo:</strong> ưu tiên xoá các số ở giữa hàng/cột trước để mở đường nối xa cho
              những số còn lại; giữ lại các cặp 5 – 5 và 9 – 1 làm “cầu nối” cuối hàng.
            </li>
            <li>
              Bí quá thì bấm 💡 Gợi ý ({state.hintsLeft} lượt) hoặc ↩ Hoàn nước (lùi tối đa{' '}
              {MAX_UNDO} bước).
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
