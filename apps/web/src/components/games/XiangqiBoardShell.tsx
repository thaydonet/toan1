import type { CSSProperties } from 'react';
import {
  XIANGQI_PIECE_LABELS,
  type XiangqiBoard,
  type XiangqiCoord,
  type XiangqiMove,
  type XiangqiPiece,
} from '../../lib/games/xiangqi-engine';

const ROWS = 10;
const COLS = 9;

type XqStyle = CSSProperties & {
  '--xq-dx'?: number;
  '--xq-dy'?: number;
};

export interface XiangqiBoardShellProps {
  board: XiangqiBoard;
  selected?: XiangqiCoord | null;
  legalMoves?: XiangqiMove[];
  lastMove?: XiangqiMove | null;
  checkedGeneral?: XiangqiCoord | null;
  hintMove?: XiangqiMove | null;
  labelMode?: 'han' | 'vi';
  /** Trả về true nếu quân ở ô đó đang úp (ẩn danh). */
  isHidden?: (r: number, c: number) => boolean;
  /** Nhãn gợi ý loại quân chi phối nước đi đầu của quân úp. */
  hiddenHint?: (r: number, c: number) => string | null;
  onCellClick?: (r: number, c: number) => void;
  disabled?: boolean;
  ariaLabel?: string;
  /** Hiệu ứng trượt cho quân vừa đi. */
  animateSeq?: number;
}

function isSame(coord: XiangqiCoord | null | undefined, r: number, c: number): boolean {
  return Boolean(coord && coord.r === r && coord.c === c);
}

export function XiangqiBoardShell({
  board,
  selected = null,
  legalMoves = [],
  lastMove = null,
  checkedGeneral = null,
  hintMove = null,
  labelMode = 'han',
  isHidden,
  hiddenHint,
  onCellClick,
  disabled = false,
  ariaLabel = 'Bàn Cờ Tướng 9×10',
  animateSeq = 0,
}: XiangqiBoardShellProps) {
  const legalTargets = new Set(legalMoves.map((move) => `${move.to.r}-${move.to.c}`));

  const pieceStyle = (piece: XiangqiPiece, r: number, c: number): XqStyle | undefined => {
    if (!lastMove || animateSeq <= 0) return undefined;
    if (!isSame(lastMove.to, r, c)) return undefined;
    void piece;
    return {
      '--xq-dx': lastMove.from.c - lastMove.to.c,
      '--xq-dy': lastMove.from.r - lastMove.to.r,
    };
  };

  return (
    <div className="xq-board-frame">
      <div className="xq-board-stage">
        <svg className="xq-grid" viewBox="0 0 90 100" aria-hidden="true">
          <rect x="0" y="0" width="90" height="100" fill="transparent" />
          <rect x="5" y="45" width="80" height="10" className="xq-grid__river" />

          {Array.from({ length: ROWS }, (_, row) => (
            <line
              key={`h-${row}`}
              x1={5}
              y1={5 + row * 10}
              x2={85}
              y2={5 + row * 10}
              className="xq-grid__line"
            />
          ))}

          {Array.from({ length: COLS }, (_, col) => {
            const x = 5 + col * 10;
            if (col === 0 || col === COLS - 1) {
              return (
                <line key={`v-${col}`} x1={x} y1={5} x2={x} y2={95} className="xq-grid__line" />
              );
            }
            return (
              <g key={`v-${col}`}>
                <line x1={x} y1={5} x2={x} y2={45} className="xq-grid__line" />
                <line x1={x} y1={55} x2={x} y2={95} className="xq-grid__line" />
              </g>
            );
          })}

          <g className="xq-grid__palace">
            <line x1={35} y1={5} x2={55} y2={25} />
            <line x1={55} y1={5} x2={35} y2={25} />
            <line x1={35} y1={75} x2={55} y2={95} />
            <line x1={55} y1={75} x2={35} y2={95} />
          </g>

          {[2, 7].flatMap((row) =>
            [1, 7].flatMap((col) => {
              const x = 5 + col * 10;
              const y = 5 + row * 10;
              return (
                <g key={`cannon-mark-${row}-${col}`} className="xq-grid__marks">
                  {x > 5 && (
                    <>
                      <path d={`M${x - 2.1} ${y - 0.9} H${x - 0.95}`} />
                      <path d={`M${x - 0.9} ${y - 2.1} V${y - 0.95}`} />
                      <path d={`M${x - 2.1} ${y + 0.9} H${x - 0.95}`} />
                      <path d={`M${x - 0.9} ${y + 2.1} V${y + 0.95}`} />
                    </>
                  )}
                  {x < 85 && (
                    <>
                      <path d={`M${x + 2.1} ${y - 0.9} H${x + 0.95}`} />
                      <path d={`M${x + 0.9} ${y - 2.1} V${y - 0.95}`} />
                      <path d={`M${x + 2.1} ${y + 0.9} H${x + 0.95}`} />
                      <path d={`M${x + 0.9} ${y + 2.1} V${y + 0.95}`} />
                    </>
                  )}
                </g>
              );
            }),
          )}

          {[3, 6].flatMap((row) =>
            [0, 2, 4, 6, 8].flatMap((col) => {
              const x = 5 + col * 10;
              const y = 5 + row * 10;
              return (
                <g key={`pawn-mark-${row}-${col}`} className="xq-grid__marks">
                  {x > 5 && (
                    <>
                      <path d={`M${x - 2.1} ${y - 0.9} H${x - 0.95}`} />
                      <path d={`M${x - 0.9} ${y - 2.1} V${y - 0.95}`} />
                      <path d={`M${x - 2.1} ${y + 0.9} H${x - 0.95}`} />
                      <path d={`M${x - 0.9} ${y + 2.1} V${y + 0.95}`} />
                    </>
                  )}
                  {x < 85 && (
                    <>
                      <path d={`M${x + 2.1} ${y - 0.9} H${x + 0.95}`} />
                      <path d={`M${x + 0.9} ${y - 2.1} V${y - 0.95}`} />
                      <path d={`M${x + 2.1} ${y + 0.9} H${x + 0.95}`} />
                      <path d={`M${x + 0.9} ${y + 2.1} V${y + 0.95}`} />
                    </>
                  )}
                </g>
              );
            }),
          )}

          <text x={25} y={51.8} className="xq-grid__river-text">
            楚 河
          </text>
          <text x={65} y={51.8} className="xq-grid__river-text">
            漢 界
          </text>

          {Array.from({ length: COLS }, (_, col) => (
            <text key={`file-${col}`} x={5 + col * 10} y={2.9} className="xq-grid__coord">
              {col + 1}
            </text>
          ))}
        </svg>

        <div className="xq-cells" role="grid" aria-label={ariaLabel}>
          {Array.from({ length: ROWS }, (_, r) =>
            Array.from({ length: COLS }, (_, c) => {
              const piece = board[r]?.[c] ?? null;
              const hidden = Boolean(piece) && Boolean(isHidden?.(r, c));
              const hiddenLabel = hidden ? (hiddenHint?.(r, c) ?? null) : null;
              const label = piece && !hidden ? XIANGQI_PIECE_LABELS[piece.color][piece.type] : null;
              const isSelected = isSame(selected, r, c);
              const isLegal = legalTargets.has(`${r}-${c}`);
              const isLastFrom = isSame(lastMove?.from, r, c);
              const isLastTo = isSame(lastMove?.to, r, c);
              const isChecked = isSame(checkedGeneral, r, c);
              const isHintFrom = isSame(hintMove?.from, r, c);
              const isHintTo = isSame(hintMove?.to, r, c);
              const isArrived = isLastTo && animateSeq > 0;

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  className={[
                    'xq-cell',
                    isSelected ? 'is-selected' : '',
                    isLastFrom ? 'is-last-from' : '',
                    isLastTo ? 'is-last-to' : '',
                    isChecked ? 'is-check' : '',
                    isHintFrom ? 'is-hint-from' : '',
                    isHintTo ? 'is-hint-to' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={onCellClick ? () => onCellClick(r, c) : undefined}
                  disabled={disabled}
                  title={
                    hidden && hiddenLabel ? `Quân úp — nước đầu đi như ${hiddenLabel}` : undefined
                  }
                  aria-label={`Giao điểm hàng ${r + 1}, cột ${c + 1}${
                    hidden
                      ? ` · quân úp${hiddenLabel ? ` (đi như ${hiddenLabel})` : ''}`
                      : label
                        ? ` · ${label.vi}`
                        : ''
                  }`}
                >
                  {piece && (
                    <span
                      key={isArrived ? `arrived-${animateSeq}` : hidden ? 'hidden' : 'shown'}
                      className={[
                        'xq-piece',
                        piece.color === 'r' ? 'is-red' : 'is-black',
                        hidden ? 'xq-piece--hidden' : '',
                        labelMode === 'vi' && !hidden ? 'xq-piece--vi' : '',
                        isSelected ? 'is-selected' : '',
                        isArrived && !hidden ? 'is-arrived' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      style={pieceStyle(piece, r, c)}
                    >
                      {hidden ? (
                        <>
                          <span className="xq-piece__back-mark" aria-hidden="true">
                            ？
                          </span>
                          <span
                            className={`xq-piece__back-dot ${
                              piece.color === 'r' ? 'is-red' : 'is-black'
                            }`}
                            aria-hidden="true"
                          />
                        </>
                      ) : labelMode === 'han' ? (
                        label!.han
                      ) : (
                        label!.vi
                      )}
                    </span>
                  )}
                  {isLegal && !piece && <span className="xq-legal-dot" />}
                  {isLegal && piece && <span className="xq-capture-ring" />}
                </button>
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
}
