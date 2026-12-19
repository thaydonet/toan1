import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  XIANGQI_PIECE_LABELS,
  findXiangqiGeneral,
  formatXiangqiMove,
  getXiangqiStatus,
  type XiangqiColor,
  type XiangqiCoord,
  type XiangqiDifficulty,
  type XiangqiMove,
  type XiangqiPiece,
  type XiangqiPieceType,
} from '../../lib/games/xiangqi-engine';
import {
  UPSIDE_DOWN_AI_MAX_CONSECUTIVE_CAPTURES,
  UPSIDE_DOWN_AI_MAX_CONSECUTIVE_CHECKS,
  UPSIDE_DOWN_MAX_CAPTURELESS_PLIES,
  chooseUpsideDownAiMove,
  countHiddenPieces,
  createUpsideDownLayout,
  getUpsideDownLegalMoves,
  getUpsideDownOutcome,
  getUpsideDownVariant,
  isHiddenMoveForbidden,
  playHiddenMove,
  type UpsideDownLayout,
} from '../../lib/games/xiangqi-upside-down';
import { awardGameReward } from '../../lib/games/rewards';
import { XiangqiBoardShell } from './XiangqiBoardShell';
import './xiangqi-arena.css';

type AiLevel = Extract<XiangqiDifficulty, 'easy' | 'medium' | 'hard'>;

const LEVELS: readonly { id: AiLevel; label: string; icon: string }[] = [
  { id: 'easy', label: 'Dễ', icon: '🌱' },
  { id: 'medium', label: 'Vừa', icon: '⚔️' },
  { id: 'hard', label: 'Khó', icon: '🔥' },
];

const ROWS = 10;
const COLS = 9;

interface HiddenSnapshot {
  layout: UpsideDownLayout;
  capturedByR: XiangqiPiece[];
  capturedByB: XiangqiPiece[];
  lastMove: XiangqiMove | null;
  moveLogLength: number;
}

interface HiddenMoveLog {
  notation: string;
  color: XiangqiColor;
  captured: XiangqiPiece | null;
  revealedAs: XiangqiPieceType | null;
  gaveCheck: boolean;
}

/**
 * Cờ úp:
 * - Hai Tướng ngửa mặt, đúng vị trí; 15 quân còn lại úp kín và xáo danh tính.
 * - Nước đầu tiên quân úp đi theo loại quân ở ô xuất phát của nó.
 * - Đi xong nước đầu, quân mới lật mặt để lộ danh tính thật rồi đi theo quân thật.
 * - Sĩ và Tượng được phép qua sông (Sĩ chiến, Tượng chiến).
 */
export function XiangqiUpsideDown() {
  const [level, setLevel] = useState<AiLevel>('medium');
  const [layout, setLayout] = useState<UpsideDownLayout>(() => createUpsideDownLayout(() => 0.5));
  const [selected, setSelected] = useState<XiangqiCoord | null>(null);
  const [history, setHistory] = useState<HiddenSnapshot[]>([]);
  const [moveLog, setMoveLog] = useState<HiddenMoveLog[]>([]);
  const [capturedByR, setCapturedByR] = useState<XiangqiPiece[]>([]);
  const [capturedByB, setCapturedByB] = useState<XiangqiPiece[]>([]);
  const [lastMove, setLastMove] = useState<XiangqiMove | null>(null);
  const [animateSeq, setAnimateSeq] = useState(0);
  const [aiThinking, setAiThinking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [revealAll, setRevealAll] = useState(false);

  const rewardedRef = useRef(false);
  const aiTimerRef = useRef<number | null>(null);
  /** Ván đầu người (Đỏ) đi trước; các ván sau luân phiên bên đi trước. */
  const starterRef = useRef<XiangqiColor>('r');

  const status = useMemo(
    () => getXiangqiStatus(layout.state, getUpsideDownVariant(layout)),
    [layout],
  );
  const outcome = useMemo(() => getUpsideDownOutcome(layout), [layout]);
  const finished = outcome.kind !== 'playing';
  const checkedGeneral = useMemo(
    () =>
      !finished && (status === 'check' || status === 'checkmate')
        ? findXiangqiGeneral(layout.state.board, layout.state.turn)
        : null,
    [status, layout.state, finished],
  );
  const legalMoves = useMemo(
    () =>
      selected
        ? getUpsideDownLegalMoves(layout, selected.r, selected.c).filter(
            (move) => !isHiddenMoveForbidden(layout, move),
          )
        : [],
    [layout, selected],
  );

  const showTruth = revealAll || finished;

  const displayBoard = useMemo(() => {
    if (!showTruth) return layout.state.board;
    const board = layout.state.board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const piece = board[r]?.[c];
        const truth = layout.truth[r]?.[c];
        if (piece && truth) piece.type = truth;
      }
    }
    return board;
  }, [layout, showTruth]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const resetGame = useCallback((startingTurn: XiangqiColor = 'r') => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    rewardedRef.current = false;
    setLayout(createUpsideDownLayout(Math.random, startingTurn));
    setSelected(null);
    setHistory([]);
    setMoveLog([]);
    setCapturedByR([]);
    setCapturedByB([]);
    setLastMove(null);
    setAnimateSeq(0);
    setAiThinking(false);
    setRevealAll(false);
    setToast(
      startingTurn === 'b'
        ? '🀄 Đã xáo 15 quân úp mỗi bên! Ván này máy (Đen) đi trước.'
        : '🀄 Đã xáo 15 quân úp mỗi bên! Ván này bạn (Đỏ) đi trước; quân úp đi theo vị trí xuất phát ở nước đầu.',
    );
  }, []);

  const startNewGame = useCallback(() => {
    const nextStarter: XiangqiColor = starterRef.current === 'r' ? 'b' : 'r';
    starterRef.current = nextStarter;
    resetGame(nextStarter);
  }, [resetGame]);

  // Chỉ xáo sau khi hydrate để bàn cờ render phía server không bị lệch.
  useEffect(() => {
    resetGame();
  }, [resetGame]);

  const commitMove = useCallback(
    (move: XiangqiMove) => {
      const moving = layout.state.board[move.from.r]?.[move.from.c] ?? null;
      if (!moving) return;
      if (isHiddenMoveForbidden(layout, move)) {
        setToast('🚫 Cấm chiếu Tướng liên tiếp 10 lần — hãy chọn nước khác.');
        return;
      }

      const result = playHiddenMove(layout, move);
      const nextLayout = result.layout;
      const notation = formatXiangqiMove(move, moving);
      const nextCapturedR =
        result.captured && moving.color === 'r' ? [...capturedByR, result.captured] : capturedByR;
      const nextCapturedB =
        result.captured && moving.color === 'b' ? [...capturedByB, result.captured] : capturedByB;

      const snapshot: HiddenSnapshot = {
        layout,
        capturedByR,
        capturedByB,
        lastMove,
        moveLogLength: moveLog.length,
      };

      setHistory((prev) => [...prev, snapshot]);
      setMoveLog((prev) => [
        ...prev,
        {
          notation,
          color: moving.color,
          captured: result.captured,
          revealedAs: result.revealedType,
          gaveCheck: result.gaveCheck,
        },
      ]);
      setLayout(nextLayout);
      setSelected(null);
      setLastMove(move);
      setAnimateSeq((value) => value + 1);
      setCapturedByR(nextCapturedR);
      setCapturedByB(nextCapturedB);

      const nextOutcome = getUpsideDownOutcome(nextLayout);
      if (nextOutcome.kind === 'playing' || rewardedRef.current) return;
      rewardedRef.current = true;

      if (nextOutcome.kind === 'draw') {
        const reward = awardGameReward({
          category: 'entertainment',
          gameId: 'xiangqi',
          points: 50,
          coins: 10,
          stars: 1,
          won: false,
        });
        setToast(
          `🤝 Hòa sau ${UPSIDE_DOWN_MAX_CAPTURELESS_PLIES} nước không ăn quân · +${reward.addedPoints} điểm, +${reward.addedCoins} xu, +${reward.addedStars} ⭐`,
        );
        return;
      }

      const playerWon = nextOutcome.winner === 'r';
      const reasonLabel =
        nextOutcome.reason === 'checkmate'
          ? 'chiếu hết'
          : nextOutcome.reason === 'stalemate'
            ? 'hết nước đi'
            : 'cấm chiếu 10 lần liên tiếp';
      const reward = playerWon
        ? awardGameReward({
            category: 'entertainment',
            gameId: 'xiangqi',
            points: level === 'hard' ? 180 : level === 'medium' ? 130 : 90,
            coins: 40,
            stars: 4,
            won: true,
          })
        : awardGameReward({
            category: 'entertainment',
            gameId: 'xiangqi',
            points: 30,
            coins: 8,
            stars: 1,
            won: false,
          });
      setToast(
        `${playerWon ? '🏆 Bạn thắng cờ úp!' : '🤖 Máy thắng ván này'} · ${reasonLabel} · +${
          reward.addedPoints
        } điểm, +${reward.addedCoins} xu, +${reward.addedStars} ⭐`,
      );
    },
    [layout, capturedByR, capturedByB, lastMove, moveLog.length, level],
  );

  useEffect(() => {
    if (layout.state.turn !== 'b' || finished) return;

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      // Máy chỉ thấy loại quân hiệu dụng của quân úp (đúng như người chơi),
      // không đoán danh tính thật; tự tìm nước thay thế tốt nhất khi chạm
      // giới hạn bắt quân / chiếu Tướng liên tục.
      const chosen = chooseUpsideDownAiMove(layout, level, Math.random);
      setAiThinking(false);
      if (chosen) commitMove(chosen);
    }, 260);
    aiTimerRef.current = timer;

    return () => {
      window.clearTimeout(timer);
      if (aiTimerRef.current === timer) aiTimerRef.current = null;
    };
  }, [layout, finished, level, commitMove]);

  const handleCellClick = (r: number, c: number) => {
    if (aiThinking || finished || layout.state.turn !== 'r') return;
    const clicked = layout.state.board[r]?.[c] ?? null;

    if (selected) {
      const match = legalMoves.find((move) => move.to.r === r && move.to.c === c);
      if (match) {
        commitMove(match);
        return;
      }
    }

    if (clicked && clicked.color === 'r') {
      if (selected?.r === r && selected?.c === c) setSelected(null);
      else setSelected({ r, c });
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (aiThinking || history.length === 0) return;
    const steps = history.length >= 2 && layout.state.turn === 'r' ? 2 : 1;
    const targetIndex = Math.max(0, history.length - steps);
    const snapshot = history[targetIndex];
    if (!snapshot) return;
    rewardedRef.current = false;
    setLayout(snapshot.layout);
    setCapturedByR(snapshot.capturedByR);
    setCapturedByB(snapshot.capturedByB);
    setLastMove(snapshot.lastMove);
    setMoveLog((prev) => prev.slice(0, snapshot.moveLogLength));
    setHistory(history.slice(0, targetIndex));
    setSelected(null);
    setAnimateSeq(0);
  };

  const switchLevel = (next: AiLevel) => {
    if (next === level) return;
    setLevel(next);
    startNewGame();
  };

  const hiddenCount = useMemo(() => countHiddenPieces(layout), [layout]);

  const selectedPiece = selected ? (layout.state.board[selected.r]?.[selected.c] ?? null) : null;
  const selectedHidden =
    selected && selectedPiece && !layout.revealed[selected.r]?.[selected.c] ? selectedPiece : null;
  const selectedNominal = selectedHidden
    ? XIANGQI_PIECE_LABELS[selectedHidden.color][selectedHidden.type].vi
    : null;

  const isHidden = useCallback(
    (r: number, c: number) => {
      const piece = layout.state.board[r]?.[c];
      if (!piece || showTruth) return false;
      return !layout.revealed[r]?.[c];
    },
    [layout, showTruth],
  );

  const nominalHint = useCallback(
    (r: number, c: number) => {
      const piece = layout.state.board[r]?.[c];
      if (!piece) return null;
      return XIANGQI_PIECE_LABELS[piece.color][piece.type].vi;
    },
    [layout],
  );

  return (
    <section className="xq-extra" id="co-up" aria-labelledby="co-up-title">
      <header className="xq-extra__head">
        <div>
          <span className="xq-extra__eyebrow">🎴 Biến thể · 2 bên úp quân</span>
          <h2 id="co-up-title" className="xq-extra__title">
            Bàn cờ úp hai bên
          </h2>
          <p className="xq-extra__sub">
            Hai Tướng ngửa mặt đúng vị trí; 15 quân còn lại của mỗi bên được{' '}
            <strong>xáo danh tính và úp kín</strong>. Nước đầu tiên, quân úp đi theo loại quân ở ô
            xuất phát; đi xong mới <strong>lật mặt</strong> để lộ quân thật. Sĩ và Tượng được phép
            qua sông.
          </p>
        </div>
        <div className="xq-reveal-meter">
          <span className="xq-reveal-meter__num">{hiddenCount}</span>
          <span className="xq-reveal-meter__label">quân còn úp · 2 bên</span>
        </div>
      </header>

      <div className="xq-toolbar">
        <div className="xq-toolbar__group" role="group" aria-label="Độ khó máy cờ úp">
          <span className="xq-toolbar__label">Máy:</span>
          {LEVELS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`xq-chip xq-chip--difficulty ${level === item.id ? 'is-active' : ''}`}
              onClick={() => switchLevel(item.id)}
            >
              <span aria-hidden="true">{item.icon}</span> {item.label}
            </button>
          ))}
        </div>
        <div className="xq-toolbar__group xq-toolbar__group--end">
          <button type="button" className="xq-chip" onClick={() => setRevealAll((value) => !value)}>
            {revealAll ? '🙈 Úp lại' : '👁 Lật xem'}
          </button>
          <button
            type="button"
            className="xq-chip"
            onClick={handleUndo}
            disabled={aiThinking || history.length === 0}
          >
            ↩ Đi lại
          </button>
          <button type="button" className="xq-newgame" onClick={startNewGame}>
            Ván mới
          </button>
        </div>
      </div>

      <div className="xq-layout">
        <div className="xq-board-card">
          <XiangqiBoardShell
            board={displayBoard}
            selected={selected}
            legalMoves={legalMoves}
            lastMove={lastMove}
            checkedGeneral={checkedGeneral}
            isHidden={isHidden}
            hiddenHint={nominalHint}
            onCellClick={handleCellClick}
            disabled={aiThinking || finished || layout.state.turn !== 'r'}
            animateSeq={animateSeq}
            ariaLabel="Bàn cờ úp 9×10"
          />

          <div
            className={['xq-status', finished ? 'is-win' : status === 'check' ? 'is-warn' : '']
              .filter(Boolean)
              .join(' ')}
          >
            <div className="xq-status__main">
              {outcome.kind === 'draw' ? (
                <span>🤝 Hòa · {UPSIDE_DOWN_MAX_CAPTURELESS_PLIES} nước không ăn quân</span>
              ) : outcome.kind === 'win' ? (
                <span>
                  🏆 {outcome.winner === 'r' ? 'Đỏ' : 'Đen'} thắng ·{' '}
                  {outcome.reason === 'checkmate'
                    ? 'chiếu hết'
                    : outcome.reason === 'stalemate'
                      ? 'hết nước đi'
                      : 'cấm chiếu 10 lần liên tiếp'}
                </span>
              ) : aiThinking ? (
                <span>
                  <span className="xq-spinner" aria-hidden="true" /> Máy đang tính nước đi…
                </span>
              ) : selectedNominal ? (
                <span>
                  {selectedHidden?.type === 'A' ? (
                    <>
                      🎴 Quân úp ở vị trí <strong>Sĩ</strong> — nước đầu chỉ được đi lên ô giữa cung
                      trên Tướng, không đi chéo ra ngoài; đi xong sẽ lật mặt.
                    </>
                  ) : (
                    <>
                      🎴 Quân úp ở vị trí <strong>{selectedNominal}</strong> — nước đầu đi như{' '}
                      {selectedNominal}, đi xong sẽ lật mặt.
                    </>
                  )}
                </span>
              ) : status === 'check' ? (
                <span>⚠️ Chiếu Tướng! Lượt {layout.state.turn === 'r' ? 'Đỏ' : 'Đen'}</span>
              ) : (
                <span>
                  {layout.state.turn === 'r' ? '🔴 Lượt của bạn' : '⚫ Lượt quân Đen'} ·{' '}
                  {layout.state.turn === 'r' ? 'chọn quân Đỏ để đi' : 'đang chờ máy'}
                </span>
              )}
            </div>
            <div className="xq-status__meta">
              <span>Nước #{layout.state.moveCount}</span>
              <span
                className={
                  layout.rules.capturelessPlies >= UPSIDE_DOWN_MAX_CAPTURELESS_PLIES - 20
                    ? 'is-warn'
                    : undefined
                }
              >
                Không ăn quân {layout.rules.capturelessPlies}/{UPSIDE_DOWN_MAX_CAPTURELESS_PLIES}
              </span>
            </div>
          </div>

          {!finished && (layout.rules.checkStreak.r >= 8 || layout.rules.checkStreak.b >= 8) && (
            <p className="xq-rule-warn" role="status">
              ⚡ {layout.rules.checkStreak.r >= layout.rules.checkStreak.b ? 'Đỏ' : 'Đen'} đã chiếu{' '}
              {Math.max(layout.rules.checkStreak.r, layout.rules.checkStreak.b)} nước liên tiếp —
              nước chiếu thứ 10 sẽ bị cấm.
            </p>
          )}

          {toast && (
            <div className="xq-toast" role="status">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast(null)} aria-label="Đóng thông báo">
                ×
              </button>
            </div>
          )}

          <div className="xq-captured">
            <div className="xq-captured__side">
              <span className="xq-captured__label is-red">Đỏ đã ăn</span>
              <div className="xq-captured__chips">
                {capturedByR.length === 0 ? (
                  <span className="xq-muted">—</span>
                ) : (
                  capturedByR.map((piece, index) => (
                    <span
                      key={`${piece.type}-${index}`}
                      className={`xq-capture-chip ${piece.color === 'r' ? 'is-red' : 'is-black'}`}
                      title={XIANGQI_PIECE_LABELS[piece.color][piece.type].vi}
                    >
                      {XIANGQI_PIECE_LABELS[piece.color][piece.type].han}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="xq-captured__side">
              <span className="xq-captured__label is-black">Đen đã ăn</span>
              <div className="xq-captured__chips">
                {capturedByB.length === 0 ? (
                  <span className="xq-muted">—</span>
                ) : (
                  capturedByB.map((piece, index) => (
                    <span
                      key={`${piece.type}-${index}`}
                      className={`xq-capture-chip ${piece.color === 'r' ? 'is-red' : 'is-black'}`}
                      title={XIANGQI_PIECE_LABELS[piece.color][piece.type].vi}
                    >
                      {XIANGQI_PIECE_LABELS[piece.color][piece.type].han}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <aside className="xq-side">
          <div className="xq-panel xq-panel--hidden">
            <h3 className="xq-panel__title">🎴 Quân úp hoạt động thế nào?</h3>
            <ul className="xq-panel--rules-list">
              <li>
                Chỉ <strong>hai Tướng ngửa mặt</strong>, nằm đúng vị trí; hai Tướng không được nhìn
                mặt nhau.
              </li>
              <li>
                15 quân còn lại của mỗi bên nằm ở ô xuất phát nhưng được{' '}
                <strong>xáo danh tính ngẫu nhiên</strong> và úp kín.
              </li>
              <li>
                <strong>Nước đầu tiên</strong>: quân úp đi đúng theo loại quân ở ô xuất phát (Xe,
                Mã, Pháo, Tốt, Sĩ hoặc Tượng).
              </li>
              <li>
                <strong>Sĩ úp ở nước đầu</strong> chỉ được đi lên ô giữa cung phía trên Tướng, không
                được đi chéo ra ngoài bắt quân.
              </li>
              <li>
                Đi xong nước đầu, quân mới <strong>lật mặt</strong> và “hóa kiếp” thành quân thật;
                từ đó đi theo cách của quân đó.
              </li>
              <li>
                <strong>Sĩ và Tượng được qua sông</strong> để chiến đấu (Sĩ chiến, Tượng chiến) sau
                khi đã lật mặt.
              </li>
              <li>
                <strong>Hòa</strong> nếu sau {UPSIDE_DOWN_MAX_CAPTURELESS_PLIES} nước liên tiếp mà
                không có quân nào bị ăn.
              </li>
              <li>
                <strong>Cấm chiếu Tướng 10 lần liên tiếp</strong>: nước chiếu thứ 10 của một bên là
                nước không hợp lệ.
              </li>
              <li>
                <strong>Máy không lặp quá 3 lần</strong>: không bắt quân liên tục quá{' '}
                {UPSIDE_DOWN_AI_MAX_CONSECUTIVE_CAPTURES} lần và không chiếu Tướng liên tục quá{' '}
                {UPSIDE_DOWN_AI_MAX_CONSECUTIVE_CHECKS} lần; đến lần thứ 4 máy phải chọn nước khác
                tốt hơn.
              </li>
              <li>Bắt quân úp sẽ thấy danh tính thật của quân bị ăn.</li>
            </ul>
          </div>

          <div className="xq-panel">
            <h3 className="xq-panel__title">📜 Biên bản</h3>
            <div className="xq-move-list">
              {moveLog.length === 0 ? (
                <p className="xq-muted">Chưa có nước đi. Cả hai bên đang úp kín.</p>
              ) : (
                <ol>
                  {moveLog.map((entry, index) => (
                    <li
                      key={`${entry.notation}-${index}`}
                      className={[
                        entry.color === 'r' ? 'is-red' : 'is-black',
                        index === moveLog.length - 1 ? 'is-latest' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <span
                        className={`xq-move-dot ${entry.color === 'r' ? 'is-red' : 'is-black'}`}
                        aria-hidden="true"
                      />
                      <span className="xq-move-text">
                        {entry.notation}
                        {entry.gaveCheck && <span className="xq-move-capture">chiếu</span>}
                        {entry.revealedAs && (
                          <span className="xq-move-capture">
                            lật: {XIANGQI_PIECE_LABELS[entry.color][entry.revealedAs].vi}
                          </span>
                        )}
                        {entry.captured && (
                          <span className="xq-move-capture">
                            ăn {XIANGQI_PIECE_LABELS[entry.captured.color][entry.captured.type].vi}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          <div className="xq-panel xq-panel--rules">
            <h3 className="xq-panel__title">🏮 Mẹo chơi cờ úp</h3>
            <ul>
              <li>Nhớ vị trí xuất phát để đoán nước đầu của từng quân úp.</li>
              <li>Ưu tiên mở các quân Tốt hàng trên để mở rộng thế trận và kiểm soát ô.</li>
              <li>Hai Xe và hai Pháo úp thường để dành cho phòng thủ hoặc tàn cuộc.</li>
              <li>Bắt quân úp luôn có rủi ro — có thể đó là Tướng hoặc một quân mạnh.</li>
              <li>Sĩ và Tượng qua sông có thể bất ngờ chiếu Tướng đối phương.</li>
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
