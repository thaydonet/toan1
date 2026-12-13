import { useMemo, useState } from 'react';
import type { ExperienceComponentProps } from '../../types';
import { analyzeQuadratic, computeInscribedAngle } from '../kham-pha-labs-math';
import { completeDiscoveryFormat } from '../../../lib/kham-pha/passport';

export default function CircleParabolaLab({ manifest }: ExperienceComponentProps) {
  const [tab, setTab] = useState<'circle' | 'parabola'>('circle');
  const [centralDeg, setCentralDeg] = useState(100);
  const [cPosDeg, setCPosDeg] = useState(110);
  const [a, setA] = useState(1);
  const [b, setB] = useState(-2);
  const [c, setC] = useState(-3);
  const [rewarded, setRewarded] = useState(false);

  const circle = useMemo(
    () => computeInscribedAngle(centralDeg, cPosDeg, 90),
    [centralDeg, cPosDeg],
  );
  const quad = useMemo(() => analyzeQuadratic(a, b, c), [a, b, c]);

  const finishMission = () => {
    completeDiscoveryFormat(9, 'lab', manifest.id, { stars: 3, coins: 15 });
    setRewarded(true);
  };

  const cx = 300;
  const cy = 135;

  const parabolaPath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i += 1) {
      const x = -5 + (10 * i) / 80;
      const y = a * x * x + b * x + c;
      const sx = 300 + x * 48;
      const sy = 140 - y * 18;
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [a, b, c]);

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'circle'}
            className={tab === 'circle' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ minHeight: 48 }}
            onClick={() => setTab('circle')}
          >
            ⭕ Góc nội tiếp &amp; Góc ở tâm
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'parabola'}
            className={tab === 'parabola' ? 'btn btn-primary' : 'btn btn-ghost'}
            style={{ minHeight: 48 }}
            onClick={() => setTab('parabola')}
          >
            📈 Parabol &amp; Δ Vi-ét
          </button>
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

      {tab === 'circle' ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="font-semibold">Góc ở tâm AOB = {circle.centralDeg}°</span>
              <input
                type="range"
                min={30}
                max={150}
                value={centralDeg}
                onChange={(e) => setCentralDeg(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="font-semibold">Trượt điểm C trên cung lớn ({cPosDeg}°)</span>
              <input
                type="range"
                min={35}
                max={145}
                value={cPosDeg}
                onChange={(e) => setCPosDeg(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>

          <svg
            viewBox="0 0 600 270"
            className="w-full rounded-lg bg-slate-50 border border-slate-200"
          >
            <circle cx={cx} cy={cy} r={90} fill="#ffffff" stroke="#1d4ed8" strokeWidth="2.5" />
            <line
              x1={cx}
              y1={cy}
              x2={cx + circle.aPos[0]}
              y2={cy + circle.aPos[1]}
              stroke="#dc2626"
              strokeWidth="2.5"
            />
            <line
              x1={cx}
              y1={cy}
              x2={cx + circle.bPos[0]}
              y2={cy + circle.bPos[1]}
              stroke="#dc2626"
              strokeWidth="2.5"
            />
            <line
              x1={cx + circle.cPos[0]}
              y1={cy + circle.cPos[1]}
              x2={cx + circle.aPos[0]}
              y2={cy + circle.aPos[1]}
              stroke="#059669"
              strokeWidth="2.5"
            />
            <line
              x1={cx + circle.cPos[0]}
              y1={cy + circle.cPos[1]}
              x2={cx + circle.bPos[0]}
              y2={cy + circle.bPos[1]}
              stroke="#059669"
              strokeWidth="2.5"
            />
            <circle cx={cx} cy={cy} r="4" fill="#0f172a" />
            <circle cx={cx + circle.aPos[0]} cy={cy + circle.aPos[1]} r="5" fill="#1d4ed8" />
            <circle cx={cx + circle.bPos[0]} cy={cy + circle.bPos[1]} r="5" fill="#1d4ed8" />
            <circle cx={cx + circle.cPos[0]} cy={cy + circle.cPos[1]} r="6" fill="#059669" />
            <text x={cx + 6} y={cy + 4} fontWeight="700">
              O
            </text>
            <text x={cx + circle.aPos[0] - 16} y={cy + circle.aPos[1] - 6} fontWeight="700">
              A
            </text>
            <text x={cx + circle.bPos[0] + 8} y={cy + circle.bPos[1] - 6} fontWeight="700">
              B
            </text>
            <text
              x={cx + circle.cPos[0] + 8}
              y={cy + circle.cPos[1] + 14}
              fontWeight="700"
              fill="#059669"
            >
              C
            </text>
          </svg>
          <div className="panel p-4">
            <strong>∠AOB = {circle.centralDeg}°</strong> →{' '}
            <strong>∠ACB = {circle.inscribedDeg}°</strong> (luôn bằng nửa góc ở tâm khi C chạy trên
            cung lớn AB).
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="font-semibold">a = {a}</span>
              <input
                type="range"
                min={-2}
                max={2}
                step={0.25}
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="font-semibold">b = {b}</span>
              <input
                type="range"
                min={-6}
                max={6}
                step={0.5}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="font-semibold">c = {c}</span>
              <input
                type="range"
                min={-5}
                max={5}
                step={0.5}
                value={c}
                onChange={(e) => setC(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>
          <svg
            viewBox="0 0 600 260"
            className="w-full rounded-lg bg-slate-50 border border-slate-200"
          >
            <line x1="20" y1="140" x2="580" y2="140" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="300" y1="10" x2="300" y2="250" stroke="#94a3b8" strokeWidth="1.5" />
            <path d={parabolaPath} fill="none" stroke="#2563eb" strokeWidth="3" />
            {quad.roots.map((r) => (
              <circle key={r} cx={300 + r * 48} cy={140} r="5" fill="#dc2626" />
            ))}
          </svg>
          <div className="panel p-4 text-sm space-y-1">
            <div>
              <strong>Δ = b² − 4ac = {quad.delta.toFixed(2)}</strong> | Đỉnh I(
              {quad.vertexX.toFixed(2)}; {quad.vertexY.toFixed(2)})
            </div>
            <div>
              {quad.roots.length === 0
                ? 'Phương trình vô nghiệm thực (đồ thị không cắt trục Ox).'
                : `Nghiệm: ${quad.roots.map((r) => r.toFixed(2)).join(' ; ')}`}
              {quad.vietaSum !== null && quad.vietaProduct !== null
                ? ` · Vi-ét: x₁ + x₂ = ${quad.vietaSum.toFixed(2)}, x₁x₂ = ${quad.vietaProduct.toFixed(2)}`
                : ''}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
