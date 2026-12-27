import { useMemo, useState } from 'react';
import type { ExperienceComponentProps } from '../../types';
import {
  computeRevolutionVolume,
  computeRiemannSum,
  evalRiemannFn,
  type RiemannFnId,
} from '../kham-pha-labs-math';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';

const FUNCTIONS: Record<RiemannFnId, { label: string; a: number; b: number; yMax: number }> = {
  x2: { label: 'f(x) = x² trên [0; 2]', a: 0, b: 2, yMax: 4.5 },
  parabola: { label: 'f(x) = 4 − x² trên [-2; 2]', a: -2, b: 2, yMax: 4.5 },
  sin2: { label: 'f(x) = sin(x) + 1.5 trên [0; 4]', a: 0, b: 4, yMax: 3.0 },
  exp: { label: 'f(x) = e^(0.4x) trên [0; 3]', a: 0, b: 3, yMax: 4.0 },
};

export default function RiemannIntegralLab({ manifest }: ExperienceComponentProps) {
  const [fnId, setFnId] = useState<RiemannFnId>('x2');
  const [n, setN] = useState(6);
  const [method, setMethod] = useState<'left' | 'right' | 'mid' | 'trap'>('mid');

  const cfg = FUNCTIONS[fnId];
  const riemann = useMemo(
    () => computeRiemannSum(fnId, cfg.a, cfg.b, n, method),
    [fnId, cfg, n, method],
  );
  const volume = useMemo(() => computeRevolutionVolume(fnId, cfg.a, cfg.b), [fnId, cfg]);

  const missions = useMemo<LabMission[]>(
    () => [
      {
        id: 'small-error',
        title: 'Tăng số lát cắt n sao cho sai số Riemann < 0.01',
        hint: 'Kéo thanh trượt n lên cao (khoảng 18–40 tùy phương pháp) để thấy sai số nhỏ hơn 0.01.',
        completed: riemann.error < 0.01,
      },
      {
        id: 'trapezoid',
        title: 'Thử phương pháp Hình thang với n ≥ 10',
        hint: 'Chọn nút "Hình thang" và đặt n từ 10 trở lên.',
        completed: method === 'trap' && n >= 10,
      },
      {
        id: 'parabola-vol',
        title: 'Khám phá diện tích & thể tích tròn xoay của f(x) = 4 − x²',
        hint: 'Nhấn nút hàm "f(x) = 4 − x² trên [-2; 2]".',
        completed: fnId === 'parabola',
      },
    ],
    [riemann.error, method, n, fnId],
  );

  const padL = 50;
  const padR = 570;
  const baseY = 230;
  const topY = 25;
  const xPx = (x: number) => padL + ((x - cfg.a) / (cfg.b - cfg.a)) * (padR - padL);
  const yPx = (y: number) => baseY - (y / cfg.yMax) * (baseY - topY);

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i += 1) {
      const x = cfg.a + ((cfg.b - cfg.a) * i) / 80;
      const y = evalRiemannFn(fnId, x);
      pts.push(`${i === 0 ? 'M' : 'L'} ${xPx(x).toFixed(1)} ${yPx(y).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [fnId, cfg]);

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(FUNCTIONS) as RiemannFnId[]).map((key) => (
          <button
            key={key}
            type="button"
            className={fnId === key ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ minHeight: 48 }}
            onClick={() => setFnId(key)}
          >
            {FUNCTIONS[key].label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 items-center">
        <label className="block">
          <span className="font-semibold">Số hình chữ nhật chia nhỏ n = {n}</span>
          <input
            type="range"
            min={2}
            max={60}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['left', 'Trái'],
              ['mid', 'Trung điểm'],
              ['right', 'Phải'],
              ['trap', 'Hình thang'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={method === id ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ minHeight: 48 }}
              onClick={() => setMethod(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox="0 0 600 260" className="w-full rounded-lg bg-slate-50 border border-slate-200">
        <line x1="30" y1={baseY} x2="585" y2={baseY} stroke="#475569" strokeWidth="1.5" />
        {riemann.rects.map((rect, idx) => {
          const x1 = xPx(rect.x);
          const x2 = xPx(rect.x + rect.width);
          const y1 = yPx(rect.height);
          if (method === 'trap' && rect.yEnd !== undefined) {
            const y2 = yPx(rect.yEnd);
            return (
              <polygon
                key={idx}
                points={`${x1},${baseY} ${x1},${y1} ${x2},${y2} ${x2},${baseY}`}
                fill="rgba(37, 99, 235, 0.25)"
                stroke="#2563eb"
              />
            );
          }
          return (
            <rect
              key={idx}
              x={x1}
              y={Math.min(baseY, y1)}
              width={Math.max(1, x2 - x1)}
              height={Math.abs(baseY - y1)}
              fill="rgba(37, 99, 235, 0.25)"
              stroke="#2563eb"
            />
          );
        })}
        <path d={curvePath} fill="none" stroke="#dc2626" strokeWidth="3" />
      </svg>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="panel p-3">
          <strong>Tổng Riemann:</strong> {riemann.approx.toFixed(4)}
        </div>
        <div className="panel p-3">
          <strong>Tích phân đúng:</strong> {riemann.exact.toFixed(4)}
        </div>
        <div className="panel p-3">
          <strong>Sai số:</strong> {riemann.error.toFixed(4)}
        </div>
        <div className="panel p-3">
          <strong>Thể tích tròn xoay V:</strong> {volume.toFixed(3)}
        </div>
      </div>

      <LabMissionPanel manifest={manifest} missions={missions} />
    </div>
  );
}
