import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ANGLE_ROUNDS,
  FRACTION_DENOMINATOR_CHOICES,
  FRACTION_ROUNDS,
  LINEAR_ROUNDS,
  PARABOLA_ROUNDS,
  TANGENT_ROUNDS,
  VECTOR_ROUNDS,
  evaluateAngleShot,
  evaluateFractionOrder,
  evaluateLinearTrajectory,
  evaluateParabolaShot,
  evaluateTangentHunt,
  evaluateVectorMission,
  type DiscoveryMiniGameMeta,
} from '../../lib/kham-pha/mini-games-engine';
import {
  DISCOVERY_PROGRESS_EVENT,
  completeDiscoveryFormat,
  isDiscoveryCompleted,
  readDiscoveryProgress,
} from '../../lib/kham-pha/passport';

const TOTAL_ROUNDS = 5;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy - r * Math.sin(rad)];
}

function buildPizzaSlicePath(
  cx: number,
  cy: number,
  r: number,
  idx: number,
  total: number,
): string {
  const startDeg = 90 - (idx * 360) / total;
  const endDeg = 90 - ((idx + 1) * 360) / total;
  const [x1, y1] = polarToCartesian(cx, cy, r, startDeg);
  const [x2, y2] = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = 360 / total > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
}

export function MiniGameArena({ game }: { game: DiscoveryMiniGameMeta }) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [roundCleared, setRoundCleared] = useState(false);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<{ hit: boolean; text: string } | null>(null);
  const [passportDone, setPassportDone] = useState(false);

  // Per-game interactive state
  const [shotDeg, setShotDeg] = useState(60);
  const [draggingStage, setDraggingStage] = useState(false);

  const [pizzaDen, setPizzaDen] = useState(4);
  const [selectedSlices, setSelectedSlices] = useState<number[]>([]);

  const [linA, setLinA] = useState(1);
  const [linB, setLinB] = useState(0);

  const [parA, setParA] = useState(-0.15);
  const [parB, setParB] = useState(1.5);

  const [vecV, setVecV] = useState<[number, number]>([1, 1]);

  const [tanX0, setTanX0] = useState(0);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const rewardedRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      const done = isDiscoveryCompleted(readDiscoveryProgress(), 'game', game.id);
      setPassportDone(done);
      if (done) rewardedRef.current = true;
    };
    sync();
    window.addEventListener(DISCOVERY_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISCOVERY_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [game.id]);

  // Reset per-round defaults when changing round
  const resetInputsForRound = (nextIdx: number) => {
    setRoundCleared(false);
    setFeedback(null);
    if (game.slug === 'ban-cung-goc-do') {
      setShotDeg(60);
    } else if (game.slug === 'cat-banh-phan-so') {
      setPizzaDen(4);
      setSelectedSlices([]);
    } else if (game.slug === 'lai-tau-toa-do') {
      setLinA(1);
      setLinB(0);
    } else if (game.slug === 'ban-bong-parabol') {
      const r = PARABOLA_ROUNDS[nextIdx] ?? PARABOLA_ROUNDS[0]!;
      setParA(-0.15);
      setParB(r.fixedB ?? 1.5);
    } else if (game.slug === 'chien-thuat-vector') {
      setVecV([1, 1]);
    } else if (game.slug === 'san-tiep-tuyen') {
      setTanX0(-1);
    }
  };

  useEffect(() => {
    resetInputsForRound(0);
  }, [game.slug]);

  const currentPrompt = useMemo(() => {
    switch (game.slug) {
      case 'ban-cung-goc-do':
        return ANGLE_ROUNDS[roundIdx]?.prompt ?? '';
      case 'cat-banh-phan-so':
        return FRACTION_ROUNDS[roundIdx]?.prompt ?? '';
      case 'lai-tau-toa-do':
        return LINEAR_ROUNDS[roundIdx]?.prompt ?? '';
      case 'ban-bong-parabol':
        return PARABOLA_ROUNDS[roundIdx]?.prompt ?? '';
      case 'chien-thuat-vector':
        return VECTOR_ROUNDS[roundIdx]?.prompt ?? '';
      case 'san-tiep-tuyen':
        return TANGENT_ROUNDS[roundIdx]?.prompt ?? '';
    }
  }, [game.slug, roundIdx]);

  const evaluateCurrentRound = () => {
    if (roundCleared || finished) return;
    let res: { hit: boolean; feedback: string };

    if (game.slug === 'ban-cung-goc-do') {
      const r = ANGLE_ROUNDS[roundIdx]!;
      res = evaluateAngleShot(shotDeg, r.targetDeg);
    } else if (game.slug === 'cat-banh-phan-so') {
      const r = FRACTION_ROUNDS[roundIdx]!;
      res = evaluateFractionOrder(
        selectedSlices.length,
        pizzaDen,
        r.targetNum,
        r.targetDen,
        r.minDen,
      );
    } else if (game.slug === 'lai-tau-toa-do') {
      const r = LINEAR_ROUNDS[roundIdx]!;
      res = evaluateLinearTrajectory(linA, linB, r.gates);
    } else if (game.slug === 'ban-bong-parabol') {
      const r = PARABOLA_ROUNDS[roundIdx]!;
      res = evaluateParabolaShot(parA, r.fixedB ?? parB, r);
    } else if (game.slug === 'chien-thuat-vector') {
      const r = VECTOR_ROUNDS[roundIdx]!;
      res = evaluateVectorMission(r.u, vecV, r);
    } else {
      const r = TANGENT_ROUNDS[roundIdx]!;
      res = evaluateTangentHunt(tanX0, r);
    }

    setFeedback({ hit: res.hit, text: res.feedback });
    if (res.hit) {
      setRoundCleared(true);
      setScore((prev) => prev + 1);
      setStreak((prev) => prev + 1);
    } else {
      setStreak(0);
    }
  };

  const advanceRound = () => {
    if (roundIdx + 1 >= TOTAL_ROUNDS) {
      setFinished(true);
      if (score >= 3 && !rewardedRef.current && !passportDone) {
        rewardedRef.current = true;
        for (const grade of game.grades) {
          completeDiscoveryFormat(grade, 'game', game.id, {
            stars: game.rewardStars,
            coins: game.rewardCoins,
          });
        }
        setPassportDone(true);
      }
    } else {
      const nextIdx = roundIdx + 1;
      setRoundIdx(nextIdx);
      resetInputsForRound(nextIdx);
    }
  };

  const restartGame = () => {
    setRoundIdx(0);
    setScore(0);
    setStreak(0);
    setFinished(false);
    resetInputsForRound(0);
  };

  // Pointer drag helpers
  const handleStagePointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    if (game.slug === 'ban-cung-goc-do') {
      const sx = ((clientX - rect.left) / rect.width) * 600;
      const sy = ((clientY - rect.top) / rect.height) * 320;
      const deg = Math.round((Math.atan2(265 - sy, sx - 300) * 180) / Math.PI);
      setShotDeg(Math.max(0, Math.min(180, deg)));
    } else if (game.slug === 'chien-thuat-vector') {
      const sx = ((clientX - rect.left) / rect.width) * 600;
      const sy = ((clientY - rect.top) / rect.height) * 340;
      const vx = Math.round((sx - 300) / 30);
      const vy = Math.round((170 - sy) / 30);
      setVecV([Math.max(-5, Math.min(5, vx)), Math.max(-5, Math.min(5, vy))]);
    } else if (game.slug === 'san-tiep-tuyen') {
      const sx = ((clientX - rect.left) / rect.width) * 600;
      const x = Number(Math.max(-3.5, Math.min(3.5, (sx - 300) / 68)).toFixed(2));
      setTanX0(x);
    }
  };

  const pointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    setDraggingStage(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    handleStagePointer(e.clientX, e.clientY);
  };
  const pointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!draggingStage) return;
    handleStagePointer(e.clientX, e.clientY);
  };
  const pointerUp = () => setDraggingStage(false);

  const renderAngleGame = () => {
    const r = ANGLE_ROUNDS[roundIdx]!;
    const cx = 300;
    const cy = 265;
    const radius = 195;
    const [tx, ty] = polarToCartesian(cx, cy, radius, r.targetDeg);
    const [ax, ay] = polarToCartesian(cx, cy, radius, shotDeg);

    return (
      <div className="space-y-4">
        <svg
          ref={svgRef}
          viewBox="0 0 600 320"
          className="w-full rounded-xl bg-slate-50 border border-slate-200 kp-drag-svg"
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
          aria-label="Kéo cung trên thước đo độ từ 0 đến 180 độ"
        >
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy} Z`}
            fill="#ecfdf5"
            stroke="#0f766e"
            strokeWidth="3"
          />
          {Array.from({ length: 13 }, (_, i) => i * 15).map((deg) => {
            const [x1, y1] = polarToCartesian(cx, cy, radius - 12, deg);
            const [x2, y2] = polarToCartesian(cx, cy, radius, deg);
            const [lx, ly] = polarToCartesian(cx, cy, radius + 20, deg);
            return (
              <g key={deg}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#0f766e"
                  strokeWidth={deg % 45 === 0 ? 3 : 1.5}
                />
                {deg % 30 === 0 && (
                  <text
                    x={lx}
                    y={ly + 5}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    fill="#0f766e"
                  >
                    {deg}°
                  </text>
                )}
              </g>
            );
          })}
          {/* Base ray */}
          <line x1={cx} y1={cy} x2={cx + radius} y2={cy} stroke="#0f172a" strokeWidth="4" />
          {/* Target bullseye */}
          <circle
            cx={tx}
            cy={ty}
            r="18"
            fill="rgba(239, 68, 68, 0.22)"
            stroke="#dc2626"
            strokeWidth="2.5"
          />
          <circle cx={tx} cy={ty} r="7" fill="#dc2626" />
          {/* Live aimed ray */}
          <line
            x1={cx}
            y1={cy}
            x2={ax}
            y2={ay}
            stroke="#2563eb"
            strokeWidth="4"
            strokeDasharray="8 5"
          />
          <circle cx={ax} cy={ay} r="9" fill="#2563eb" />
          <circle cx={cx} cy={cy} r="7" fill="#0f172a" />
          <text
            x={cx}
            y={cy + 34}
            textAnchor="middle"
            fontSize="18"
            fontWeight="800"
            fill="#1d4ed8"
          >
            Góc hiện tại: {shotDeg}°
          </text>
        </svg>

        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={180}
            value={shotDeg}
            onChange={(e) => setShotDeg(Number(e.target.value))}
            aria-label="Chọn góc bắn"
            className="w-full"
          />
          <div className="flex flex-wrap gap-2">
            {[30, 45, 60, 90, 120, 135, 150].map((val) => (
              <button
                key={val}
                type="button"
                className={
                  shotDeg === val ? 'btn btn-primary kp-touch-btn' : 'btn btn-ghost kp-touch-btn'
                }
                onClick={() => setShotDeg(val)}
              >
                {val}°
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderFractionGame = () => {
    const r = FRACTION_ROUNDS[roundIdx]!;
    const cx = 300;
    const cy = 165;
    const radius = 128;

    const toggleSlice = (idx: number) => {
      setSelectedSlices((prev) =>
        prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
      );
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold">Chọn số lát cắt (mẫu số):</span>
          <div className="flex flex-wrap gap-1.5">
            {FRACTION_DENOMINATOR_CHOICES.map((d) => (
              <button
                key={d}
                type="button"
                className={
                  pizzaDen === d ? 'btn btn-primary kp-touch-btn' : 'btn btn-secondary kp-touch-btn'
                }
                onClick={() => {
                  setPizzaDen(d);
                  setSelectedSlices([]);
                }}
              >
                {d} lát
              </button>
            ))}
          </div>
        </div>

        <svg
          viewBox="0 0 600 330"
          className="w-full rounded-xl bg-amber-50 border border-amber-200"
        >
          {Array.from({ length: pizzaDen }, (_, idx) => {
            const active = selectedSlices.includes(idx);
            return (
              <path
                key={idx}
                d={buildPizzaSlicePath(cx, cy, radius, idx, pizzaDen)}
                className="kp-pizza-slice"
                fill={active ? '#f59e0b' : '#ffffff'}
                stroke="#92400e"
                strokeWidth="2.5"
                onClick={() => toggleSlice(idx)}
              />
            );
          })}
          <circle
            cx={cx}
            cy={cy}
            r={radius + 6}
            fill="none"
            stroke="#b45309"
            strokeWidth="6"
            pointerEvents="none"
          />
          <text x={cx} y={316} textAnchor="middle" fontSize="20" fontWeight="800" fill="#78350f">
            Đang lấy: {selectedSlices.length} / {pizzaDen} · Mục tiêu: {r.targetNum}/{r.targetDen}
          </text>
        </svg>
      </div>
    );
  };

  const renderLinearGame = () => {
    const r = LINEAR_ROUNDS[roundIdx]!;
    const ox = 300;
    const oy = 170;
    const sc = 32;
    const sx = (x: number) => ox + x * sc;
    const sy = (y: number) => oy - y * sc;

    return (
      <div className="space-y-4">
        <svg
          viewBox="0 0 600 340"
          className="w-full rounded-xl bg-slate-950 border border-slate-700"
        >
          {Array.from({ length: 11 }, (_, i) => i - 5).map((n) => (
            <g key={n}>
              <line x1={sx(n)} y1={10} x2={sx(n)} y2={330} stroke="#1e293b" strokeWidth="1" />
              <line x1={120} y1={sy(n)} x2={480} y2={sy(n)} stroke="#1e293b" strokeWidth="1" />
            </g>
          ))}
          <line x1={100} y1={oy} x2={500} y2={oy} stroke="#64748b" strokeWidth="2" />
          <line x1={ox} y1={10} x2={ox} y2={330} stroke="#64748b" strokeWidth="2" />
          {/* Trajectory */}
          <line
            x1={sx(-5)}
            y1={sy(linA * -5 + linB)}
            x2={sx(5)}
            y2={sy(linA * 5 + linB)}
            stroke="#38bdf8"
            strokeWidth="4"
          />
          {/* Target gates */}
          {r.gates.map(([gx, gy], idx) => (
            <g key={idx}>
              <circle
                cx={sx(gx)}
                cy={sy(gy)}
                r="14"
                fill="rgba(250, 204, 21, 0.25)"
                stroke="#facc15"
                strokeWidth="3"
              />
              <circle cx={sx(gx)} cy={sy(gy)} r="5" fill="#facc15" />
              <text x={sx(gx) + 16} y={sy(gy) - 8} fill="#fde047" fontSize="14" fontWeight="700">
                {idx === 0 ? 'A' : 'B'}({gx}; {gy})
              </text>
            </g>
          ))}
          <text x="18" y="34" fill="#7dd3fc" fontSize="18" fontWeight="800">
            y = {linA}x {linB >= 0 ? `+ ${linB}` : `− ${Math.abs(linB)}`}
          </text>
        </svg>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="font-semibold">Hệ số góc a = {linA}</span>
            <input
              type="range"
              min={-3}
              max={3}
              step={0.5}
              value={linA}
              onChange={(e) => setLinA(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="block">
            <span className="font-semibold">Tung độ gốc b = {linB}</span>
            <input
              type="range"
              min={-4}
              max={4}
              step={0.5}
              value={linB}
              onChange={(e) => setLinB(Number(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
      </div>
    );
  };

  const renderParabolaGame = () => {
    const r = PARABOLA_ROUNDS[roundIdx]!;
    const activeB = r.fixedB ?? parB;
    const ox = 70;
    const oy = 290;
    const sx = (x: number) => ox + x * 72;
    const sy = (y: number) => oy - y * 48;

    const pts: string[] = [];
    for (let i = 0; i <= 70; i += 1) {
      const x = (7 * i) / 70;
      const y = parA * x * x + activeB * x;
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`);
    }

    return (
      <div className="space-y-4">
        <svg
          viewBox="0 0 600 320"
          className="w-full rounded-xl bg-slate-50 border border-slate-200"
        >
          <line x1={30} y1={oy} x2={580} y2={oy} stroke="#334155" strokeWidth="3" />
          <line x1={ox} y1={20} x2={ox} y2={305} stroke="#94a3b8" strokeWidth="2" />
          {r.obstacle && (
            <rect
              x={sx(r.obstacle.x) - 10}
              y={sy(r.obstacle.height)}
              width={20}
              height={oy - sy(r.obstacle.height)}
              rx="4"
              fill="#dc2626"
              fillOpacity="0.82"
            />
          )}
          <path
            d={pts.join(' ')}
            fill="none"
            stroke="#2563eb"
            strokeWidth="4"
            strokeDasharray="8 5"
          />
          {/* Player */}
          <circle cx={sx(0)} cy={sy(0)} r="10" fill="#0f766e" />
          {/* Hoop */}
          <line
            x1={sx(r.hoop[0]) - 22}
            y1={sy(r.hoop[1])}
            x2={sx(r.hoop[0]) + 22}
            y2={sy(r.hoop[1])}
            stroke="#ea580c"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx={sx(r.hoop[0])} cy={sy(r.hoop[1])} r="6" fill="#ea580c" />
          <text
            x={sx(r.hoop[0])}
            y={sy(r.hoop[1]) - 16}
            textAnchor="middle"
            fontSize="14"
            fontWeight="800"
            fill="#c2410c"
          >
            Rổ ({r.hoop[0]}; {r.hoop[1]})
          </text>
          <text x="16" y="30" fontSize="16" fontWeight="800" fill="#1d4ed8">
            y = {parA.toFixed(2)}x² + {activeB.toFixed(2)}x
          </text>
        </svg>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="font-semibold">Bề lõm a = {parA.toFixed(2)}</span>
            <input
              type="range"
              min={-1}
              max={-0.05}
              step={0.05}
              value={parA}
              onChange={(e) => setParA(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="block">
            <span className="font-semibold">
              Độ dốc phóng b = {activeB.toFixed(2)} {r.fixedB !== undefined ? '(cố định)' : ''}
            </span>
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.25}
              value={activeB}
              disabled={r.fixedB !== undefined}
              onChange={(e) => setParB(Number(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
      </div>
    );
  };

  const renderVectorGame = () => {
    const r = VECTOR_ROUNDS[roundIdx]!;
    const ox = 300;
    const oy = 170;
    const sc = 30;
    const sx = (x: number) => ox + x * sc;
    const sy = (y: number) => oy - y * sc;
    const res: [number, number] =
      r.mode === 'sub'
        ? [r.u[0] - vecV[0], r.u[1] - vecV[1]]
        : [r.u[0] + vecV[0], r.u[1] + vecV[1]];

    return (
      <div className="space-y-4">
        <svg
          ref={svgRef}
          viewBox="0 0 600 340"
          className="w-full rounded-xl bg-slate-950 border border-slate-700 kp-drag-svg"
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
          aria-label="Kéo để thay đổi tọa độ vector v"
        >
          {Array.from({ length: 11 }, (_, i) => i - 5).map((n) => (
            <g key={n}>
              <line x1={sx(n)} y1={20} x2={sx(n)} y2={320} stroke="#1e293b" strokeWidth="1" />
              <line x1={150} y1={sy(n)} x2={450} y2={sy(n)} stroke="#1e293b" strokeWidth="1" />
            </g>
          ))}
          <line x1={140} y1={oy} x2={460} y2={oy} stroke="#64748b" strokeWidth="2" />
          <line x1={ox} y1={15} x2={ox} y2={325} stroke="#64748b" strokeWidth="2" />
          {/* Vector u */}
          <line x1={ox} y1={oy} x2={sx(r.u[0])} y2={sy(r.u[1])} stroke="#38bdf8" strokeWidth="4" />
          <text x={sx(r.u[0]) + 8} y={sy(r.u[1]) - 6} fill="#38bdf8" fontSize="14" fontWeight="800">
            u({r.u[0]}; {r.u[1]})
          </text>
          {/* Vector v */}
          <line
            x1={ox}
            y1={oy}
            x2={sx(vecV[0])}
            y2={sy(vecV[1])}
            stroke="#c084fc"
            strokeWidth="4"
          />
          <circle cx={sx(vecV[0])} cy={sy(vecV[1])} r="11" fill="rgba(192,132,252,0.3)" />
          <circle cx={sx(vecV[0])} cy={sy(vecV[1])} r="6" fill="#c084fc" />
          <text
            x={sx(vecV[0]) + 10}
            y={sy(vecV[1]) + 14}
            fill="#e9d5ff"
            fontSize="14"
            fontWeight="800"
          >
            v({vecV[0]}; {vecV[1]})
          </text>
          {/* Resultant */}
          {r.mode !== 'ortho' && (
            <>
              <line
                x1={ox}
                y1={oy}
                x2={sx(res[0])}
                y2={sy(res[1])}
                stroke="#34d399"
                strokeWidth="3.5"
                strokeDasharray="6 4"
              />
              <circle
                cx={sx(r.target[0])}
                cy={sy(r.target[1])}
                r="12"
                fill="rgba(250,204,21,0.22)"
                stroke="#facc15"
                strokeWidth="3"
              />
              <text
                x={sx(r.target[0]) + 12}
                y={sy(r.target[1]) - 6}
                fill="#fde047"
                fontSize="14"
                fontWeight="700"
              >
                Đích ({r.target[0]}; {r.target[1]})
              </text>
            </>
          )}
        </svg>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="font-semibold">Tọa độ x của v: {vecV[0]}</span>
            <input
              type="range"
              min={-5}
              max={5}
              step={1}
              value={vecV[0]}
              onChange={(e) => setVecV([Number(e.target.value), vecV[1]])}
              className="w-full"
            />
          </label>
          <label className="block">
            <span className="font-semibold">Tọa độ y của v: {vecV[1]}</span>
            <input
              type="range"
              min={-5}
              max={5}
              step={1}
              value={vecV[1]}
              onChange={(e) => setVecV([vecV[0], Number(e.target.value)])}
              className="w-full"
            />
          </label>
        </div>
      </div>
    );
  };

  const renderTangentGame = () => {
    const r = TANGENT_ROUNDS[roundIdx]!;
    const ox = 300;
    const oy = 185;
    const scX = 68;
    const scY = 38;
    const sx = (x: number) => ox + x * scX;
    const sy = (y: number) => oy - y * scY;

    const pts: string[] = [];
    for (let i = 0; i <= 80; i += 1) {
      const x = -3.8 + (7.6 * i) / 80;
      const y = r.evalFn(x);
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`);
    }
    const y0 = r.evalFn(tanX0);
    const slope = r.evalDeriv(tanX0);

    return (
      <div className="space-y-4">
        <svg
          ref={svgRef}
          viewBox="0 0 600 340"
          className="w-full rounded-xl bg-slate-50 border border-slate-200 kp-drag-svg"
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
          aria-label="Kéo tiếp điểm x0 trên đồ thị"
        >
          <line x1={25} y1={oy} x2={575} y2={oy} stroke="#94a3b8" strokeWidth="2" />
          <line x1={ox} y1={15} x2={ox} y2={325} stroke="#94a3b8" strokeWidth="2" />
          <path d={pts.join(' ')} fill="none" stroke="#1d4ed8" strokeWidth="3.5" />
          <line
            x1={sx(tanX0 - 1.6)}
            y1={sy(y0 - slope * 1.6)}
            x2={sx(tanX0 + 1.6)}
            y2={sy(y0 + slope * 1.6)}
            stroke="#dc2626"
            strokeWidth="3.5"
            strokeDasharray="7 5"
          />
          <circle cx={sx(tanX0)} cy={sy(y0)} r="12" fill="rgba(5,150,105,0.2)" />
          <circle cx={sx(tanX0)} cy={sy(y0)} r="6.5" fill="#059669" />
          <text x="20" y="32" fontSize="16" fontWeight="800" fill="#1e3a8a">
            {r.formulaLabel} · f&apos;({tanX0.toFixed(2)}) = {slope.toFixed(2)} (Mục tiêu k ={' '}
            {r.targetSlope})
          </text>
        </svg>

        <label className="block">
          <span className="font-semibold">
            Hoành độ tiếp điểm x₀ = {tanX0.toFixed(2)} (kéo trên đồ thị hoặc trượt)
          </span>
          <input
            type="range"
            min={-3.5}
            max={3.5}
            step={0.05}
            value={tanX0}
            onChange={(e) => setTanX0(Number(e.target.value))}
            className="w-full"
          />
        </label>
      </div>
    );
  };

  if (finished) {
    const passed = score >= 3;
    return (
      <div className="panel p-6 text-center space-y-4" data-grade={game.primaryGrade}>
        <div className="text-5xl">{passed ? '🏆' : '💪'}</div>
        <h2 className="m-0 text-2xl font-extrabold">
          {passed ? 'Chiến thắng!' : 'Cố lên, thử lại nhé!'}
        </h2>
        <p className="text-lg m-0">
          Bạn vượt qua{' '}
          <strong>
            {score}/{TOTAL_ROUNDS}
          </strong>{' '}
          vòng thử thách.
        </p>
        {passed && (
          <div
            className="badge badge--accent"
            style={{ fontSize: '0.95rem', padding: '0.45rem 1rem' }}
          >
            ✓ Hộ chiếu Khám phá đã ghi nhận +{game.rewardStars} ⭐ · +{game.rewardCoins} xu
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button type="button" className="btn btn-accent kp-touch-btn" onClick={restartGame}>
            🔁 Chơi lại
          </button>
          <a className="btn btn-primary kp-touch-btn" href={`/kham-pha/lop-${game.primaryGrade}/`}>
            ← Về Khám phá Lớp {game.primaryGrade}
          </a>
          <a className="btn btn-secondary kp-touch-btn" href={`/kham-pha/${game.relatedLabSlug}/`}>
            🧪 Mở Lab chuyên sâu
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="panel p-5 space-y-4" data-grade={game.primaryGrade}>
      <div className="kp-minigame-hud">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge--accent">
            Vòng {roundIdx + 1} / {TOTAL_ROUNDS}
          </span>
          <span className="badge badge--success">Điểm: {score}</span>
          {streak >= 2 && <span className="badge">🔥 Chuỗi {streak}</span>}
        </div>
        {passportDone && (
          <span className="badge badge--accent">
            ✓ Đã nhận +{game.rewardStars} ⭐ · +{game.rewardCoins} xu
          </span>
        )}
      </div>

      <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 font-bold text-base">
        {game.icon} {currentPrompt}
      </div>

      <div className="kp-minigame-stage">
        {game.slug === 'ban-cung-goc-do' && renderAngleGame()}
        {game.slug === 'cat-banh-phan-so' && renderFractionGame()}
        {game.slug === 'lai-tau-toa-do' && renderLinearGame()}
        {game.slug === 'ban-bong-parabol' && renderParabolaGame()}
        {game.slug === 'chien-thuat-vector' && renderVectorGame()}
        {game.slug === 'san-tiep-tuyen' && renderTangentGame()}
      </div>

      {feedback && (
        <div
          className={`kp-minigame-feedback ${feedback.hit ? 'kp-minigame-feedback--ok' : 'kp-minigame-feedback--warn'}`}
          role="status"
          aria-live="polite"
        >
          {feedback.hit ? '✅ ' : '💡 '}
          {feedback.text}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {!roundCleared ? (
            <button
              type="button"
              className="btn btn-accent kp-touch-btn"
              onClick={evaluateCurrentRound}
            >
              {game.slug === 'ban-bong-parabol' ? '🏀 Ném bóng!' : '✓ Kiểm tra kết quả'}
            </button>
          ) : (
            <button type="button" className="btn btn-primary kp-touch-btn" onClick={advanceRound}>
              {roundIdx + 1 >= TOTAL_ROUNDS ? '🏁 Xem tổng kết' : 'Vòng tiếp theo →'}
            </button>
          )}
        </div>
        <button type="button" className="btn btn-ghost kp-touch-btn" onClick={advanceRound}>
          Bỏ qua vòng này ⏭
        </button>
      </div>
    </div>
  );
}
