import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ExperienceComponentProps } from '../../types';
import {
  crossProduct3D,
  pointToPlaneDistance,
  projectPoint3D,
  projectPointToPlane,
  sampleSphereGreatCircle,
} from '../kham-pha-labs-math';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';

const PLANE_P: readonly [number, number, number, number] = [1, 1, 1, -3]; // x + y + z - 3 = 0
const SPHERE_CENTER: readonly [number, number, number] = [1, 1, 1];
const INITIAL_YAW = 38;

export default function OxyzSpaceLab({ manifest }: ExperienceComponentProps) {
  const [yaw, setYaw] = useState(INITIAL_YAW);
  const [pitch, setPitch] = useState(24);
  const [ux, setUx] = useState(3);
  const [uy, setUy] = useState(1);
  const [vz, setVz] = useState(3);
  const [mx, setMx] = useState(2);
  const [mz, setMz] = useState(3);
  const [showSphere, setShowSphere] = useState(false);
  const [sphereR, setSphereR] = useState(1.5);

  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  const u: [number, number, number] = [ux, uy, 1];
  const v: [number, number, number] = [0, 3, vz];
  const mPt: [number, number, number] = [mx, 2, mz];
  const cross = useMemo(() => crossProduct3D(u, v), [ux, uy, vz]);
  const distToPlane = useMemo(() => pointToPlaneDistance(mPt, PLANE_P), [mx, mz]);
  const projH = useMemo(() => projectPointToPlane(mPt, PLANE_P), [mx, mz]);

  const cx = 300;
  const cy = 180;
  const proj = (pt: readonly [number, number, number]) => {
    const p = projectPoint3D(pt, yaw, pitch, 30);
    return [cx + p.x, cy + p.y] as const;
  };

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    dragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    const nextYaw = ((((dragRef.current.yaw + dx * 0.55) % 360) + 540) % 360) - 180;
    const nextPitch = Math.max(5, Math.min(75, dragRef.current.pitch + dy * 0.35));
    setYaw(Math.round(nextYaw));
    setPitch(Math.round(nextPitch));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const [ox, oy] = proj([0, 0, 0]);
  const [ax, ay] = proj([5, 0, 0]);
  const [bx, by] = proj([0, 5, 0]);
  const [zx, zy] = proj([0, 0, 5]);
  const [pux, puy] = proj(u);
  const [pvx, pvy] = proj(v);
  const [pcx, pcy] = proj([cross[0] / 3, cross[1] / 3, cross[2] / 3]);
  const [pmx, pmy] = proj(mPt);
  const [phx, phy] = proj(projH);

  // Plane (P) intercepts: (3,0,0), (0,3,0), (0,0,3)
  const p1 = proj([3, 0, 0]);
  const p2 = proj([0, 3, 0]);
  const p3 = proj([0, 0, 3]);
  const pMid12 = proj([1.5, 1.5, 0]);
  const pMid23 = proj([0, 1.5, 1.5]);
  const pMid13 = proj([1.5, 0, 1.5]);
  const pLabel = proj([1.15, 1.15, 0.7]);

  // Sphere (S) great circles
  const sphereLoops = useMemo(() => {
    if (!showSphere) return [];
    return (['xy', 'yz', 'xz'] as const).map((axis) => {
      const pts = sampleSphereGreatCircle(SPHERE_CENTER, sphereR, axis, 48);
      return pts
        .map((pt) => {
          const [sx, sy] = proj(pt);
          return `${sx.toFixed(1)},${sy.toFixed(1)}`;
        })
        .join(' ');
    });
  }, [showSphere, sphereR, yaw, pitch]);
  const [ix, iy] = proj(SPHERE_CENTER);

  const missions = useMemo<LabMission[]>(
    () => [
      {
        id: 'rotate-3d',
        title: 'Kéo xoay không gian 3D (đổi góc nhìn ít nhất 20°)',
        hint: 'Chạm và kéo chuột trực tiếp trên nền đen 3D để xoay hệ trục Oxyz.',
        completed: Math.abs(yaw - INITIAL_YAW) >= 20,
      },
      {
        id: 'point-on-plane',
        title: 'Đưa điểm M(x; 2; z) nằm ngay trên mặt phẳng (P): x + y + z − 3 = 0',
        hint: 'Vì y = 2, hãy chỉnh x và z sao cho x + z = 1 (ví dụ x = 0.5, z = 0.5 hoặc x = 1, z = 0).',
        completed: distToPlane < 0.01,
      },
      {
        id: 'sphere-explore',
        title: 'Bật Mặt cầu (S) và chỉnh bán kính R ≥ 2',
        hint: 'Nhấn nút "Hiện mặt cầu (S)" rồi kéo thanh trượt bán kính R lên từ 2.0 trở lên.',
        completed: showSphere && sphereR >= 2,
      },
    ],
    [yaw, distToPlane, showSphere, sphereR],
  );

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted">
          Kéo trực tiếp trên khung 3D để xoay hệ trục <strong>Oxyz</strong>, quan sát mặt phẳng{' '}
          <strong>(P): x + y + z − 3 = 0</strong>, hình chiếu vuông góc <strong>H</strong> của{' '}
          <strong>M(x; 2; z)</strong> và mặt cầu tâm <strong>I(1; 1; 1)</strong>.
        </div>
        <button
          type="button"
          className={showSphere ? 'btn btn-primary' : 'btn btn-secondary'}
          style={{ minHeight: 44 }}
          onClick={() => setShowSphere((prev) => !prev)}
        >
          {showSphere ? '🌐 Ẩn mặt cầu (S)' : '🌐 Hiện mặt cầu (S)'}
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
              aria-label="Hoành độ x của M"
              onChange={(e) => setMx(Number(e.target.value))}
              className="w-full"
            />
            <input
              type="range"
              min={0}
              max={4}
              step={0.5}
              value={mz}
              aria-label="Cao độ z của M"
              onChange={(e) => setMz(Number(e.target.value))}
              className="w-full"
            />
          </div>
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
      </div>

      {showSphere && (
        <label className="block">
          <span className="font-semibold">
            Bán kính mặt cầu (S) tâm I(1; 1; 1): R = {sphereR.toFixed(1)}
          </span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.25}
            value={sphereR}
            onChange={(e) => setSphereR(Number(e.target.value))}
            className="w-full"
          />
        </label>
      )}

      <svg
        viewBox="0 0 600 340"
        className="w-full rounded-lg bg-slate-950 text-white border border-slate-700 kp-drag-svg"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label="Kéo để xoay không gian 3D Oxyz"
      >
        {/* Translucent plane (P): x + y + z - 3 = 0 */}
        <polygon
          points={`${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`}
          fill="rgba(56, 189, 248, 0.16)"
          stroke="rgba(56, 189, 248, 0.72)"
          strokeWidth="1.5"
        />
        <line
          x1={pMid12[0]}
          y1={pMid12[1]}
          x2={p3[0]}
          y2={p3[1]}
          stroke="rgba(125, 211, 252, 0.35)"
          strokeDasharray="4 4"
        />
        <line
          x1={pMid23[0]}
          y1={pMid23[1]}
          x2={p1[0]}
          y2={p1[1]}
          stroke="rgba(125, 211, 252, 0.35)"
          strokeDasharray="4 4"
        />
        <line
          x1={pMid13[0]}
          y1={pMid13[1]}
          x2={p2[0]}
          y2={p2[1]}
          stroke="rgba(125, 211, 252, 0.35)"
          strokeDasharray="4 4"
        />
        <text x={pLabel[0]} y={pLabel[1]} fill="#7dd3fc" fontSize="13" fontWeight="700">
          (P)
        </text>

        {/* Coordinate axes */}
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

        {/* Toggleable sphere (S) great circles */}
        {showSphere && (
          <g>
            {sphereLoops.map((points, idx) => (
              <polyline
                key={idx}
                points={points}
                fill="none"
                stroke={idx === 0 ? 'rgba(244, 114, 182, 0.72)' : 'rgba(192, 132, 252, 0.55)'}
                strokeWidth="1.6"
              />
            ))}
            <circle cx={ix} cy={iy} r="4.5" fill="#f472b6" />
            <text x={ix + 7} y={iy - 5} fill="#f472b6" fontSize="12" fontWeight="700">
              I
            </text>
          </g>
        )}

        {/* Vectors u, v, u x v */}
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

        {/* Orthogonal projection segment MH and foot H */}
        <line
          x1={pmx}
          y1={pmy}
          x2={phx}
          y2={phy}
          stroke="#38bdf8"
          strokeWidth="2.2"
          strokeDasharray="4 4"
        />
        <circle cx={phx} cy={phy} r="5" fill="#38bdf8" />
        <text x={phx + 8} y={phy + 4} fill="#38bdf8" fontSize="12" fontWeight="700">
          H
        </text>

        <circle cx={pmx} cy={pmy} r="6.5" fill="#f43f5e" />
        <text x={pux + 6} y={puy} fill="#fbbf24" fontSize="13">
          u
        </text>
        <text x={pvx + 6} y={pvy} fill="#c084fc" fontSize="13">
          v
        </text>
        <text x={pcx + 6} y={pcy} fill="#2dd4bf" fontSize="13">
          u × v
        </text>
        <text x={pmx + 8} y={pmy} fill="#fb7185" fontSize="13" fontWeight="700">
          M
        </text>
      </svg>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel p-3 text-sm">
          <strong>Tích có hướng [u, v] =</strong> ({cross.map((c) => c.toFixed(1)).join('; ')})
        </div>
        <div className="panel p-3 text-sm">
          <strong>Khoảng cách d(M, (P)) =</strong> {distToPlane.toFixed(3)}
        </div>
        <div className="panel p-3 text-sm">
          <strong>Hình chiếu H =</strong> ({projH.map((c) => c.toFixed(2)).join('; ')})
        </div>
      </div>

      <LabMissionPanel manifest={manifest} missions={missions} />
    </div>
  );
}
