import { useState } from 'react';
import type { ManipulativeProps } from './types';

interface ChartRow {
  label?: string;
  count?: number;
}

export default function MotionAndChartLab({ spec }: ManipulativeProps) {
  const mode = String(spec.initialConfig.mode ?? 'motion');
  const chartRows: ChartRow[] = Array.isArray(spec.initialConfig.data)
    ? (spec.initialConfig.data as ChartRow[])
    : [];
  const [counts, setCounts] = useState<number[]>(() =>
    chartRows.map((row) => Math.max(0, Number(row.count ?? 0))),
  );
  const [draws, setDraws] = useState<string[]>([]);
  const [time, setTime] = useState(0);
  const speed = Number(spec.initialConfig.speed ?? 5);
  const tool = String(spec.initialConfig.tool ?? 'ball');
  const red = Math.max(0, Number(spec.initialConfig.red ?? 3));
  const blue = Math.max(0, Number(spec.initialConfig.blue ?? 2));
  const outcomes =
    tool === 'coin'
      ? ['sấp', 'ngửa']
      : tool === 'dice'
        ? ['1', '2', '3', '4', '5', '6']
        : ['đỏ', 'xanh'];

  if (mode === 'race') {
    const distance = Math.max(1, Number(spec.initialConfig.distance ?? 140));
    const v1 = Math.max(1, Number(spec.initialConfig.v1 ?? 40));
    const v2 = Math.max(1, Number(spec.initialConfig.v2 ?? 30));
    const [t, setT] = useState(0);
    const meetTime = distance / (v1 + v2);
    const shownT = Math.min(t, Math.ceil(meetTime));
    const p1 = Math.min(distance, v1 * shownT);
    const p2 = Math.max(0, distance - v2 * shownT);
    const met = Math.abs(p1 - p2) < 1;
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <div
          className="race-track"
          role="img"
          aria-label={`Xe một đi được ${p1} km, xe hai cách điểm gặp ${p2} km`}
        >
          <span className="race-car race-car-left" style={{ left: `${(p1 / distance) * 88}%` }}>
            🚗
          </span>
          <span
            className="race-car race-car-right"
            style={{ right: `${((distance - p2) / distance) * 88}%` }}
          >
            🚙
          </span>
          <span className="race-flag race-flag-left">A</span>
          <span className="race-flag race-flag-right">B</span>
        </div>
        <input
          type="range"
          min="0"
          max={Math.ceil(meetTime)}
          step="0.5"
          value={t}
          onChange={(event) => setT(Number(event.target.value))}
          aria-label="Thời gian di chuyển"
        />
        <strong aria-live="polite">
          {met
            ? `Hai xe gặp nhau sau ${meetTime.toFixed(1).replace('.', ',')} giờ`
            : `Sau ${String(shownT).replace('.', ',')} giờ: xe 1 đi ${p1} km, xe 2 còn cách ${p2} km`}
        </strong>
        <button type="button" onClick={() => setT(0)}>
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'pie') {
    const totalStudents = Math.max(1, Number(spec.initialConfig.total ?? 40));
    const rows = chartRows.length ? chartRows : [];
    const [selected, setSelected] = useState(0);
    const colors = ['#146650', '#f2b544', '#4f7fe0', '#e05a4f', '#8a6fd6'];
    let acc = 0;
    const slices = rows.map((row) => {
      const percent = Math.max(0, Number((row as { percent?: number }).percent ?? row.count ?? 0));
      const start = acc;
      acc += percent;
      return { label: String(row.label ?? ''), percent, start, end: acc };
    });
    const current = slices[selected] ?? slices[0];
    const describeArc = (start: number, end: number) => {
      const r = 62;
      const cx = 90;
      const cy = 80;
      const a1 = ((start - 90) * Math.PI) / 180;
      const a2 = ((end - 90) * Math.PI) / 180;
      const x1 = cx + Math.cos(a1) * r;
      const y1 = cy + Math.sin(a1) * r;
      const x2 = cx + Math.cos(a2) * r;
      const y2 = cy + Math.sin(a2) * r;
      const large = end - start > 180 ? 1 : 0;
      return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
    };
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <div className="pie-layout">
          <svg
            viewBox="0 0 180 160"
            className="pie-preview"
            role="img"
            aria-label="Biểu đồ hình quạt tròn"
          >
            {slices.map((slice, index) => (
              <path
                key={slice.label}
                d={describeArc(slice.start * 3.6, slice.end * 3.6)}
                fill={colors[index % colors.length]}
                stroke="#fff"
                strokeWidth="2"
              />
            ))}
          </svg>
          <div className="pie-legend">
            {slices.map((slice, index) => (
              <button
                key={slice.label}
                type="button"
                className={index === selected ? 'active' : ''}
                onClick={() => setSelected(index)}
                aria-pressed={index === selected}
              >
                <span className="pie-dot" style={{ background: colors[index % colors.length] }} />{' '}
                {slice.label}: {slice.percent}%
              </button>
            ))}
          </div>
        </div>
        {current && (
          <strong aria-live="polite">
            {current.label}: {current.percent}% của {totalStudents} ={' '}
            {(totalStudents * current.percent) / 100} bạn
          </strong>
        )}
      </section>
    );
  }

  if (mode === 'bar-chart' || mode === 'average') {
    const total = counts.reduce((sum, count) => sum + count, 0);
    const max = Math.max(1, ...counts);
    const average = counts.length ? total / counts.length : 0;
    const update = (index: number, delta: number) =>
      setCounts((current) =>
        current.map((value, i) => (i === index ? Math.max(0, Math.min(40, value + delta)) : value)),
      );
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <div
          className="bar-chart"
          role="img"
          aria-label={`Biểu đồ cột: ${chartRows.map((row, index) => `${row.label} ${counts[index] ?? 0}`).join(', ')}`}
        >
          {chartRows.map((row, index) => (
            <div className="bar-column" key={`${row.label ?? 'cột'}-${index}`}>
              <strong>{counts[index] ?? 0}</strong>
              <div
                className="bar-fill"
                style={{ height: `${((counts[index] ?? 0) / max) * 120}px` }}
              />
              <span>{row.label ?? `Cột ${index + 1}`}</span>
              <div className="chart-actions">
                <button
                  type="button"
                  aria-label={`Bớt ${row.label ?? ''}`}
                  onClick={() => update(index, -1)}
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label={`Thêm ${row.label ?? ''}`}
                  onClick={() => update(index, 1)}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
        <p className="chart-summary" aria-live="polite">
          <strong>Tổng: {total}</strong>
          <strong>
            Trung bình cộng: {Number.isInteger(average) ? average : average.toFixed(1)}
          </strong>
        </p>
        {mode === 'average' && (
          <button
            type="button"
            onClick={() => {
              if (counts.length && total % counts.length === 0)
                setCounts(counts.map(() => total / counts.length));
            }}
          >
            San đều các cột
          </button>
        )}
        <button
          type="button"
          onClick={() => setCounts(chartRows.map((row) => Math.max(0, Number(row.count ?? 0))))}
        >
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'chart') {
    const total = counts.reduce((sum, count) => sum + count, 0);
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <div className="chart-rows">
          {chartRows.map((row, index) => (
            <div className="chart-row" key={`${row.label ?? 'nhóm'}-${index}`}>
              <span className="chart-label">{row.label ?? `Nhóm ${index + 1}`}</span>
              <span className="chart-stars" aria-label={`${counts[index] ?? 0} biểu tượng`}>
                {Array.from({ length: Math.min(counts[index] ?? 0, 12) }, (_, star) => (
                  <span key={star}>★</span>
                ))}
                {(counts[index] ?? 0) > 12 ? '…' : ''}
              </span>
              <span className="chart-count">{counts[index] ?? 0}</span>
              <span className="chart-actions">
                <button
                  type="button"
                  aria-label={`Bớt ${row.label ?? ''}`}
                  onClick={() =>
                    setCounts((current) =>
                      current.map((value, i) => (i === index ? Math.max(0, value - 1) : value)),
                    )
                  }
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label={`Thêm ${row.label ?? ''}`}
                  onClick={() =>
                    setCounts((current) =>
                      current.map((value, i) => (i === index ? value + 1 : value)),
                    )
                  }
                >
                  +
                </button>
              </span>
            </div>
          ))}
        </div>
        <strong>Tổng: {total}</strong>
        <button
          type="button"
          onClick={() => setCounts(chartRows.map((row) => Math.max(0, Number(row.count ?? 0))))}
        >
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'probability') {
    const totalBalls = red + blue;
    const drawOne = () => {
      if (tool !== 'ball') return outcomes[Math.floor(Math.random() * outcomes.length)]!;
      if (totalBalls === 0) return 'không có';
      return Math.random() * totalBalls < red ? 'đỏ' : 'xanh';
    };
    const tally = outcomes.map((outcome) => ({
      outcome,
      count: draws.filter((draw) => draw === outcome).length,
    }));
    const last = draws[draws.length - 1];
    const message =
      draws.length === 0
        ? 'Bấm nút để thử và ghi kết quả.'
        : tool === 'ball' && (red === 0 || blue === 0)
          ? `Luôn lấy được bóng ${red > 0 ? 'đỏ' : 'xanh'}: sự kiện chắc chắn.`
          : `Lần cuối: ${last}. Trong ${draws.length} lần thử, mỗi kết quả đều có thể xảy ra.`;
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        {tool === 'ball' ? (
          <div
            className="probability-bag"
            aria-label={`Túi có ${red} bóng đỏ và ${blue} bóng xanh`}
          >
            {Array.from({ length: Math.min(red, 8) }, (_, index) => (
              <span key={`r${index}`} className="ball ball-red" />
            ))}
            {Array.from({ length: Math.min(blue, 8) }, (_, index) => (
              <span key={`b${index}`} className="ball ball-blue" />
            ))}
          </div>
        ) : (
          <div className="probability-tool" aria-hidden="true">
            {tool === 'coin' ? '🪙' : '🎲'}
          </div>
        )}
        <p className="probability-result" aria-live="polite">
          {message}
        </p>
        <div className="probability-actions">
          <button type="button" onClick={() => setDraws((current) => [...current, drawOne()])}>
            Thử 1 lần
          </button>
          <button
            type="button"
            onClick={() =>
              setDraws((current) => [...current, ...Array.from({ length: 10 }, () => drawOne())])
            }
          >
            Thử 10 lần
          </button>
          <button type="button" onClick={() => setDraws([])}>
            Đặt lại
          </button>
        </div>
        <div className="probability-table" role="table" aria-label="Bảng thống kê kết quả">
          {tally.map((item) => (
            <div className="probability-row" key={item.outcome} role="row">
              <span role="cell">{item.outcome}</span>
              <span role="cell">{'│'.repeat(Math.min(item.count, 15))}</span>
              <strong role="cell">{item.count}</strong>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <input
        type="range"
        min="0"
        max="10"
        value={time}
        onChange={(event) => setTime(Number(event.target.value))}
        aria-label="Thời gian"
      />
      <div className="motion-track">
        <span style={{ left: `${time * 10}%` }}>🚗</span>
      </div>
      <strong>
        s = v × t = {speed} × {time} = {speed * time}
      </strong>
    </section>
  );
}
