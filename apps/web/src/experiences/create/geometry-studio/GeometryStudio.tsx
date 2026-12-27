import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { clamp } from '@toan1/math-engine';
import {
  GEOMETRY_CONFIG_SCHEMA_VERSION,
  MAX_GEOMETRY_POINTS,
  MAX_GEOMETRY_SHAPES,
  decodeGeometryConfigFromUrlParam,
  distanceBetween,
  encodeGeometryConfigToUrlParam,
  prepareExportableSvg,
  rotatePoint,
  translatePoint,
  type GeoPoint,
  type GeoShape,
  type SerializedGeometryConfig,
} from '@toan1/visualization';
import {
  MathBoard2D,
  clientToMath,
  mathToSvgX,
  mathToSvgY,
} from '../../../components/experience/MathBoard2D';
import { DEFAULT_VIEWPORT } from '../../explore/explore-math';
import type { ExperienceComponentProps } from '../../types';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';
import {
  createHistory,
  pushHistory,
  redoHistory,
  resetHistory,
  undoHistory,
} from '../undo-history';

type GeoTool = 'drag' | 'point' | 'segment' | 'circle' | 'vector';

const DEFAULT_GEO: SerializedGeometryConfig = {
  schemaVersion: GEOMETRY_CONFIG_SCHEMA_VERSION,
  points: [
    { id: 'pA', label: 'A', x: -2, y: -1 },
    { id: 'pB', label: 'B', x: 2, y: -1 },
    { id: 'pC', label: 'C', x: 0.5, y: 2.5 },
  ],
  shapes: [
    { id: 's1', kind: 'segment', fromId: 'pA', toId: 'pB', color: '#56c8ff' },
    { id: 's2', kind: 'segment', fromId: 'pB', toId: 'pC', color: '#56c8ff' },
    { id: 's3', kind: 'segment', fromId: 'pC', toId: 'pA', color: '#56c8ff' },
    { id: 's4', kind: 'circle', centerId: 'pA', radiusPointId: 'pC', color: '#8b7cff' },
  ],
};

function nextPointLabel(points: readonly GeoPoint[]): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < letters.length; i += 1) {
    const ch = letters[i]!;
    if (!points.some((p) => p.label === ch)) return ch;
  }
  return `P${points.length + 1}`;
}

export default function GeometryStudio({ manifest }: ExperienceComponentProps) {
  const [history, setHistory] = useState(() => createHistory(DEFAULT_GEO));
  const [tool, setTool] = useState<GeoTool>('drag');
  const [pendingPointId, setPendingPointId] = useState<string | null>(null);
  const [snapGrid, setSnapGrid] = useState(true);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draftPoints, setDraftPoints] = useState<readonly GeoPoint[] | null>(null);
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const markerId = `geo-arrow-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stateParam = new URLSearchParams(window.location.search).get('state');
    if (!stateParam) return;
    try {
      const restored = decodeGeometryConfigFromUrlParam(stateParam);
      setHistory(resetHistory(restored));
    } catch {
      // Ignore invalid URL state.
    }
  }, []);

  const config = history.present;
  const activePoints = draftPoints ?? config.points;
  const pointById = useMemo(() => new Map(activePoints.map((p) => [p.id, p])), [activePoints]);

  const commitConfig = (next: SerializedGeometryConfig) => {
    setHistory((prev) => pushHistory(prev, next));
  };

  const snapCoord = (val: number): number =>
    snapGrid ? Math.round(val * 2) / 2 : Number(val.toFixed(1));

  const computeMovedPoints = (
    pointId: string,
    clientX: number,
    clientY: number,
  ): GeoPoint[] | null => {
    if (!svgRef.current) return null;
    const pt = clientToMath(svgRef.current, clientX, clientY, DEFAULT_VIEWPORT);
    const nx = snapCoord(clamp(pt.x, DEFAULT_VIEWPORT.xMin + 0.3, DEFAULT_VIEWPORT.xMax - 0.3));
    const ny = snapCoord(clamp(pt.y, DEFAULT_VIEWPORT.yMin + 0.3, DEFAULT_VIEWPORT.yMax - 0.3));
    return config.points.map((p) => (p.id === pointId ? { ...p, x: nx, y: ny } : p));
  };

  const handlePointClick = (pointId: string) => {
    if (tool === 'drag' || tool === 'point') return;

    if (!pendingPointId) {
      setPendingPointId(pointId);
      return;
    }

    if (pendingPointId === pointId) {
      setPendingPointId(null);
      return;
    }

    if (config.shapes.length >= MAX_GEOMETRY_SHAPES) {
      setPendingPointId(null);
      return;
    }

    const shapeId = `sh-${Date.now().toString(36)}`;
    let newShape: GeoShape;
    if (tool === 'circle') {
      newShape = {
        id: shapeId,
        kind: 'circle',
        centerId: pendingPointId,
        radiusPointId: pointId,
        color: '#8b7cff',
      };
    } else if (tool === 'vector') {
      newShape = {
        id: shapeId,
        kind: 'vector',
        fromId: pendingPointId,
        toId: pointId,
        color: '#54d6a0',
      };
    } else {
      newShape = {
        id: shapeId,
        kind: 'segment',
        fromId: pendingPointId,
        toId: pointId,
        color: '#56c8ff',
      };
    }

    setPendingPointId(null);
    commitConfig({
      ...config,
      shapes: [...config.shapes, newShape],
    });
  };

  const handleBoardClick: React.MouseEventHandler<SVGSVGElement> = (e) => {
    if (tool !== 'point' || !svgRef.current) return;
    if (config.points.length >= MAX_GEOMETRY_POINTS) return;
    const pt = clientToMath(svgRef.current, e.clientX, e.clientY, DEFAULT_VIEWPORT);
    const newPoint: GeoPoint = {
      id: `p-${Date.now().toString(36)}`,
      label: nextPointLabel(config.points),
      x: snapCoord(clamp(pt.x, DEFAULT_VIEWPORT.xMin + 0.3, DEFAULT_VIEWPORT.xMax - 0.3)),
      y: snapCoord(clamp(pt.y, DEFAULT_VIEWPORT.yMin + 0.3, DEFAULT_VIEWPORT.yMax - 0.3)),
    };
    commitConfig({
      ...config,
      points: [...config.points, newPoint],
    });
  };

  const handleRotateAll = () => {
    commitConfig({
      ...config,
      points: config.points.map((p) => rotatePoint(p, 45)),
    });
  };

  const handleTranslateAll = () => {
    commitConfig({
      ...config,
      points: config.points.map((p) => translatePoint(p, 1, 0)),
    });
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    try {
      const encoded = encodeGeometryConfigToUrlParam(config);
      window.history.replaceState(null, '', `${window.location.pathname}?state=${encoded}`);
      await navigator.clipboard?.writeText(window.location.href);
      setShareMessage('Đã lưu & sao chép link chia sẻ!');
    } catch {
      setShareMessage('Không thể mã hóa URL (cấu hình quá lớn).');
    }
    window.setTimeout(() => setShareMessage(null), 2400);
  };

  const handleExportSvg = () => {
    if (!svgRef.current || typeof document === 'undefined') return;
    const cleanSvg = prepareExportableSvg(svgRef.current.outerHTML);
    const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'toan1-geometry-studio.svg';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const measurements = useMemo(() => {
    return config.shapes.map((shape) => {
      if (shape.kind === 'circle') {
        const c = pointById.get(shape.centerId);
        const r = pointById.get(shape.radiusPointId);
        if (!c || !r) return null;
        return {
          id: shape.id,
          label: `Đường tròn tâm ${c.label}, bán kính ${c.label}${r.label}`,
          value: `R = ${distanceBetween(c, r).toFixed(2)}`,
        };
      }
      const a = pointById.get(shape.fromId);
      const b = pointById.get(shape.toId);
      if (!a || !b) return null;
      const prefix = shape.kind === 'vector' ? 'Vector' : 'Đoạn';
      return {
        id: shape.id,
        label: `${prefix} ${a.label}${b.label}`,
        value: `${distanceBetween(a, b).toFixed(2)}`,
      };
    });
  }, [config.shapes, pointById]);

  const finishDrag = () => {
    if (draggingId && draftPoints) {
      commitConfig({ ...config, points: draftPoints });
    }
    setDraggingId(null);
    setDraftPoints(null);
  };

  const ox = mathToSvgX(0, DEFAULT_VIEWPORT);
  const scaleX = mathToSvgX(1, DEFAULT_VIEWPORT) - ox;
  const scaleY = Math.abs(mathToSvgY(1, DEFAULT_VIEWPORT) - mathToSvgY(0, DEFAULT_VIEWPORT));

  return (
    <div>
      <div className="studio-toolbar">
        <div className="explorer-card__actions">
          {(
            [
              ['drag', 'Kéo điểm'],
              ['point', '+ Điểm'],
              ['segment', 'Đoạn thẳng'],
              ['circle', 'Đường tròn'],
              ['vector', 'Vector'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="chip-btn"
              aria-pressed={tool === id}
              onClick={() => {
                setTool(id);
                setPendingPointId(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="explorer-card__actions">
          <button
            type="button"
            className="chip-btn"
            aria-pressed={snapGrid}
            onClick={() => setSnapGrid((prev) => !prev)}
          >
            {snapGrid ? 'Lưới 0.5: Bật' : 'Lưới 0.5: Tắt'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={history.past.length === 0}
            onClick={() => setHistory((prev) => undoHistory(prev))}
          >
            Hoàn tác ({history.past.length})
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={history.future.length === 0}
            onClick={() => setHistory((prev) => redoHistory(prev))}
          >
            Làm lại ({history.future.length})
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setPendingPointId(null);
              setHistory(resetHistory(DEFAULT_GEO));
            }}
          >
            Đặt lại
          </button>
        </div>
      </div>

      {pendingPointId && (
        <div className="exp-curiosity" role="status">
          Đang chọn điểm đầu <strong>{pointById.get(pendingPointId)?.label}</strong> — chạm vào điểm
          thứ hai để hoàn tất hình.
        </div>
      )}

      <div
        onClick={(e) => {
          if (e.target instanceof SVGElement && tool === 'point') {
            handleBoardClick(e as unknown as React.MouseEvent<SVGSVGElement>);
          }
        }}
      >
        <MathBoard2D
          viewport={DEFAULT_VIEWPORT}
          ariaLabel={manifest.accessibleDescription}
          svgRef={svgRef}
          isDragging={draggingId !== null}
          onPointerMove={(e) => {
            if (!draggingId) return;
            const moved = computeMovedPoints(draggingId, e.clientX, e.clientY);
            if (moved) setDraftPoints(moved);
          }}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
        >
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#54d6a0" />
            </marker>
          </defs>

          {config.shapes.map((shape) => {
            if (shape.kind === 'circle') {
              const center = pointById.get(shape.centerId);
              const rPt = pointById.get(shape.radiusPointId);
              if (!center || !rPt) return null;
              const radiusMath = distanceBetween(center, rPt);
              return (
                <ellipse
                  key={shape.id}
                  cx={mathToSvgX(center.x, DEFAULT_VIEWPORT)}
                  cy={mathToSvgY(center.y, DEFAULT_VIEWPORT)}
                  rx={radiusMath * scaleX}
                  ry={radiusMath * scaleY}
                  fill="none"
                  stroke={shape.color ?? '#8b7cff'}
                  strokeWidth="2.2"
                  strokeDasharray="6 4"
                />
              );
            }

            const a = pointById.get(shape.fromId);
            const b = pointById.get(shape.toId);
            if (!a || !b) return null;
            return (
              <line
                key={shape.id}
                x1={mathToSvgX(a.x, DEFAULT_VIEWPORT)}
                y1={mathToSvgY(a.y, DEFAULT_VIEWPORT)}
                x2={mathToSvgX(b.x, DEFAULT_VIEWPORT)}
                y2={mathToSvgY(b.y, DEFAULT_VIEWPORT)}
                stroke={shape.color ?? '#56c8ff'}
                strokeWidth="2.6"
                markerEnd={shape.kind === 'vector' ? `url(#${markerId})` : undefined}
              />
            );
          })}

          {activePoints.map((pt) => {
            const sx = mathToSvgX(pt.x, DEFAULT_VIEWPORT);
            const sy = mathToSvgY(pt.y, DEFAULT_VIEWPORT);
            const isSelected = pendingPointId === pt.id;
            return (
              <g key={pt.id}>
                <circle
                  className="exp-drag-handle"
                  cx={sx}
                  cy={sy}
                  r="10"
                  fill={isSelected ? '#ffc46b' : '#54d6a0'}
                  stroke="#07111f"
                  strokeWidth="2.5"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (tool === 'drag') {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDraggingId(pt.id);
                      setDraftPoints([...config.points]);
                    } else {
                      handlePointClick(pt.id);
                    }
                  }}
                />
                <text
                  x={sx + 12}
                  y={sy - 10}
                  fill="#f4f7fb"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  {pt.label}({pt.x.toFixed(1)}, {pt.y.toFixed(1)})
                </text>
              </g>
            );
          })}
        </MathBoard2D>
      </div>

      <div className="explorer-card__actions" style={{ marginTop: '0.85rem' }}>
        <button type="button" className="btn btn-secondary" onClick={handleRotateAll}>
          Xoay +45° quanh O
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleTranslateAll}>
          Tịnh tiến (+1, 0)
        </button>
        <button type="button" className="btn btn-primary" onClick={handleExportSvg}>
          Xuất SVG
        </button>
      </div>

      <div className="studio-measurements" aria-live="polite">
        {measurements.map(
          (m) =>
            m && (
              <div key={m.id} className="readout-pill">
                <span className="readout-pill__label">{m.label}</span>
                <span className="readout-pill__value">{m.value}</span>
              </div>
            ),
        )}
      </div>

      <div className="exp-actions-row">
        <div className="explorer-card__actions">
          <button type="button" className="btn btn-ghost" onClick={handleShare}>
            {shareMessage ?? 'Chia sẻ cấu hình (URL)'}
          </button>
        </div>

        <a className="btn btn-ghost" href="/kham-pha/ve-do-thi-ham-so/">
          Mở Vẽ Đồ thị hàm số 2D →
        </a>
      </div>

      <LabMissionPanel
        manifest={manifest}
        missions={
          [
            {
              id: 'edit-point',
              title: 'Kéo di chuyển ít nhất 1 điểm hoặc thêm điểm mới trên mặt phẳng',
              hint: 'Ở chế độ "Kéo điểm", chạm và kéo điểm A, B hoặc C sang vị trí mới.',
              completed: history.past.length >= 1,
            },
            {
              id: 'add-shape',
              title: 'Dựng thêm 1 hình mới (đoạn thẳng, đường tròn hoặc vector)',
              hint: 'Chọn công cụ "Đoạn thẳng", "Đường tròn" hoặc "Vector" rồi chạm lần lượt 2 điểm.',
              completed: config.shapes.length > DEFAULT_GEO.shapes.length,
            },
          ] satisfies LabMission[]
        }
      />
    </div>
  );
}
