import { useMemo, useState } from 'react';
import type { ExperienceComponentProps } from '../../types';
import { computeIntegerOp, sieveOfEratosthenes } from '../kham-pha-labs-math';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';

const SIEVE_STEPS = [2, 3, 5, 7] as const;

export default function SieveIntegersLab({ manifest }: ExperienceComponentProps) {
  const [tab, setTab] = useState<'sieve' | 'integers'>('sieve');
  const [activePrimes, setActivePrimes] = useState<number[]>([2]);
  const [a, setA] = useState(-3);
  const [b, setB] = useState(5);
  const [op, setOp] = useState<'+' | '-' | '*'>('+');

  const sieve = useMemo(() => sieveOfEratosthenes(100), []);
  const integerView = useMemo(() => computeIntegerOp(a, b, op), [a, b, op]);

  const crossedSet = useMemo(() => {
    const crossed = new Set<number>();
    for (const p of activePrimes) {
      for (const m of sieve.compositesByPrime[p] ?? []) {
        crossed.add(m);
      }
    }
    return crossed;
  }, [activePrimes, sieve]);

  const togglePrimeStep = (p: number) => {
    setActivePrimes((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p],
    );
  };

  const missions = useMemo<LabMission[]>(
    () => [
      {
        id: 'sieve-all',
        title: 'Lọc đủ 4 bước sàng (2, 3, 5, 7) để hiện đúng 25 số nguyên tố ≤ 100',
        hint: 'Nhấn nút "Lọc đủ 25 số nguyên tố" hoặc bật lần lượt bội của 2, 3, 5, 7.',
        completed: SIEVE_STEPS.every((p) => activePrimes.includes(p)),
      },
      {
        id: 'neg-times-neg',
        title: 'Thử phép nhân hai số âm trên Trục số nguyên',
        hint: 'Chuyển sang tab "Trục số nguyên", chọn phép × rồi kéo cả a và b về số âm.',
        completed: tab === 'integers' && op === '*' && a < 0 && b < 0,
      },
      {
        id: 'zero-sum',
        title: 'Tạo một phép tính có a ≠ 0 cho kết quả đúng bằng 0',
        hint: 'Trên tab "Trục số nguyên", thử cộng hai số đối nhau (ví dụ −4 + 4 = 0).',
        completed: tab === 'integers' && a !== 0 && integerView.result === 0,
      },
    ],
    [activePrimes, tab, op, a, b, integerView.result],
  );

  const clampAxis = (n: number) => Math.max(-16, Math.min(16, n));
  const xFor = (n: number) => 40 + ((clampAxis(n) + 16) / 32) * 560;

  return (
    <div className="space-y-5 p-4">
      <div className="flex flex-wrap gap-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sieve'}
          className={tab === 'sieve' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ minHeight: 48 }}
          onClick={() => setTab('sieve')}
        >
          🔢 Sàng Eratosthenes 1–100
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'integers'}
          className={tab === 'integers' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ minHeight: 48 }}
          onClick={() => setTab('integers')}
        >
          ↔️ Trục số nguyên
        </button>
      </div>

      {tab === 'sieve' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Chọn bước sàng:</span>
            {SIEVE_STEPS.map((p) => (
              <button
                key={p}
                type="button"
                className={activePrimes.includes(p) ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ minHeight: 48, minWidth: 64 }}
                onClick={() => togglePrimeStep(p)}
              >
                Bội của {p}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: 48 }}
              onClick={() => setActivePrimes([...SIEVE_STEPS])}
            >
              Lọc đủ 25 số nguyên tố
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 48 }}
              onClick={() => setActivePrimes([])}
            >
              Bỏ lọc
            </button>
          </div>

          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: 'repeat(10, minmax(0, 1fr))' }}
          >
            {Array.from({ length: 100 }, (_, i) => i + 1).map((n) => {
              const isOne = n === 1;
              const isCrossed = crossedSet.has(n);
              const isPrime = sieve.primes.includes(n);
              const bg = isOne
                ? '#e2e8f0'
                : isCrossed
                  ? '#fee2e2'
                  : isPrime && activePrimes.length === SIEVE_STEPS.length
                    ? '#bbf7d0'
                    : '#f8fafc';
              const color = isCrossed ? '#b91c1c' : '#0f172a';
              return (
                <div
                  key={n}
                  style={{
                    background: bg,
                    color,
                    border: '1px solid #cbd5e1',
                    borderRadius: 8,
                    padding: '8px 4px',
                    textAlign: 'center',
                    fontWeight: isPrime && !isCrossed ? 700 : 500,
                    textDecoration: isCrossed || isOne ? 'line-through' : 'none',
                  }}
                >
                  {n}
                </div>
              );
            })}
          </div>
          <p className="text-sm text-muted">
            Số 1 không phải số nguyên tố. Sau khi loại bội của 2, 3, 5, 7 (vì √100 = 10), còn lại
            đúng <strong>{sieve.primes.length}</strong> số nguyên tố từ 2 đến 97.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="font-semibold">Số thứ nhất a = {a}</span>
              <input
                type="range"
                min={-10}
                max={10}
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="block">
              <span className="font-semibold">Phép toán</span>
              <div className="flex gap-2 mt-1">
                {(['+', '-', '*'] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={op === item ? 'btn btn-primary' : 'btn btn-ghost'}
                    style={{ minHeight: 48, minWidth: 52 }}
                    onClick={() => setOp(item)}
                  >
                    {item === '*' ? '×' : item}
                  </button>
                ))}
              </div>
            </label>
            <label className="block">
              <span className="font-semibold">Số thứ hai b = {b}</span>
              <input
                type="range"
                min={-10}
                max={10}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>

          <svg
            viewBox="0 0 640 160"
            className="w-full rounded-lg bg-slate-50 border border-slate-200"
          >
            <line x1="25" y1="95" x2="615" y2="95" stroke="#334155" strokeWidth="2.5" />
            {Array.from({ length: 17 }, (_, i) => -16 + i * 2).map((tick) => (
              <g key={tick}>
                <line
                  x1={xFor(tick)}
                  y1="88"
                  x2={xFor(tick)}
                  y2="102"
                  stroke="#64748b"
                  strokeWidth="1.5"
                />
                <text x={xFor(tick)} y="124" textAnchor="middle" fontSize="12" fill="#334155">
                  {tick}
                </text>
              </g>
            ))}
            <circle cx={xFor(a)} cy="95" r="7" fill="#2563eb" />
            <text
              x={xFor(a)}
              y="76"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="#1d4ed8"
            >
              a={a}
            </text>
            <circle cx={xFor(integerView.result)} cy="95" r="8" fill="#10b981" />
            <text
              x={xFor(integerView.result)}
              y="44"
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill="#047857"
            >
              KQ={integerView.result}
            </text>
            <path
              d={`M ${xFor(a)} 95 Q ${(xFor(a) + xFor(integerView.result)) / 2} 32 ${xFor(integerView.result)} 86`}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeDasharray="5 4"
            />
          </svg>
          <div className="panel p-4">
            <strong>
              Kết quả: {a} {op === '*' ? '×' : op} ({b}) = {integerView.result}
            </strong>
            <p className="mb-0 mt-1 text-sm">{integerView.explanation}</p>
          </div>
        </div>
      )}

      <LabMissionPanel manifest={manifest} missions={missions} />
    </div>
  );
}
