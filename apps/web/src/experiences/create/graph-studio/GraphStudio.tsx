import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MATH_CONFIG_SCHEMA_VERSION,
  type GraphCurveConfig,
  type GraphViewport,
  type SerializedGraphConfig,
} from '@toan1/math-engine';
import {
  DEFAULT_SERIES_COLORS,
  buildGraphScene,
  decodeGraphConfigFromUrlParam,
  encodeGraphConfigToUrlParam,
  prepareExportableSvg,
} from '@toan1/visualization';
import { MathBoard2D, segmentsToPolylines } from '../../../components/experience/MathBoard2D';
import type { ExperienceComponentProps } from '../../types';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';
import {
  createHistory,
  pushHistory,
  redoHistory,
  resetHistory,
  undoHistory,
} from '../undo-history';

const MAX_CURVES = 6;

const DEFAULT_CONFIG: SerializedGraphConfig = {
  schemaVersion: MATH_CONFIG_SCHEMA_VERSION,
  viewport: { xMin: -6, xMax: 6, yMin: -4, yMax: 4 },
  curves: [
    { id: 'f1', expression: 'a*sin(b*x) + c', color: DEFAULT_SERIES_COLORS[0]! },
    { id: 'f2', expression: '0.35*x^2 - 2', color: DEFAULT_SERIES_COLORS[1]! },
  ],
  params: { a: 1.5, b: 1.2, c: 0 },
};

export default function GraphStudio({ manifest }: ExperienceComponentProps) {
  const [history, setHistory] = useState(() => createHistory(DEFAULT_CONFIG));
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const config = history.present;
  const params = config.params ?? { a: 1.5, b: 1.2, c: 0 };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stateParam = new URLSearchParams(window.location.search).get('state');
    if (!stateParam) return;
    try {
      const restored = decodeGraphConfigFromUrlParam(stateParam);
      setHistory(resetHistory(restored));
    } catch {
      // Ignore tampered or invalid state query safely.
    }
  }, []);

  const series = useMemo(() => buildGraphScene(config, 260), [config]);

  const commitConfig = (next: SerializedGraphConfig) => {
    setHistory((prev) => pushHistory(prev, next));
  };

  const handleCurveExpression = (id: string, expression: string) => {
    commitConfig({
      ...config,
      curves: config.curves.map((c) => (c.id === id ? { ...c, expression } : c)),
    });
  };

  const handleCycleColor = (id: string) => {
    commitConfig({
      ...config,
      curves: config.curves.map((c) => {
        if (c.id !== id) return c;
        const currentIdx = DEFAULT_SERIES_COLORS.indexOf(c.color ?? DEFAULT_SERIES_COLORS[0]!);
        const nextColor = DEFAULT_SERIES_COLORS[(currentIdx + 1) % DEFAULT_SERIES_COLORS.length]!;
        return { ...c, color: nextColor };
      }),
    });
  };

  const handleAddCurve = () => {
    if (config.curves.length >= MAX_CURVES) return;
    const nextIdx = config.curves.length;
    const newCurve: GraphCurveConfig = {
      id: `f${Date.now().toString(36)}`,
      expression: 'cos(x)',
      color: DEFAULT_SERIES_COLORS[nextIdx % DEFAULT_SERIES_COLORS.length]!,
    };
    commitConfig({
      ...config,
      curves: [...config.curves, newCurve],
    });
  };

  const handleRemoveCurve = (id: string) => {
    if (config.curves.length <= 1) return;
    commitConfig({
      ...config,
      curves: config.curves.filter((c) => c.id !== id),
    });
  };

  const handleParamChange = (key: 'a' | 'b' | 'c', value: number) => {
    commitConfig({
      ...config,
      params: { ...params, [key]: value },
    });
  };

  const handleZoom = (factor: number) => {
    const vp = config.viewport;
    const cx = (vp.xMin + vp.xMax) / 2;
    const cy = (vp.yMin + vp.yMax) / 2;
    const halfW = Math.max(2, Math.min(20, ((vp.xMax - vp.xMin) / 2) * factor));
    const halfH = Math.max(1.5, Math.min(15, ((vp.yMax - vp.yMin) / 2) * factor));
    const nextVp: GraphViewport = {
      xMin: Number((cx - halfW).toFixed(2)),
      xMax: Number((cx + halfW).toFixed(2)),
      yMin: Number((cy - halfH).toFixed(2)),
      yMax: Number((cy + halfH).toFixed(2)),
    };
    commitConfig({ ...config, viewport: nextVp });
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    try {
      const encoded = encodeGraphConfigToUrlParam(config);
      window.history.replaceState(null, '', `${window.location.pathname}?state=${encoded}`);
      await navigator.clipboard?.writeText(window.location.href);
      setShareMessage('Đã lưu & sao chép link chia sẻ!');
    } catch {
      setShareMessage('Không thể mã hóa URL (cấu hình quá lớn hoặc chứa lỗi).');
    }
    window.setTimeout(() => setShareMessage(null), 2400);
  };

  const handleExportSvg = () => {
    if (!svgRef.current || typeof document === 'undefined') return;
    const rawSvg = svgRef.current.outerHTML;
    const cleanSvg = prepareExportableSvg(rawSvg);
    const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'toan1-graph-studio.svg';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="studio-toolbar">
        <div className="explorer-card__actions">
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
            onClick={() => setHistory(resetHistory(DEFAULT_CONFIG))}
          >
            Đặt lại
          </button>
        </div>

        <div className="explorer-card__actions">
          <button type="button" className="chip-btn" onClick={() => handleZoom(0.75)}>
            Phóng to +
          </button>
          <button type="button" className="chip-btn" onClick={() => handleZoom(1.33)}>
            Thu nhỏ -
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExportSvg}>
            Xuất SVG
          </button>
        </div>
      </div>

      <MathBoard2D
        viewport={config.viewport}
        ariaLabel={manifest.accessibleDescription}
        svgRef={svgRef}
      >
        {series.map((item) => {
          const lines = segmentsToPolylines(item.segments, config.viewport);
          return lines.map((pts, idx) => (
            <polyline
              key={`${item.id}-${idx}`}
              fill="none"
              stroke={item.color}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={pts}
            />
          ));
        })}
      </MathBoard2D>

      <div className="studio-curve-list" aria-label="Danh sách đường cong">
        {config.curves.map((curve, idx) => {
          const rendered = series[idx];
          const color = curve.color ?? DEFAULT_SERIES_COLORS[0]!;
          return (
            <div key={curve.id} className="studio-curve-row">
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: '44px', paddingInline: '0.7rem' }}
                aria-label={`Đổi màu đường cong ${idx + 1}`}
                onClick={() => handleCycleColor(curve.id)}
              >
                <span className="studio-color-dot" style={{ background: color }} />
              </button>

              <span className="mono" style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                y{idx + 1} =
              </span>

              <input
                className="exp-expr-input"
                aria-label={`Biểu thức đường cong ${idx + 1}`}
                type="text"
                value={curve.expression}
                onChange={(e) => handleCurveExpression(curve.id, e.target.value)}
                spellCheck={false}
                autoComplete="off"
              />

              {config.curves.length > 1 && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => handleRemoveCurve(curve.id)}
                >
                  Xóa
                </button>
              )}

              {rendered?.error && (
                <div
                  role="alert"
                  style={{ width: '100%', fontSize: '0.84rem', color: 'var(--danger)' }}
                >
                  {rendered.error}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ marginBottom: '0.9rem' }}>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={config.curves.length >= MAX_CURVES}
          onClick={handleAddCurve}
        >
          + Thêm đường cong ({config.curves.length}/{MAX_CURVES})
        </button>
      </div>

      <div className="explorer-controls">
        {(['a', 'b', 'c'] as const).map((key) => {
          const val = params[key] ?? 0;
          return (
            <label key={key} className="slider-field">
              <span className="slider-field__header">
                <span>Tham số {key}</span>
                <span className="slider-field__value">{val.toFixed(1)}</span>
              </span>
              <input
                className="slider-input"
                type="range"
                min="-3"
                max="3"
                step="0.1"
                value={val}
                onChange={(e) => handleParamChange(key, Number(e.target.value))}
              />
            </label>
          );
        })}
      </div>

      <div className="exp-actions-row">
        <div className="explorer-card__actions">
          <button type="button" className="btn btn-ghost" onClick={handleShare}>
            {shareMessage ?? 'Chia sẻ cấu hình (URL)'}
          </button>
        </div>

        <a className="btn btn-ghost" href="/kham-pha/ve-hinh-hoc-2d/">
          Mở Vẽ Hình học 2D tương tác →
        </a>
      </div>

      <LabMissionPanel
        manifest={manifest}
        missions={
          [
            {
              id: 'add-curve',
              title: 'Thêm ít nhất 1 đường cong mới (tổng ≥ 3 đồ thị cùng lúc)',
              hint: 'Nhấn nút "+ Thêm đường cong" phía trên để vẽ thêm đồ thị thứ 3.',
              completed: config.curves.length >= 3,
            },
            {
              id: 'change-params',
              title: 'Điều chỉnh tham số chung a, b hoặc c để cả hệ đồ thị cập nhật',
              hint: 'Kéo thanh trượt tham số a, b hoặc c khác với giá trị mặc định.',
              completed: params.a !== 1.5 || params.b !== 1.2 || params.c !== 0,
            },
          ] satisfies LabMission[]
        }
      />
    </div>
  );
}
