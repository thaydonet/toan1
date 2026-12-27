import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ExperienceComponentProps } from '../../types';
import { computeUnitCircle } from '../kham-pha-labs-math';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';

export default function TrigUnitCircleLab({ manifest }: ExperienceComponentProps) {
  const [angleDeg, setAngleDeg] = useState(30);
  const [playing, setPlaying] = useState(false);
  const [draggingM, setDraggingM] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!playing) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setPlaying(false);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setAngleDeg((prev) => (prev + 2) % 361);
    }, 50);
    return () => window.clearInterval(timer);
  }, [playing]);

  const unit = useMemo(() => computeUnitCircle(angleDeg), [angleDeg]);
  const cx = 130;
  const cy = 130;
  const r = 85;
  const px = cx + unit.cos * r;
  const py = cy - unit.sin * r;

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const sx = ((clientX - rect.left) / rect.width) * 610;
    const sy = ((clientY - rect.top) / rect.height) * 260;
    let deg = (Math.atan2(cy - sy, sx - cx) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    setAngleDeg(Math.round(deg) % 360);
  };

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    setPlaying(false);
    setDraggingM(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!draggingM) return;
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => setDraggingM(false);

  const sinPath = useMemo(() => {
    const pts: string[] = [];
    for (let deg = 0; deg <= 360; deg += 6) {
      const x = 280 + (deg / 360) * 300;
      const y = cy - Math.sin((deg * Math.PI) / 180) * r;
      pts.push(`${deg === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const cosPath = useMemo(() => {
    const pts: string[] = [];
    for (let deg = 0; deg <= 360; deg += 6) {
      const x = 280 + (deg / 360) * 300;
      const y = cy - Math.cos((deg * Math.PI) / 180) * r;
      pts.push(`${deg === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const waveX = 280 + (angleDeg / 360) * 300;

  const missions = useMemo<LabMission[]>(
    () => [
      {
        id: 'sin-eq-cos',
        title: 'Tìm góc nhọn thỏa mãn sin α = cos α (45°)',
        hint: 'Kéo điểm M trên vòng tròn hoặc nhấn nút 45°.',
        completed: Math.abs(angleDeg - 45) <= 2,
      },
      {
        id: 'tan-undef',
        title: 'Tìm góc khiến tan α không xác định (cos α = 0)',
        hint: 'Di chuyển điểm M tới 90° hoặc 270°.',
        completed: Math.abs(angleDeg - 90) <= 2 || Math.abs(angleDeg - 270) <= 2,
      },
      {
        id: 'q2-sin-half',
        title: 'Kéo điểm M sang góc phần tư II có sin α ≈ 0.5 (150°)',
        hint: 'Đưa α vào khoảng 147°–153° để thấy sin α = 0.5 và cos α < 0.',
        completed: angleDeg >= 147 && angleDeg <= 153,
      },
    ],
    [angleDeg],
  );

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary"
          style={{ minHeight: 48 }}
          onClick={() => setPlaying((prev) => !prev)}
        >
          {playing ? '⏸ Tạm dừng' : '▶️ Quay tự động'}
        </button>
        {[30, 45, 60, 90, 150, 180].map((preset) => (
          <button
            key={preset}
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 48 }}
            onClick={() => {
              setPlaying(false);
              setAngleDeg(preset);
            }}
          >
            {preset}°
          </button>
        ))}
      </div>

      <label className="block">
        <span className="font-semibold">
          Góc lượng giác α = {angleDeg}° ({unit.rad.toFixed(2)} rad) — kéo điểm M trên vòng tròn
        </span>
        <input
          type="range"
          min={0}
          max={360}
          value={angleDeg}
          onChange={(e) => {
            setPlaying(false);
            setAngleDeg(Number(e.target.value));
          }}
          className="w-full"
        />
      </label>

      <svg
        ref={svgRef}
        viewBox="0 0 610 260"
        className="w-full rounded-lg bg-slate-50 border border-slate-200 kp-drag-svg"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label="Kéo trực tiếp điểm M quanh vòng tròn lượng giác"
      >
        <line x1="25" y1={cy} x2="235" y2={cy} stroke="#94a3b8" />
        <line x1={cx} y1="25" x2={cx} y2="235" stroke="#94a3b8" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#334155" strokeWidth="2" />
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="#0f172a" strokeWidth="2.5" />
        <line x1={px} y1={cy} x2={px} y2={py} stroke="#dc2626" strokeWidth="3" />
        <line x1={cx} y1={cy} x2={px} y2={cy} stroke="#2563eb" strokeWidth="3" />
        <line x1={px} y1={py} x2={waveX} y2={py} stroke="#dc2626" strokeDasharray="4 4" />
        <circle cx={px} cy={py} r="14" fill="rgba(5, 150, 105, 0.18)" />
        <circle cx={px} cy={py} r="6.5" fill="#059669" />

        <line x1="280" y1={cy} x2="590" y2={cy} stroke="#94a3b8" />
        <path d={sinPath} fill="none" stroke="#dc2626" strokeWidth="2.5" />
        <path d={cosPath} fill="none" stroke="#2563eb" strokeWidth="2" strokeDasharray="5 3" />
        <circle cx={waveX} cy={py} r="5" fill="#dc2626" />
        <circle cx={waveX} cy={cy - unit.cos * r} r="5" fill="#2563eb" />
      </svg>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel p-3">
          <strong className="text-red-600">sin α =</strong> {unit.sin.toFixed(3)}
        </div>
        <div className="panel p-3">
          <strong className="text-blue-600">cos α =</strong> {unit.cos.toFixed(3)}
        </div>
        <div className="panel p-3">
          <strong>tan α =</strong> {unit.tan === null ? 'Không xác định' : unit.tan.toFixed(3)}
        </div>
      </div>

      <LabMissionPanel manifest={manifest} missions={missions} />
    </div>
  );
}
