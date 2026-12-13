import { useEffect, useMemo, useState } from 'react';
import type { ExperienceComponentProps } from '../../types';
import { computeUnitCircle } from '../kham-pha-labs-math';
import { completeDiscoveryFormat } from '../../../lib/kham-pha/passport';

export default function TrigUnitCircleLab({ manifest }: ExperienceComponentProps) {
  const [angleDeg, setAngleDeg] = useState(45);
  const [playing, setPlaying] = useState(false);
  const [rewarded, setRewarded] = useState(false);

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

  const finishMission = () => {
    completeDiscoveryFormat(11, 'lab', manifest.id, { stars: 3, coins: 15 });
    setRewarded(true);
  };

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-primary"
            style={{ minHeight: 48 }}
            onClick={() => setPlaying((prev) => !prev)}
          >
            {playing ? '⏸ Tạm dừng' : '▶️ Quay tự động'}
          </button>
          {[30, 45, 60, 90, 180].map((preset) => (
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
        <button
          type="button"
          className={rewarded ? 'btn btn-secondary' : 'btn btn-accent'}
          style={{ minHeight: 48 }}
          onClick={finishMission}
        >
          {rewarded ? '✓ Đã hoàn thành nhiệm vụ' : '⭐ Hoàn thành nhiệm vụ (+3 ⭐)'}
        </button>
      </div>

      <label className="block">
        <span className="font-semibold">
          Góc lượng giác α = {angleDeg}° ({unit.rad.toFixed(2)} rad)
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

      <svg viewBox="0 0 610 260" className="w-full rounded-lg bg-slate-50 border border-slate-200">
        <line x1="25" y1={cy} x2="235" y2={cy} stroke="#94a3b8" />
        <line x1={cx} y1="25" x2={cx} y2="235" stroke="#94a3b8" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#334155" strokeWidth="2" />
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="#0f172a" strokeWidth="2.5" />
        <line x1={px} y1={cy} x2={px} y2={py} stroke="#dc2626" strokeWidth="3" />
        <line x1={cx} y1={cy} x2={px} y2={cy} stroke="#2563eb" strokeWidth="3" />
        <line x1={px} y1={py} x2={waveX} y2={py} stroke="#dc2626" strokeDasharray="4 4" />
        <circle cx={px} cy={py} r="6" fill="#059669" />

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
    </div>
  );
}
