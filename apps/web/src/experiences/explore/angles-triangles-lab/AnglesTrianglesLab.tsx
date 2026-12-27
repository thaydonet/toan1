import { useMemo, useState } from 'react';
import type { ExperienceComponentProps } from '../../types';
import { checkTriangleCongruence, computeTransversalAngles } from '../kham-pha-labs-math';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';

export default function AnglesTrianglesLab({ manifest }: ExperienceComponentProps) {
  const [tab, setTab] = useState<'parallel' | 'triangle'>('parallel');
  const [alpha, setAlpha] = useState(60);
  const [mode, setMode] = useState<'ccc' | 'cgc' | 'gcg'>('ccc');
  const [v1, setV1] = useState(4);
  const [v2, setV2] = useState(5);
  const [v3, setV3] = useState(6);

  const parallel = useMemo(() => computeTransversalAngles(alpha), [alpha]);
  const tri = useMemo(() => checkTriangleCongruence(mode, [v1, v2, v3]), [mode, v1, v2, v3]);

  const rad = (parallel.alphaDeg * Math.PI) / 180;
  const dx = 110 / Math.tan(rad);

  const selectMode = (next: 'ccc' | 'cgc' | 'gcg') => {
    setMode(next);
    if (next === 'ccc') {
      setV1(4);
      setV2(5);
      setV3(6);
    } else if (next === 'cgc') {
      setV1(5);
      setV2(60);
      setV3(6);
    } else {
      setV1(55);
      setV2(6);
      setV3(65);
    }
  };

  const missions = useMemo<LabMission[]>(
    () => [
      {
        id: 'right-transversal',
        title: 'Chỉnh góc cắt tuyến vuông góc (α = 90°)',
        hint: 'Ở tab "Góc & Song song", kéo thanh α đúng tới 90°.',
        completed: tab === 'parallel' && parallel.alphaDeg === 90,
      },
      {
        id: 'invalid-triangle',
        title: 'Tạo một bộ 3 yếu tố vi phạm bất đẳng thức tam giác',
        hint: 'Sang tab "Tam giác bằng nhau", thử đặt AB = 2, BC = 3, AC = 10.',
        completed: tab === 'triangle' && !tri.valid,
      },
      {
        id: 'cgc-or-gcg',
        title: 'Dựng tam giác hợp lệ theo trường hợp c-g-c hoặc g-c-g',
        hint: 'Chọn nút "c - g - c" hoặc "g - c - g" và đảm bảo tam giác hợp lệ.',
        completed: tab === 'triangle' && tri.valid && mode !== 'ccc',
      },
    ],
    [tab, parallel.alphaDeg, tri.valid, mode],
  );

  const scaledTriangle = useMemo(() => {
    if (!tri.valid) return '';
    const xs = tri.vertices.map((p) => p[0]);
    const ys = tri.vertices.map((p) => p[1]);
    const maxW = Math.max(1, Math.max(...xs) - Math.min(...xs));
    const maxH = Math.max(1, Math.max(...ys) - Math.min(...ys));
    const scale = Math.min(340 / maxW, 180 / maxH);
    const minX = Math.min(...xs);
    return tri.vertices
      .map(([px, py]) => `${130 + (px - minX) * scale},${220 - py * scale}`)
      .join(' ');
  }, [tri]);

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap gap-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'parallel'}
          className={tab === 'parallel' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ minHeight: 48 }}
          onClick={() => setTab('parallel')}
        >
          ∥ Góc &amp; Song song
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'triangle'}
          className={tab === 'triangle' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ minHeight: 48 }}
          onClick={() => setTab('triangle')}
        >
          △ Tam giác bằng nhau
        </button>
      </div>

      {tab === 'parallel' ? (
        <div className="space-y-4">
          <label className="block">
            <span className="font-semibold">Góc cắt tuyến α = {parallel.alphaDeg}°</span>
            <input
              type="range"
              min={25}
              max={155}
              value={alpha}
              onChange={(e) => setAlpha(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <svg
            viewBox="0 0 600 240"
            className="w-full rounded-lg bg-slate-50 border border-slate-200"
          >
            <line x1="50" y1="75" x2="550" y2="75" stroke="#1d4ed8" strokeWidth="3" />
            <line x1="50" y1="165" x2="550" y2="165" stroke="#1d4ed8" strokeWidth="3" />
            <line
              x1={300 + dx * 1.1}
              y1="20"
              x2={300 - dx * 1.1}
              y2="220"
              stroke="#dc2626"
              strokeWidth="3"
            />
            <text x="65" y="65" fontSize="14" fontWeight="700" fill="#1d4ed8">
              a ∥ b
            </text>
            <text x={320} y="65" fontSize="14" fontWeight="700" fill="#047857">
              Đồng vị: {parallel.correspondingDeg}°
            </text>
            <text x={200} y="154" fontSize="14" fontWeight="700" fill="#b45309">
              So le trong: {parallel.alternateInteriorDeg}°
            </text>
            <text x={325} y="154" fontSize="14" fontWeight="700" fill="#475569">
              Trong cùng phía bù: {parallel.supplementaryDeg}°
            </text>
          </svg>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="panel p-3">
              <strong>So le trong:</strong> {parallel.alternateInteriorDeg}°
            </div>
            <div className="panel p-3">
              <strong>Đồng vị:</strong> {parallel.correspondingDeg}°
            </div>
            <div className="panel p-3">
              <strong>Tổng trong cùng phía:</strong> {parallel.coInteriorSumDeg}°
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['ccc', 'cgc', 'gcg'] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={mode === m ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ minHeight: 48 }}
                onClick={() => selectMode(m)}
              >
                {m === 'ccc' ? 'c - c - c' : m === 'cgc' ? 'c - g - c' : 'g - c - g'}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="font-semibold">
                {mode === 'gcg' ? `Góc B = ${v1}°` : `Cạnh AB = ${v1}`}
              </span>
              <input
                type="range"
                min={mode === 'gcg' ? 15 : 1}
                max={mode === 'gcg' ? 120 : 12}
                value={v1}
                onChange={(e) => setV1(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="font-semibold">
                {mode === 'cgc' ? `Góc A = ${v2}°` : `Cạnh BC = ${v2}`}
              </span>
              <input
                type="range"
                min={mode === 'cgc' ? 15 : 1}
                max={mode === 'cgc' ? 150 : 12}
                value={v2}
                onChange={(e) => setV2(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="font-semibold">
                {mode === 'gcg' ? `Góc C = ${v3}°` : `Cạnh AC = ${v3}`}
              </span>
              <input
                type="range"
                min={mode === 'gcg' ? 15 : 1}
                max={mode === 'gcg' ? 120 : 12}
                value={v3}
                onChange={(e) => setV3(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>

          {tri.valid ? (
            <div className="space-y-3">
              <svg
                viewBox="0 0 600 250"
                className="w-full rounded-lg bg-slate-50 border border-slate-200"
              >
                <polygon points={scaledTriangle} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="3" />
              </svg>
              <div className="panel p-3 text-sm">
                <strong>3 cạnh:</strong> {tri.sides.map((s) => s.toFixed(2)).join(' · ')} |{' '}
                <strong>3 góc:</strong> {tri.anglesDeg.map((g) => `${g.toFixed(1)}°`).join(' + ')} ={' '}
                {(tri.anglesDeg[0] + tri.anglesDeg[1] + tri.anglesDeg[2]).toFixed(1)}°
              </div>
            </div>
          ) : (
            <div className="panel p-4 text-amber-700 font-semibold">{tri.reason}</div>
          )}
        </div>
      )}

      <LabMissionPanel manifest={manifest} missions={missions} />
    </div>
  );
}
