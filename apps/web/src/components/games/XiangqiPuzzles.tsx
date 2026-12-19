import { useEffect, useMemo, useRef, useState } from 'react';
import {
  analyzeXiangqiMove,
  applyXiangqiMove,
  cloneXiangqiBoard,
  formatXiangqiMove,
  getAllLegalXiangqiMoves,
  getLegalXiangqiMoves,
  getXiangqiStatus,
  type XiangqiCoord,
  type XiangqiMove,
  type XiangqiState,
} from '../../lib/games/xiangqi-engine';
import {
  XIANGQI_PUZZLES,
  XIANGQI_PUZZLE_TIERS,
  type XiangqiPuzzle,
} from '../../lib/games/xiangqi-puzzles';
import { awardGameReward } from '../../lib/games/rewards';
import { XiangqiBoardShell } from './XiangqiBoardShell';
import './xiangqi-arena.css';

const SOLVED_KEY = 'toan1:xq-puzzles:v3';
const AI_DELAY_MS = 220;

type PuzzlePhase = 'playing' | 'ai' | 'won' | 'lost';
type WinOutcome = 'mate' | 'held';

interface PuzzleSnapshot {
  state: XiangqiState;
  playerMoves: number;
  lastMove: XiangqiMove | null;
}

function readSolved(): Set<string> {
  try {
    const raw = localStorage.getItem(SOLVED_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

function startState(puzzle: XiangqiPuzzle): XiangqiState {
  return { board: cloneXiangqiBoard(puzzle.board), turn: puzzle.side, moveCount: 1 };
}

function mateMoves(puzzle: XiangqiPuzzle): XiangqiMove[] {
  const state = startState(puzzle);
  return getAllLegalXiangqiMoves(state).filter((move) => {
    const status = getXiangqiStatus(applyXiangqiMove(state, move));
    return status === 'checkmate' || status === 'stalemate';
  });
}

function starsText(stars: number): string {
  return '★'.repeat(stars) + '☆'.repeat(Math.max(0, 5 - stars));
}

function moveText(state: XiangqiState, move: XiangqiMove): string {
  const piece = state.board[move.from.r]?.[move.from.c];
  if (!piece) {
    return `(${move.from.c + 1},${move.from.r + 1}) → (${move.to.c + 1},${move.to.r + 1})`;
  }
  return formatXiangqiMove(move, piece);
}

export function XiangqiPuzzles() {
  const [activeId, setActiveId] = useState(XIANGQI_PUZZLES[0]!.id);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => new Set());
  const [state, setState] = useState<XiangqiState>(() => startState(XIANGQI_PUZZLES[0]!));
  const [selected, setSelected] = useState<XiangqiCoord | null>(null);
  const [lastMove, setLastMove] = useState<XiangqiMove | null>(null);
  const [animateSeq, setAnimateSeq] = useState(0);
  const [hintMove, setHintMove] = useState<XiangqiMove | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [phase, setPhase] = useState<PuzzlePhase>('playing');
  const [winOutcome, setWinOutcome] = useState<WinOutcome | null>(null);
  const [playerMoves, setPlayerMoves] = useState(0);
  const [history, setHistory] = useState<PuzzleSnapshot[]>([]);
  const aiTimerRef = useRef<number | null>(null);
  const usedAnswerRef = useRef(false);

  const puzzle = XIANGQI_PUZZLES.find((item) => item.id === activeId) ?? XIANGQI_PUZZLES[0]!;
  const isDrawGoal = puzzle.objective === 'draw';
  const matingMoves = useMemo(() => mateMoves(puzzle), [puzzle]);
  const legalMoves = useMemo(
    () => (selected ? getLegalXiangqiMoves(state, selected.r, selected.c) : []),
    [state, selected],
  );
  const solvedCount = solvedIds.size;

  const clearAiTimer = () => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  };

  useEffect(() => {
    setSolvedIds(readSolved());
    return () => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    };
  }, []);

  const persistSolved = (id: string) => {
    setSolvedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem(SOLVED_KEY, JSON.stringify([...next]));
      } catch {
        /* ignore storage failures */
      }
      return next;
    });
  };

  const loadPuzzle = (next: XiangqiPuzzle) => {
    clearAiTimer();
    usedAnswerRef.current = false;
    setActiveId(next.id);
    setState(startState(next));
    setSelected(null);
    setLastMove(null);
    setAnimateSeq(0);
    setHintMove(null);
    setFeedback(null);
    setPhase('playing');
    setWinOutcome(null);
    setPlayerMoves(0);
    setHistory([]);
  };

  const restart = () => loadPuzzle(puzzle);

  const finishSolved = (
    finalState: XiangqiState,
    finalMove: XiangqiMove,
    outcome: WinOutcome = 'mate',
  ) => {
    setState(finalState);
    setSelected(null);
    setLastMove(finalMove);
    setAnimateSeq((value) => value + 1);
    setHintMove(null);
    setPhase('won');
    setWinOutcome(outcome);
    const firstTime = !solvedIds.has(puzzle.id);
    persistSolved(puzzle.id);
    if (firstTime && !usedAnswerRef.current) {
      const base = puzzle.tier === 'de' ? 35 : puzzle.tier === 'kho' ? 100 : 160;
      const reward = awardGameReward({
        category: 'entertainment',
        gameId: 'xiangqi',
        points: base + puzzle.stars * 10,
        coins: 6 + puzzle.stars * 2,
        stars: 1,
        won: true,
      });
      setFeedback(
        outcome === 'held'
          ? `🏆 Cầm hòa thành công! +${reward.addedPoints} điểm, +${reward.addedCoins} xu, +${reward.addedStars} ⭐`
          : `🏆 Chiếu hết! +${reward.addedPoints} điểm, +${reward.addedCoins} xu, +${reward.addedStars} ⭐`,
      );
    } else {
      setFeedback(
        outcome === 'held'
          ? '🏆 Đã trụ vững tới giới hạn — thế cờ được tính giải (cầm hòa).'
          : '🏆 Chiếu hết! Thế cờ đã được giải.',
      );
    }
  };

  const playPlayerMove = (move: XiangqiMove) => {
    if (phase !== 'playing' || state.turn !== puzzle.side) return;

    const next = applyXiangqiMove(state, move);
    const nextStatus = getXiangqiStatus(next);
    const isMate = nextStatus === 'checkmate' || nextStatus === 'stalemate';

    // Thế nhập môn chỉ nhận đúng nước chiếu hết, tránh làm mất thế cờ.
    if (puzzle.mateIn === 1 && !isMate) {
      setFeedback('❌ Nước này chưa phải chiếu hết. Thử lại nhé!');
      return;
    }

    const movesPlayed = playerMoves + 1;
    const snapshot: PuzzleSnapshot = { state, playerMoves, lastMove };
    setHistory((prev) => [...prev, snapshot]);
    setState(next);
    setSelected(null);
    setLastMove(move);
    setAnimateSeq((value) => value + 1);
    setHintMove(null);

    if (isMate) {
      setPlayerMoves(movesPlayed);
      finishSolved(next, move);
      return;
    }

    setPlayerMoves(movesPlayed);
    if (movesPlayed >= puzzle.mateIn && !isDrawGoal) {
      setPhase('lost');
      setFeedback(
        `⏳ Đã dùng hết ${puzzle.mateIn} nước mà chưa chiếu hết. Bấm “Chơi lại” hoặc “Đi lại” để thử phương án khác.`,
      );
      return;
    }

    setPhase('ai');
    setFeedback(
      nextStatus === 'check'
        ? '⚠️ Chiếu Tướng! Máy đang tìm cách hóa giải…'
        : '🤖 Máy đang tính nước đáp trả…',
    );

    const baseState = next;
    const timer = window.setTimeout(() => {
      aiTimerRef.current = null;
      const difficulty = puzzle.tier === 'rat-kho' ? 'medium' : 'easy';
      const analysis = analyzeXiangqiMove(baseState, difficulty);
      if (!analysis.move) {
        setPhase('won');
        setFeedback('🏆 Đối phương không còn nước đi — bạn thắng thế cờ!');
        return;
      }

      const after = applyXiangqiMove(baseState, analysis.move);
      const afterStatus = getXiangqiStatus(after);

      if (afterStatus === 'checkmate' || afterStatus === 'stalemate') {
        setState(after);
        setSelected(null);
        setLastMove(analysis.move);
        setAnimateSeq((value) => value + 1);
        setPhase('lost');
        setFeedback('💥 Máy đã phản đòn và chiếu hết. Hãy đi lại hoặc thử phương án khác!');
        return;
      }

      if (movesPlayed >= puzzle.mateIn) {
        if (isDrawGoal) {
          finishSolved(after, analysis.move, 'held');
          return;
        }
        setState(after);
        setSelected(null);
        setLastMove(analysis.move);
        setAnimateSeq((value) => value + 1);
        setPhase('lost');
        setFeedback(
          `⏳ Đã dùng hết ${puzzle.mateIn} nước mà chưa chiếu hết. Bấm “Chơi lại” để thử lại.`,
        );
        return;
      }

      setState(after);
      setSelected(null);
      setLastMove(analysis.move);
      setAnimateSeq((value) => value + 1);
      setPhase('playing');
      setFeedback(
        afterStatus === 'check'
          ? '⚠️ Bạn đang bị chiếu! Hãy hóa giải trước khi tấn công.'
          : isDrawGoal
            ? `Nước ${movesPlayed}/${puzzle.mateIn} đã đi. Lượt của bạn — giữ thế cầm hòa hoặc tìm nước chiếu hết.`
            : `Nước ${movesPlayed}/${puzzle.mateIn} đã đi. Lượt của bạn — tìm nước chiếu hết.`,
      );
    }, AI_DELAY_MS);
    aiTimerRef.current = timer;
  };

  const handleCellClick = (r: number, c: number) => {
    if (phase !== 'playing' || state.turn !== puzzle.side) return;
    const piece = state.board[r]?.[c] ?? null;

    if (selected) {
      const match = legalMoves.find((move) => move.to.r === r && move.to.c === c);
      if (match) {
        playPlayerMove(match);
        return;
      }
    }

    if (piece && piece.color === puzzle.side) {
      if (selected?.r === r && selected?.c === c) {
        setSelected(null);
      } else {
        setSelected({ r, c });
      }
      setHintMove(null);
    } else {
      setSelected(null);
    }
  };

  const undo = () => {
    if (phase === 'ai' || history.length === 0) return;
    const snapshot = history[history.length - 1];
    if (!snapshot) return;
    clearAiTimer();
    usedAnswerRef.current = false;
    setState(snapshot.state);
    setPlayerMoves(snapshot.playerMoves);
    setLastMove(snapshot.lastMove);
    setHistory((prev) => prev.slice(0, -1));
    setSelected(null);
    setAnimateSeq(0);
    setHintMove(null);
    setPhase('playing');
    setWinOutcome(null);
    setFeedback('↩ Đã lùi một nước. Thử phương án khác nhé!');
  };

  const showHint = () => {
    if (phase !== 'playing') return;

    if (puzzle.mateIn === 1) {
      const move = matingMoves[0];
      if (!move) return;
      setHintMove(move);
      setSelected(move.from);
      setFeedback(`💡 ${puzzle.hint}`);
      return;
    }

    const difficulty = puzzle.tier === 'rat-kho' ? 'master' : 'hard';
    const analysis = analyzeXiangqiMove(state, difficulty);
    if (!analysis.move) return;
    setHintMove(analysis.move);
    setSelected(analysis.move.from);
    setFeedback(`💡 Gợi ý của máy: ${moveText(state, analysis.move)}. ${puzzle.hint}`);
  };

  const showAnswer = () => {
    if (phase !== 'playing') return;
    usedAnswerRef.current = true;

    if (puzzle.mateIn === 1) {
      const move = matingMoves[0];
      if (!move) return;
      finishSolved(applyXiangqiMove(state, move), move);
      setFeedback(`📖 Đáp án: ${moveText(state, move)}. Thế cờ đã được giải (không tính thưởng).`);
      return;
    }

    const difficulty = puzzle.tier === 'rat-kho' ? 'master' : 'hard';
    const analysis = analyzeXiangqiMove(state, difficulty);
    if (!analysis.move) return;
    setFeedback(`📖 Máy đi nước mạnh: ${moveText(state, analysis.move)}.`);
    playPlayerMove(analysis.move);
  };

  const goalText = isDrawGoal
    ? `Cầm hòa hoặc chiếu hết Tướng Đen trong tối đa ${puzzle.mateIn} nước. Sau mỗi nước của bạn, máy sẽ đáp trả; trụ vững tới giới hạn là giải xong.`
    : puzzle.mateIn === 1
      ? 'Chiếu hết Tướng Đen trong 1 nước. Quân Đỏ đi trước.'
      : `Chiếu hết Tướng Đen trong tối đa ${puzzle.mateIn} nước. Sau mỗi nước của bạn, máy sẽ đáp trả.`;

  return (
    <section className="xq-extra" id="co-the" aria-labelledby="co-the-title">
      <header className="xq-extra__head">
        <div>
          <span className="xq-extra__eyebrow">🏯 Góc luyện tập</span>
          <h2 id="co-the-title" className="xq-extra__title">
            Cờ thế — 10 thế cờ từ dễ đến giang hồ
          </h2>
          <p className="xq-extra__sub">
            3 thế <strong>nhập môn</strong>, 3 thế <strong>khó tối đa 10 nước</strong> và 4 thế{' '}
            <strong>rất khó</strong> tái hiện các thế cờ giang hồ kinh điển của Cờ tướng Trung Quốc.
            Theo dõi tiến độ {solvedCount}/10.
          </p>
        </div>
        <div className="xq-progress" aria-label={`Đã giải ${solvedCount} trên 10 thế cờ`}>
          <div className="xq-progress__bar" aria-hidden="true">
            <span style={{ width: `${(solvedCount / XIANGQI_PUZZLES.length) * 100}%` }} />
          </div>
          <span className="xq-progress__text">
            {solvedCount}/{XIANGQI_PUZZLES.length} thế đã giải
          </span>
        </div>
      </header>

      {XIANGQI_PUZZLE_TIERS.map((tier) => (
        <div className="xq-tier" key={tier.id}>
          <div className="xq-tier__head">
            <span className="xq-tier__badge">
              {tier.icon} {tier.label} · {tier.range}
            </span>
            <span className="xq-tier__note">{tier.note}</span>
          </div>
          <div className="xq-puzzle-grid" aria-label={`Thế cờ ${tier.label}`}>
            {XIANGQI_PUZZLES.filter((item) => item.tier === tier.id).map((item) => {
              const active = item.id === puzzle.id;
              const done = solvedIds.has(item.id);
              const globalIndex = XIANGQI_PUZZLES.findIndex((entry) => entry.id === item.id) + 1;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`xq-puzzle-card ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
                  onClick={() => loadPuzzle(item)}
                  aria-pressed={active}
                >
                  <span className="xq-puzzle-card__index">{done ? '✓' : globalIndex}</span>
                  <span className="xq-puzzle-card__body">
                    <span className="xq-puzzle-card__title">{item.title}</span>
                    <span className="xq-puzzle-card__meta">
                      {item.theme} ·{' '}
                      <span className="xq-puzzle-card__stars">{starsText(item.stars)}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="xq-puzzle-layout">
        <div className="xq-board-card">
          <XiangqiBoardShell
            board={state.board}
            selected={selected}
            legalMoves={legalMoves}
            lastMove={lastMove}
            hintMove={hintMove}
            onCellClick={handleCellClick}
            disabled={phase !== 'playing' || state.turn !== puzzle.side}
            animateSeq={animateSeq}
            ariaLabel={`Bàn cờ thế: ${puzzle.title}`}
          />

          <div className={`xq-puzzle-status ${phase === 'won' ? 'is-win' : ''}`}>
            <div className="xq-puzzle-status__main">
              {phase === 'won'
                ? winOutcome === 'held'
                  ? '🏆 Cầm hòa thành công! Bạn đã giải xong thế cờ.'
                  : '🏆 Chiếu hết! Bạn đã giải xong thế cờ.'
                : phase === 'lost'
                  ? '⏳ Chưa thành công — thử lại hoặc lùi nước.'
                  : phase === 'ai'
                    ? '🤖 Máy đang đáp trả…'
                    : `🔴 Lượt Đỏ — nước ${playerMoves + 1}/${puzzle.mateIn}`}
            </div>
            <div className="xq-puzzle-status__meta">
              {phase === 'lost' ? 'Hết giới hạn nước' : `Đã đi ${playerMoves}/${puzzle.mateIn}`} ·{' '}
              {starsText(puzzle.stars)}
            </div>
          </div>

          {feedback && (
            <div className="xq-puzzle-feedback" role="status">
              {feedback}
            </div>
          )}
        </div>

        <aside className="xq-puzzle-side">
          <div className="xq-panel xq-panel--puzzle">
            <h3 className="xq-panel__title">🎯 {puzzle.title}</h3>
            <p className="xq-puzzle-goal">{goalText}</p>
            <ul className="xq-puzzle-facts">
              <li>Chủ đề: {puzzle.theme}</li>
              <li>Độ khó: {starsText(puzzle.stars)}</li>
              <li>Mục tiêu: {isDrawGoal ? 'Cầm hòa hoặc thắng' : 'Chiếu hết'}</li>
              <li>Giới hạn: {puzzle.mateIn === 1 ? '1 nước' : `${puzzle.mateIn} nước`}</li>
              <li>
                Trạng thái:{' '}
                {phase === 'won'
                  ? 'Đã giải'
                  : solvedIds.has(puzzle.id)
                    ? 'Đã từng giải'
                    : 'Chưa giải'}
              </li>
            </ul>
            {puzzle.origin && <p className="xq-puzzle-origin">📜 {puzzle.origin}</p>}
            <div className="xq-puzzle-actions">
              <button
                type="button"
                className="xq-chip"
                onClick={showHint}
                disabled={phase !== 'playing'}
              >
                💡 Gợi ý
              </button>
              <button
                type="button"
                className="xq-chip"
                onClick={showAnswer}
                disabled={phase !== 'playing'}
              >
                {puzzle.mateIn === 1 ? '📖 Xem đáp án' : '📖 Máy đi hộ'}
              </button>
              <button
                type="button"
                className="xq-chip"
                onClick={undo}
                disabled={phase === 'ai' || history.length === 0}
              >
                ↩ Đi lại
              </button>
              <button type="button" className="xq-chip" onClick={restart}>
                🔄 Chơi lại
              </button>
            </div>
            <p className="xq-panel__note">
              {isDrawGoal
                ? 'Thế cờ giang hồ kinh điển thường hòa với lối đánh chuẩn: bạn thắng nếu chiếu hết được máy, hoặc giữ được thế tới hết giới hạn nước mà không bị chiếu hết.'
                : 'Với thế nhiều nước, có thể có nhiều đường thắng. Miễn là bạn chiếu hết trong giới hạn nước, thế cờ được tính giải đúng.'}
            </p>
          </div>

          <div className="xq-panel xq-panel--rules">
            <h3 className="xq-panel__title">🧭 Cách chơi</h3>
            <ol className="xq-puzzle-steps">
              <li>Bấm vào quân Đỏ để chọn.</li>
              <li>Bấm ô đích có chấm xanh để đi.</li>
              <li>Thế 1 nước: đi đúng nước chiếu hết ngay.</li>
              <li>
                {isDrawGoal
                  ? 'Thế giang hồ: máy đáp trả, bạn giữ thế cầm hòa hoặc chiếu hết trong giới hạn nước.'
                  : 'Thế nhiều nước: máy đáp trả, bạn tiếp tục cho tới khi chiếu hết.'}
              </li>
              <li>Bí thì dùng Gợi ý, Đi lại hoặc Máy đi hộ.</li>
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
}
