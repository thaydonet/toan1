import { useMemo, useState } from 'react';
import type { ExperienceComponentProps } from '../../types';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';

type ExperimentMode = 'coin' | 'die';

interface ModeConfig {
  label: string;
  outcomes: readonly string[];
  theoretical: number;
  unitLabel: string;
}

const MODE_CONFIG: Record<ExperimentMode, ModeConfig> = {
  coin: {
    label: 'Đồng xu (2 mặt)',
    outcomes: ['Sấp', 'Ngửa'],
    theoretical: 0.5,
    unitLabel: '50,0%',
  },
  die: {
    label: 'Xúc xắc (6 mặt)',
    outcomes: ['1', '2', '3', '4', '5', '6'],
    theoretical: 1 / 6,
    unitLabel: '16,7%',
  },
};

const BAR_COLORS = ['#00b06f', '#2db7f5', '#ffc83d', '#ff5f7e', '#8b5cf6', '#f97316'];

export default function ProbabilityLab({ manifest }: ExperienceComponentProps) {
  const [mode, setMode] = useState<ExperimentMode>('coin');
  const [counts, setCounts] = useState<number[]>([0, 0]);
  const [recent, setRecent] = useState<string[]>([]);

  const config = MODE_CONFIG[mode];
  const totalTrials = useMemo(() => counts.reduce((sum, n) => sum + n, 0), [counts]);

  const switchMode = (nextMode: ExperimentMode) => {
    setMode(nextMode);
    setCounts(new Array(MODE_CONFIG[nextMode].outcomes.length).fill(0));
    setRecent([]);
  };

  const runTrials = (n: number) => {
    const outcomes = config.outcomes;
    const nextCounts = [...counts];
    const nextRecent: string[] = [];
    for (let i = 0; i < n; i += 1) {
      const idx = Math.floor(Math.random() * outcomes.length);
      nextCounts[idx] = (nextCounts[idx] ?? 0) + 1;
      if (i >= n - 12) {
        nextRecent.push(outcomes[idx]!);
      }
    }
    setCounts(nextCounts);
    setRecent((prev) => [...prev, ...nextRecent].slice(-12));
  };

  const handleReset = () => {
    setCounts(new Array(config.outcomes.length).fill(0));
    setRecent([]);
  };

  const maxObservedPct = useMemo(() => {
    if (totalTrials === 0) return mode === 'coin' ? 1 : 0.4;
    const maxCount = Math.max(...counts);
    const maxPct = maxCount / totalTrials;
    return Math.max(mode === 'coin' ? 0.75 : 0.35, Math.min(1, maxPct * 1.15));
  }, [counts, totalTrials, mode]);

  const maxDeviation = useMemo(() => {
    if (totalTrials === 0) return 0;
    return Math.max(...counts.map((c) => Math.abs(c / totalTrials - config.theoretical) * 100));
  }, [counts, totalTrials, config.theoretical]);

  // SVG chart coordinates
  const svgW = 640;
  const svgH = 280;
  const padL = 56;
  const padR = 24;
  const padT = 24;
  const padB = 44;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const theoY = padT + plotH * (1 - config.theoretical / maxObservedPct);

  return (
    <div className="exp-interactive">
      <div className="exp-preset-row">
        <span className="exp-preset-label">Phép thử:</span>
        {(['coin', 'die'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={`chip-btn ${mode === key ? 'is-active' : ''}`}
            onClick={() => switchMode(key)}
          >
            {MODE_CONFIG[key].label}
          </button>
        ))}
      </div>

      <div className="exp-preset-row" style={{ marginTop: '0.5rem' }}>
        <span className="exp-preset-label">Thực hiện:</span>
        <button type="button" className="btn btn-primary" onClick={() => runTrials(1)}>
          Tung 1 lần
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => runTrials(10)}>
          Tung 10 lần
        </button>
        <button type="button" className="btn btn-accent" onClick={() => runTrials(100)}>
          Tung 100 lần
        </button>
        <button type="button" className="btn btn-ghost" onClick={handleReset}>
          Đặt lại
        </button>
      </div>

      <div className="exp-canvas-frame">
        <svg
          className="explorer-svg"
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label={manifest.accessibleDescription}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const val = maxObservedPct * frac;
            const y = padT + plotH * (1 - frac);
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke="rgba(180, 210, 195, 0.2)"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="rgba(215, 243, 228, 0.75)"
                >
                  {(val * 100).toFixed(0)}%
                </text>
              </g>
            );
          })}

          {config.outcomes.map((label, idx) => {
            const count = counts[idx] ?? 0;
            const pct = totalTrials > 0 ? count / totalTrials : 0;
            const barH = (pct / maxObservedPct) * plotH;
            const slotW = plotW / config.outcomes.length;
            const barW = Math.min(84, slotW * 0.56);
            const x = padL + slotW * idx + (slotW - barW) / 2;
            const y = padT + plotH - barH;
            const color = BAR_COLORS[idx % BAR_COLORS.length]!;

            return (
              <g key={label}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(2, barH)}
                  rx="6"
                  fill={color}
                  opacity="0.92"
                />
                <text
                  x={x + barW / 2}
                  y={Math.max(padT + 14, y - 6)}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#ffffff"
                >
                  {totalTrials > 0 ? `${(pct * 100).toFixed(1)}%` : '0%'}
                </text>
                <text
                  x={x + barW / 2}
                  y={svgH - padB + 18}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#d7f3e4"
                >
                  {mode === 'coin' ? label : `Mặt ${label}`}
                </text>
                <text
                  x={x + barW / 2}
                  y={svgH - padB + 34}
                  textAnchor="middle"
                  fontSize="11"
                  fill="rgba(215, 243, 228, 0.72)"
                >
                  ({count} lần)
                </text>
              </g>
            );
          })}

          <line
            x1={padL}
            y1={theoY}
            x2={svgW - padR}
            y2={theoY}
            stroke="#ffc83d"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <text
            x={svgW - padR}
            y={Math.max(padT + 12, theoY - 6)}
            textAnchor="end"
            fontSize="11"
            fontWeight="700"
            fill="#ffc83d"
          >
            Lý thuyết: {config.unitLabel}
          </text>
        </svg>
      </div>

      <div className="explorer-readout" aria-live="polite">
        <div className="readout-pill">
          <span className="readout-pill__label">Tổng số lần tung</span>
          <span className="readout-pill__value">{totalTrials}</span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Xác suất lý thuyết</span>
          <span className="readout-pill__value">{config.unitLabel}</span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Độ lệch lớn nhất</span>
          <span className="readout-pill__value">
            {totalTrials > 0 ? `${maxDeviation.toFixed(1)}%` : '—'}
          </span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">12 kết quả gần nhất</span>
          <span className="readout-pill__value">
            {recent.length > 0 ? recent.join(' · ') : 'Chưa tung'}
          </span>
        </div>
      </div>

      <div className="exp-mission-box">
        <strong>Nhiệm vụ khám phá:</strong> Hãy tung 10 lần và so sánh với khi nhấn{' '}
        <strong>Tung 100 lần</strong> (lặp lại vài lần). Bạn sẽ thấy các cột tần suất thực nghiệm
        dần ổn định và tiến sát đường nét đứt lý thuyết (Luật số lớn).
      </div>

      <LabMissionPanel
        manifest={manifest}
        missions={
          [
            {
              id: 'coin-100',
              title: 'Tung đồng xu ít nhất 100 lần để quan sát tần suất tiến về 50%',
              hint: 'Giữ chế độ "Đồng xu (2 mặt)" rồi nhấn nút "Tung 100 lần".',
              completed: mode === 'coin' && totalTrials >= 100,
            },
            {
              id: 'die-100',
              title: 'Chuyển sang Xúc xắc 6 mặt và tung ít nhất 100 lần',
              hint: 'Chọn nút "Xúc xắc (6 mặt)" rồi nhấn "Tung 100 lần".',
              completed: mode === 'die' && totalTrials >= 100,
            },
          ] satisfies LabMission[]
        }
      />

      <div className="exp-actions-row">
        <div className="explorer-card__actions">
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            Xóa kết quả
          </button>
        </div>

        <a className="btn btn-ghost" href="/kham-pha/ve-hinh-hoc-2d/">
          Khám phá tiếp: Vẽ Hình học 2D tương tác →
        </a>
      </div>
    </div>
  );
}
