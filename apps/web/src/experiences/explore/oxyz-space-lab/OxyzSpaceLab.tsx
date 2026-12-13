import { useMemo, useState } from 'react';
import type { ExperienceComponentProps } from '../../types';
import { crossProduct3D, pointToPlaneDistance, projectPoint3D } from '../kham-pha-labs-math';
import { completeDiscoveryFormat } from '../../../lib/kham-pha/passport';

export default function OxyzSpaceLab({ manifest }: ExperienceComponentProps) {
  const [yaw, setYaw] = useState(38);
  const [pitch, setPitch] = useState(24);
  const [ux, setUx] = useState(3);
  const [uy, setUy] = useState(1);
  const [vz, setVz] = useState(3);
  const [mx, setMx] = useState(2);
  const [mz, setMz] = useState(3);
  const [rewarded, setRewarded] = useState(false);

  const u: [number, number, number] = [ux, uy, 1];
  const v: [number, number, number] = [0, 3, vz];
  const cross = useMemo(() => crossProduct3D(u, v), [u, v]);
  const distToPlane = useMemo(() => pointToPlaneDistance([mx, 2, mz], [1, 1, 1, -3]), [mx, mz]);

  const cx = 300;
  const cy = 155;
  const proj = (pt: readonly [number, number, number]) => {
    const p = projectPoint3D(pt, yaw, pitch, 28);
    return [cx + p.x, cy + p.y] as const;
  };

  const [ox, oy] = proj([0, 0, 0]);
  const [ax, ay] = proj([5, 0, 0]);
  const [bx, by] = proj([0, 5, 0]);
  const [zx, zy] = proj([0, 0, 5]);
  const [pux, puy] = proj(u);
  const [pvx, pvy] = proj(v);
  const [pcx, pcy] = proj([cross[0] / 3, cross[1] / 3, cross[2] / 3]);
  const [pmx, pmy] = proj([mx, 2, mz]);

  const finishMission = () => {
    completeDiscoveryFormat(12, 'lab', manifest.id, { stars: 3, coins: 15 });
    setRewarded(true);
  };

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted">
          Xoay không gian 3D để quan sát u, v, tích có hướng u × v và khoảng cách từ M(x; 2; z) tới
          (P): x + y + z − 3 = 0.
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
          <span className="font-semibold">Xoay ngang (Yaw): {yaw}°</span>
          <input
            type="range"
            min={-180}
            max={180}
            value={yaw}
            onChange={(e) => setYaw(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="block">
          <span className="font-semibold">Nghiêng (Pitch): {pitch}°</span>
          <input
            type="range"
            min={5}
            max={75}
            value={pitch}
            onChange={(e) => setPitch(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="block">
          <span className="font-semibold">Tọa độ x của u: {ux}</span>
          <input
            type="range"
            min={-3}
            max={4}
            step={0.5}
            value={ux}
            onChange={(e) => setUx(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="block">
          <span className="font-semibold">Tọa độ y của u: {uy}</span>
          <input
            type="range"
            min={-3}
            max={4}
            step={0.5}
            value={uy}
            onChange={(e) => setUy(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="block">
          <span className="font-semibold">Tọa độ z của v: {vz}</span>
          <input
            type="range"
            min={-3}
            max={4}
            step={0.5}
            value={vz}
            onChange={(e) => setVz(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="block">
          <span className="font-semibold">
            Điểm M({mx}; 2; {mz})
          </span>
          <div className="flex gap-2">
            <input
              type="range"
              min={0}
              max={4}
              step={0.5}
              value={mx}
              onChange={(e) => setMx(Number(e.target.value))}
              className="w-full"
            />
            <input
              type="range"
              min={0}
              max={4}
              step={0.5}
              value={mz}
              onChange={(e) => setMz(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </label>
      </div>

      <svg
        viewBox="0 0 600 300"
        className="w-full rounded-lg bg-slate-950 text-white border border-slate-700"
      >
        <line x1={ox} y1={oy} x2={ax} y2={ay} stroke="#f87171" strokeWidth="2" />
        <line x1={ox} y1={oy} x2={bx} y2={by} stroke="#4ade80" strokeWidth="2" />
        <line x1={ox} y1={oy} x2={zx} y2={zy} stroke="#60a5fa" strokeWidth="2" />
        <text x={ax + 6} y={ay} fill="#f87171" fontWeight="700">
          x
        </text>
        <text x={bx + 6} y={by} fill="#4ade80" fontWeight="700">
          y
        </text>
        <text x={zx + 6} y={zy} fill="#60a5fa" fontWeight="700">
          z
        </text>

        <line x1={ox} y1={oy} x2={pux} y2={puy} stroke="#fbbf24" strokeWidth="3" />
        <line x1={ox} y1={oy} x2={pvx} y2={pvy} stroke="#c084fc" strokeWidth="3" />
        <line
          x1={ox}
          y1={oy}
          x2={pcx}
          y2={pcy}
          stroke="#2dd4bf"
          strokeWidth="3"
          strokeDasharray="5 3"
        />
        <circle cx={pmx} cy={pmy} r="6" fill="#f43f5e" />
        <text x={pux + 6} y={puy} fill="#fbbf24" fontSize="13">
          u
        </text>
        <text x={pvx + 6} y={pvy} fill="#c084fc" fontSize="13">
          v
        </text>
        <text x={pcx + 6} y={pcy} fill="#2dd4bf" fontSize="13">
          u × v
        </text>
        <text x={pmx + 8} y={pmy} fill="#fb7185" fontSize="13">
          M
        </text>
      </svg>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="panel p-3 text-sm">
          <strong>Tích có hướng [u, v] =</strong> ({cross.map((c) => c.toFixed(1)).join('; ')})
        </div>
        <div className="panel p-3 text-sm">
          <strong>Khoảng cách d(M, (P)) =</strong> {distToPlane.toFixed(3)}
        </div>
      </div>
    </div>
  );
}
