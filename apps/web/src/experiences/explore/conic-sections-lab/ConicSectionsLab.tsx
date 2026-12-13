import { useMemo, useState } from 'react';
import type { ExperienceComponentProps } from '../../types';
import { computeConicMetrics } from '../kham-pha-labs-math';
import { completeDiscoveryFormat } from '../../../lib/kham-pha/passport';

export default function ConicSectionsLab({ manifest }: ExperienceComponentProps) {
  const [kind, setKind] = useState<'ellipse' | 'hyperbola' | 'parabola'>('ellipse');
  const [a, setA] = useState(4.5);
  const [b, setB] = useState(3);
  const [paramDeg, setParamDeg] = useState(40);
  const [rewarded, setRewarded] = useState(false);

  const metrics = useMemo(() => computeConicMetrics(kind, a, b), [kind, a, b]);

  const pointP = useMemo<[number, number]>(() => {
    const rad = (paramDeg * Math.PI) / 180;
    if (kind === 'ellipse') {
      return [metrics.a * Math.cos(rad), metrics.b * Math.sin(rad)];
    }
    if (kind === 'hyperbola') {
      const t = (paramDeg - 90) / 70;
      return [metrics.a * Math.cosh(t), metrics.b * Math.sinh(t)];
    }
    const y = (paramDeg - 90) / 22;
    return [(y * y) / (2 * metrics.a), y];
  }, [kind, metrics, paramDeg]);

  const pf1 = Math.hypot(pointP[0] - metrics.foci[0][0], pointP[1] - metrics.foci[0][1]);
  const pf2 = metrics.foci[1]
    ? Math.hypot(pointP[0] - metrics.foci[1][0], pointP[1] - metrics.foci[1][1])
    : null;

  const scale = 34;
  const cx = 300;
  const cy = 145;
  const toSvg = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];

  const pathD = useMemo(() => {
    if (kind === 'ellipse') {
      return '';
    }
    if (kind === 'hyperbola') {
      const rightBranch: string[] = [];
      const leftBranch: string[] = [];
      for (let i = 0; i <= 40; i += 1) {
        const t = -1.3 + (2.6 * i) / 40;
        const [rx, ry] = toSvg(metrics.a * Math.cosh(t), metrics.b * Math.sinh(t));
        const [lx, ly] = toSvg(-metrics.a * Math.cosh(t), metrics.b * Math.sinh(t));
        rightBranch.push(`${i === 0 ? 'M' : 'L'} ${rx.toFixed(1)} ${ry.toFixed(1)}`);
        leftBranch.push(`${i === 0 ? 'M' : 'L'} ${lx.toFixed(1)} ${ly.toFixed(1)}`);
      }
      return `${rightBranch.join(' ')} ${leftBranch.join(' ')}`;
    }
    const pts: string[] = [];
    for (let i = 0; i <= 50; i += 1) {
      const y = -4 + (8 * i) / 50;
      const x = (y * y) / (2 * metrics.a);
      const [sx, sy] = toSvg(x, y);
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [kind, metrics]);

  const finishMission = () => {
    completeDiscoveryFormat(10, 'lab', manifest.id, { stars: 3, coins: 15 });
    setRewarded(true);
  };

  const [px, py] = toSvg(pointP[0], pointP[1]);

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ellipse', 'Elip'],
              ['hyperbola', 'Hypebol'],
              ['parabola', 'Parabol'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={kind === id ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ minHeight: 48 }}
              onClick={() => setKind(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={rewarded ? 'btn btn-secondary' : 'btn btn-accent'}
          style={{ minHeight: 48 }}
          onClick={finishMission}
        >
          {rewarded ? '✓ Đã hoàn thành nhiệm vụ' : '⭐ Hoàn thành nhiệm vụ (+3 ⭐)'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="font-semibold">
            {kind === 'parabola' ? `Tham số tiêu p = ${a}` : `Bán trục a = ${metrics.a.toFixed(1)}`}
          </span>
          <input
            type="range"
            min={1.5}
            max={5.5}
            step={0.5}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="w-full"
          />
        </label>
        {kind !== 'parabola' && (
          <label className="block">
            <span className="font-semibold">Bán trục b = {metrics.b.toFixed(1)}</span>
            <input
              type="range"
              min={1}
              max={4.5}
              step={0.5}
              value={b}
              onChange={(e) => setB(Number(e.target.value))}
              className="w-full"
            />
          </label>
        )}
        <label className="block">
          <span className="font-semibold">Di chuyển điểm P</span>
          <input
            type="range"
            min={10}
            max={170}
            value={paramDeg}
            onChange={(e) => setParamDeg(Number(e.target.value))}
            className="w-full"
          />
        </label>
      </div>

      <svg viewBox="0 0 600 290" className="w-full rounded-lg bg-slate-50 border border-slate-200">
        <line x1="20" y1={cy} x2="580" y2={cy} stroke="#94a3b8" />
        <line x1={cx} y1="15" x2={cx} y2="275" stroke="#94a3b8" />
        {kind === 'ellipse' ? (
          <ellipse
            cx={cx}
            cy={cy}
            rx={metrics.a * scale}
            ry={metrics.b * scale}
            fill="none"
            stroke="#2563eb"
            strokeWidth="3"
          />
        ) : (
          <path d={pathD} fill="none" stroke="#2563eb" strokeWidth="3" />
        )}
        {metrics.foci.map((f, idx) => {
          if (!f) return null;
          const [fx, fy] = toSvg(f[0], f[1]);
          return (
            <g key={idx}>
              <line
                x1={fx}
                y1={fy}
                x2={px}
                y2={py}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                strokeWidth="2"
              />
              <circle cx={fx} cy={fy} r="5" fill="#dc2626" />
              <text x={fx + 6} y={fy - 6} fontSize="13" fontWeight="700" fill="#dc2626">
                F{idx + 1}
              </text>
            </g>
          );
        })}
        <circle cx={px} cy={py} r="6" fill="#059669" />
        <text x={px + 8} y={py - 8} fontWeight="700" fill="#059669">
          P
        </text>
      </svg>

      <div className="panel p-4 text-sm space-y-1">
        <div>
          <strong>Tiêu cự c = {metrics.c.toFixed(2)}</strong> ·{' '}
          <strong>Tâm sai e = {metrics.eccentricity.toFixed(2)}</strong> · {metrics.directrixDesc}
        </div>
        <div>
          {kind === 'ellipse' &&
            pf2 !== null &&
            `PF₁ + PF₂ = ${pf1.toFixed(2)} + ${pf2.toFixed(2)} = ${(pf1 + pf2).toFixed(2)} = 2a`}
          {kind === 'hyperbola' &&
            pf2 !== null &&
            `|PF₁ − PF₂| = |${pf1.toFixed(2)} − ${pf2.toFixed(2)}| = ${Math.abs(pf1 - pf2).toFixed(2)} = 2a`}
          {kind === 'parabola' && `PF = ${pf1.toFixed(2)} = d(P, Δ)`}
        </div>
      </div>
    </div>
  );
}
