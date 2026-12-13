import { useState } from 'react';
import type { ManipulativeProps } from './types';

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const weekdayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function daysOfMonth(month: number, year: number) {
  if (month === 2 && ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0)) return 29;
  return DAYS_IN_MONTH[month - 1] ?? 30;
}

function firstWeekdayOffset(month: number, year: number) {
  const day = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return (day + 6) % 7;
}

export default function ClockAndCalendarLab({ spec }: ManipulativeProps) {
  const [hour, setHour] = useState(Number(spec.initialConfig.hour ?? 8) % 24);
  const [minute, setMinute] = useState(Number(spec.initialConfig.minute ?? 0) % 60);
  const [month, setMonth] = useState(
    Math.min(12, Math.max(1, Number(spec.initialConfig.month ?? 1))),
  );
  const year = Number(spec.initialConfig.year ?? 2026);
  const step = Math.max(1, Number(spec.initialConfig.step ?? 5));
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const period = hour < 12 ? 'sáng' : hour < 18 ? 'chiều' : 'tối';
  const electronic = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const display =
    minute === 0
      ? `${h12} giờ đúng`
      : minute >= 45
        ? `${(h12 % 12) + 1} giờ kém ${60 - minute} phút`
        : `${h12} giờ ${minute} phút`;
  const totalDays = daysOfMonth(month, year);
  const offset = firstWeekdayOffset(month, year);
  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <div className="manipulative-clock" aria-live="polite">
        <span className="clock-dial" aria-hidden="true">
          🕐
        </span>
        <strong>{display}</strong>
        <span>
          ({electronic} · {period})
        </span>
      </div>
      <label>
        Giờ
        <input
          type="range"
          min="0"
          max="23"
          value={hour}
          onChange={(e) => setHour(Number(e.target.value))}
          aria-label="Giờ"
        />
      </label>
      <label>
        Phút
        <input
          type="range"
          min="0"
          max="59"
          step={step}
          value={minute}
          onChange={(e) => setMinute(Number(e.target.value))}
          aria-label="Phút"
        />
      </label>
      <div className="manipulative-calendar">
        <label>
          Tháng
          <input
            type="range"
            min="1"
            max="12"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            aria-label="Tháng"
          />
        </label>
        <p className="calendar-caption" aria-live="polite">
          Tháng {month} năm {year} có <strong>{totalDays}</strong> ngày.
        </p>
        <div className="calendar-grid" role="grid" aria-label={`Lịch tháng ${month} năm ${year}`}>
          {weekdayLabels.map((label) => (
            <span key={label} className="calendar-weekday" role="columnheader">
              {label}
            </span>
          ))}
          {Array.from({ length: offset }, (_, index) => (
            <span key={`blank-${index}`} className="calendar-blank" aria-hidden="true" />
          ))}
          {Array.from({ length: totalDays }, (_, index) => (
            <span key={`day-${index + 1}`} className="calendar-day" role="gridcell">
              {index + 1}
            </span>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          setHour(Number(spec.initialConfig.hour ?? 8) % 24);
          setMinute(Number(spec.initialConfig.minute ?? 0) % 60);
          setMonth(Math.min(12, Math.max(1, Number(spec.initialConfig.month ?? 1))));
        }}
      >
        Đặt lại
      </button>
    </section>
  );
}
