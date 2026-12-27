import { useMemo, useState } from 'react';
import type { ExperienceComponentProps } from '../../types';
import { computeIdentityAreas, computeThalesRatios } from '../kham-pha-labs-math';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';

export default function IdentitiesThalesLab({ manifest }: ExperienceComponentProps) {
  const [tab, setTab] = useState<'identity' | 'thales'>('identity');
  const [mode, setMode] = useState<'sum-sq' | 'diff-sq' | 'diff-two-sq'>('sum-sq');
  const [a, setA] = useState(5);
  const [b, setB] = useState(3);
  const [ratio, setRatio] = useState(0.5);

  const identity = useMemo(() => computeIdentityAreas(mode, a, b), [mode, a, b]);
  const thales = useMemo(() => computeThalesRatios(ratio, 10, 12, 14), [ratio]);

  const missions = useMemo<LabMission[]>(
    () => [
      {
        id: 'sum-sq-100',
        title: 'Chỉnh a, b sao cho (a + b)² = 100 (tổng a + b = 10)',
        hint: 'Ở chế độ (a + b)², thử kéo a = 6 và b = 4 (hoặc a = 7, b = 3).',
        completed: tab === 'identity' && mode === 'sum-sq' && Math.abs(a + b - 10) < 0.01,
      },
      {
        id: 'diff-two-sq',
        title: 'Khám phá cắt ghép hiệu hai bình phương a² − b²',
        hint: 'Nhấn nút "a² − b²" trong tab Hằng đẳng thức diện tích.',
        completed: tab === 'identity' && mode === 'diff-two-sq' && a > b,
      },
      {
        id: 'thales-06',
        title: 'Trên Định lí Thales, kéo tỉ số t = AD/AB = 0.60',
        hint: 'Chuyển sang tab "Định lí Thales" và kéo thanh tỉ số t tới 0.60.',
        completed: tab === 'thales' && Math.abs(thales.ratio - 0.6) < 0.01,
      },
    ],
    [tab, mode, a, b, thales.ratio],
  );

  const totalSide = Math.max(1, a + b);
  const unitPx = 220 / (mode === 'sum-sq' ? totalSide : Math.max(a, b + 1));
  const aPx = a * unitPx;
  const bPx = b * unitPx;

  const ax = 300;
  const ay = 24;
  const bx = 120;
  const by = 220;
  const cx = 500;
  const cy = 220;
  const dx = ax + (bx - ax) * thales.ratio;
  const dy = ay + (by - ay) * thales.ratio;
  const ex = ax + (cx - ax) * thales.ratio;
  const ey = ay + (cy - ay) * thales.ratio;

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap gap-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'identity'}
          className={tab === 'identity' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ minHeight: 48 }}
          onClick={() => setTab('identity')}
        >
          🟩 Hằng đẳng thức diện tích
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'thales'}
          className={tab === 'thales' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ minHeight: 48 }}
          onClick={() => setTab('thales')}
        >
          📐 Định lí Thales
        </button>
      </div>

      {tab === 'identity' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['sum-sq', '(a + b)²'],
                ['diff-sq', '(a − b)²'],
                ['diff-two-sq', 'a² − b²'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={mode === key ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ minHeight: 48 }}
                onClick={() => setMode(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="font-semibold">Độ dài a = {a}</span>
              <input
                type="range"
                min={3}
                max={9}
                step={0.5}
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="font-semibold">Độ dài b = {b}</span>
              <input
                type="range"
                min={1}
                max={Math.max(1, a - 0.5)}
                step={0.5}
                value={Math.min(b, Math.max(1, a - 0.5))}
                onChange={(e) => setB(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2 items-center">
            <svg
              viewBox="0 0 280 260"
              className="w-full max-w-xs mx-auto rounded-lg bg-slate-50 border border-slate-200"
            >
              {mode === 'sum-sq' ? (
                <g transform="translate(30,20)">
                  <rect x={0} y={0} width={aPx} height={aPx} fill="#93c5fd" stroke="#1d4ed8" />
                  <rect x={aPx} y={0} width={bPx} height={aPx} fill="#bae6fd" stroke="#0284c7" />
                  <rect x={0} y={aPx} width={aPx} height={bPx} fill="#bae6fd" stroke="#0284c7" />
                  <rect x={aPx} y={aPx} width={bPx} height={bPx} fill="#fde68a" stroke="#d97706" />
                  <text x={aPx / 2} y={aPx / 2} textAnchor="middle" fontWeight="700">
                    a²
                  </text>
                  <text x={aPx + bPx / 2} y={aPx / 2} textAnchor="middle" fontSize="12">
                    ab
                  </text>
                  <text x={aPx / 2} y={aPx + bPx / 2} textAnchor="middle" fontSize="12">
                    ab
                  </text>
                  <text x={aPx + bPx / 2} y={aPx + bPx / 2 + 4} textAnchor="middle" fontSize="12">
                    b²
                  </text>
                </g>
              ) : (
                <g transform="translate(30,20)">
                  <rect x={0} y={0} width={aPx} height={aPx} fill="#bbf7d0" stroke="#059669" />
                  <rect
                    x={aPx - bPx}
                    y={aPx - bPx}
                    width={bPx}
                    height={bPx}
                    fill="#fde68a"
                    stroke="#d97706"
                  />
                  <text x={aPx / 2} y={40} textAnchor="middle" fontWeight="700">
                    {mode === 'diff-sq' ? '(a−b)² + ...' : 'a² − b²'}
                  </text>
                  <text x={aPx - bPx / 2} y={aPx - bPx / 2 + 4} textAnchor="middle" fontSize="12">
                    b²
                  </text>
                </g>
              )}
            </svg>
            <div className="panel p-4 space-y-2">
              <div className="text-lg font-bold">{identity.formula}</div>
              <div>
                Vế trái = <strong>{identity.lhs.toFixed(2)}</strong>
              </div>
              <div>
                Vế phải = <strong>{identity.rhs.toFixed(2)}</strong>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                {identity.pieces.map((p, idx) => (
                  <span key={`${p.label}-${idx}`} className="badge">
                    {p.label}: {p.area.toFixed(2)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="block">
            <span className="font-semibold">
              Tỉ số cắt song song t = AD/AB = {thales.ratio.toFixed(2)}
            </span>
            <input
              type="range"
              min={0.15}
              max={0.9}
              step={0.05}
              value={ratio}
              onChange={(e) => setRatio(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <svg
            viewBox="0 0 600 250"
            className="w-full rounded-lg bg-slate-50 border border-slate-200"
          >
            <polygon
              points={`${ax},${ay} ${bx},${by} ${cx},${cy}`}
              fill="#eff6ff"
              stroke="#1d4ed8"
              strokeWidth="3"
            />
            <line x1={dx} y1={dy} x2={ex} y2={ey} stroke="#dc2626" strokeWidth="3" />
            <text x={ax} y={ay - 6} textAnchor="middle" fontWeight="700">
              A
            </text>
            <text x={bx - 12} y={by + 16} fontWeight="700">
              B
            </text>
            <text x={cx + 6} y={cy + 16} fontWeight="700">
              C
            </text>
            <text x={dx - 18} y={dy} fontWeight="700" fill="#dc2626">
              D
            </text>
            <text x={ex + 8} y={ey} fontWeight="700" fill="#dc2626">
              E
            </text>
          </svg>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="panel p-3">
              AD / AB = {thales.ad.toFixed(1)} / 10 = <strong>{thales.ratio.toFixed(2)}</strong>
            </div>
            <div className="panel p-3">
              AE / AC = {thales.ae.toFixed(1)} / 12 = <strong>{thales.ratio.toFixed(2)}</strong>
            </div>
            <div className="panel p-3">
              DE / BC = {thales.de.toFixed(1)} / 14 = <strong>{thales.ratio.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      )}

      <LabMissionPanel manifest={manifest} missions={missions} />
    </div>
  );
}
