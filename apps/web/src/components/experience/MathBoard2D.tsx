import type { ReactNode, RefObject } from 'react';
import type { SamplePoint } from '@toan1/math-engine';
import type { Viewport2D } from '../../experiences/explore/explore-math';

export const BOARD_WIDTH = 640;
export const BOARD_HEIGHT = 380;

export function mathToSvgX(x: number, viewport: Viewport2D): number {
  return ((x - viewport.xMin) / (viewport.xMax - viewport.xMin)) * BOARD_WIDTH;
}

export function mathToSvgY(y: number, viewport: Viewport2D): number {
  return BOARD_HEIGHT - ((y - viewport.yMin) / (viewport.yMax - viewport.yMin)) * BOARD_HEIGHT;
}

export function clientToMath(
  svgElement: SVGSVGElement,
  clientX: number,
  clientY: number,
  viewport: Viewport2D,
): SamplePoint {
  const rect = svgElement.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }
  const relX = (clientX - rect.left) / rect.width;
  const relY = (clientY - rect.top) / rect.height;
  return {
    x: viewport.xMin + relX * (viewport.xMax - viewport.xMin),
    y: viewport.yMax - relY * (viewport.yMax - viewport.yMin),
  };
}

export function segmentsToPolylines(
  segments: readonly (readonly SamplePoint[])[],
  viewport: Viewport2D,
): string[] {
  return segments.map((segment) =>
    segment
      .map(
        (pt) => `${mathToSvgX(pt.x, viewport).toFixed(2)},${mathToSvgY(pt.y, viewport).toFixed(2)}`,
      )
      .join(' '),
  );
}

interface MathBoard2DProps {
  viewport: Viewport2D;
  ariaLabel: string;
  svgRef?: RefObject<SVGSVGElement | null>;
  children: ReactNode;
  onPointerMove?: React.PointerEventHandler<SVGSVGElement>;
  onPointerUp?: React.PointerEventHandler<SVGSVGElement>;
  onPointerCancel?: React.PointerEventHandler<SVGSVGElement>;
  isDragging?: boolean;
}

export function MathBoard2D({
  viewport,
  ariaLabel,
  svgRef,
  children,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  isDragging = false,
}: MathBoard2DProps) {
  const xs: number[] = [];
  for (let x = Math.ceil(viewport.xMin); x <= Math.floor(viewport.xMax); x += 1) {
    xs.push(x);
  }
  const ys: number[] = [];
  for (let y = Math.ceil(viewport.yMin); y <= Math.floor(viewport.yMax); y += 1) {
    ys.push(y);
  }

  const originX = mathToSvgX(0, viewport);
  const originY = mathToSvgY(0, viewport);

  return (
    <div className="explorer-canvas-wrap">
      <svg
        ref={svgRef}
        className={`explorer-svg ${isDragging ? 'explorer-svg--dragging' : ''}`}
        viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
        role="img"
        aria-label={ariaLabel}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        {xs.map((x) => {
          const sx = mathToSvgX(x, viewport);
          const isAxis = x === 0;
          return (
            <g key={`gx-${x}`}>
              <line
                x1={sx}
                y1={0}
                x2={sx}
                y2={BOARD_HEIGHT}
                stroke={isAxis ? 'rgba(180, 210, 245, 0.36)' : 'rgba(180, 210, 245, 0.1)'}
                strokeWidth={isAxis ? 1.5 : 1}
              />
              {!isAxis && x % 2 === 0 && (
                <text
                  x={sx}
                  y={Math.min(BOARD_HEIGHT - 6, Math.max(14, originY + 15))}
                  textAnchor="middle"
                  fill="rgba(168, 184, 204, 0.65)"
                  fontSize="11"
                  fontFamily="monospace"
                >
                  {x}
                </text>
              )}
            </g>
          );
        })}

        {ys.map((y) => {
          const sy = mathToSvgY(y, viewport);
          const isAxis = y === 0;
          return (
            <g key={`gy-${y}`}>
              <line
                x1={0}
                y1={sy}
                x2={BOARD_WIDTH}
                y2={sy}
                stroke={isAxis ? 'rgba(180, 210, 245, 0.36)' : 'rgba(180, 210, 245, 0.1)'}
                strokeWidth={isAxis ? 1.5 : 1}
              />
              {!isAxis && y % 2 === 0 && (
                <text
                  x={Math.min(BOARD_WIDTH - 16, Math.max(18, originX - 8))}
                  y={sy + 4}
                  textAnchor="end"
                  fill="rgba(168, 184, 204, 0.65)"
                  fontSize="11"
                  fontFamily="monospace"
                >
                  {y}
                </text>
              )}
            </g>
          );
        })}

        {children}
      </svg>
    </div>
  );
}
