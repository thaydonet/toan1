import type { LessonVisualSpec } from '../../lib/hoc-toan/service';

const WIDTH = 320;

function Frame({ visual, children }: { visual: LessonVisualSpec; children: React.ReactNode }) {
  return (
    <figure className="learn-visual">
      <svg viewBox={`0 0 ${WIDTH} 140`} role="img" aria-label={visual.alt}>
        {children}
      </svg>
      {visual.caption && <figcaption>{visual.caption}</figcaption>}
    </figure>
  );
}

function NumberLine({ params }: { params: LessonVisualSpec['params'] }) {
  const min = Number(params.min ?? 0);
  const max = Number(params.max ?? 100);
  const value = Number(params.value ?? min);
  const span = Math.max(1, max - min);
  const x = (n: number) => 24 + ((n - min) / span) * 272;
  const ticks = Array.from({ length: 11 }, (_, i) => Math.round(min + (span / 10) * i));
  return (
    <>
      <line x1="20" y1="78" x2="300" y2="78" className="visual-line" />
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} y1="72" x2={x(tick)} y2="84" className="visual-line" />
          <text x={x(tick)} y="100" textAnchor="middle" className="visual-text">
            {tick}
          </text>
        </g>
      ))}
      <circle cx={x(value)} cy="78" r="7" className="visual-filled" />
      <text x={x(value)} y="60" textAnchor="middle" className="visual-emphasis">
        {value}
      </text>
    </>
  );
}

function PlaceValue({ params }: { params: LessonVisualSpec['params'] }) {
  const value = Number(params.value ?? 0);
  const hundreds = Math.floor(value / 100);
  const tens = Math.floor((value % 100) / 10);
  const ones = value % 10;
  return (
    <>
      {Array.from({ length: Math.min(hundreds, 9) }, (_, i) => (
        <rect
          key={`h${i}`}
          x={18 + i * 17}
          y="18"
          width="14"
          height="14"
          rx="2"
          className="visual-filled"
        />
      ))}
      {Array.from({ length: Math.min(tens, 10) }, (_, i) => (
        <rect
          key={`t${i}`}
          x={18 + i * 9}
          y="48"
          width="6"
          height="28"
          rx="2"
          className="visual-accent"
        />
      ))}
      {Array.from({ length: Math.min(ones, 10) }, (_, i) => (
        <circle
          key={`u${i}`}
          cx={20 + (i % 5) * 12}
          cy={92 + Math.floor(i / 5) * 12}
          r="4"
          className="visual-filled"
        />
      ))}
      <text x="150" y="32" className="visual-text">
        Trăm: {hundreds}
      </text>
      <text x="150" y="62" className="visual-text">
        Chục: {tens}
      </text>
      <text x="150" y="92" className="visual-text">
        Đơn vị: {ones}
      </text>
      <text x="150" y="120" className="visual-emphasis">
        {value}
      </text>
    </>
  );
}

function Ruler({ params }: { params: LessonVisualSpec['params'] }) {
  const max = Number(params.max ?? 10);
  const value = Number(params.value ?? 0);
  const unit = String(params.unit ?? 'cm');
  const step = Math.max(1, Math.ceil(max / 10));
  const x = (n: number) => 20 + (n / max) * 280;
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  return (
    <>
      <rect x="16" y="54" width="288" height="30" rx="6" className="visual-empty" />
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} y1="54" x2={x(tick)} y2="68" className="visual-line" />
          <text x={x(tick)} y="98" textAnchor="middle" className="visual-text">
            {tick}
          </text>
        </g>
      ))}
      <line x1={x(value)} y1="44" x2={x(value)} y2="90" className="visual-accent-line" />
      <text x={x(value)} y="36" textAnchor="middle" className="visual-emphasis">
        {value} {unit}
      </text>
    </>
  );
}

function ClockFace({ params }: { params: LessonVisualSpec['params'] }) {
  const hour = Number(params.hour ?? 12) % 24;
  const minute = Number(params.minute ?? 0);
  const cx = 160;
  const cy = 72;
  const radius = 52;
  const hand = (angle: number, length: number) => ({
    x2: cx + Math.cos(((angle - 90) * Math.PI) / 180) * length,
    y2: cy + Math.sin(((angle - 90) * Math.PI) / 180) * length,
  });
  const hourHand = hand((hour % 12) * 30 + minute * 0.5, 27);
  const minuteHand = hand(minute * 6, 42);
  const electronic = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return (
    <>
      <circle cx={cx} cy={cy} r={radius} className="visual-empty" />
      <circle cx={cx} cy={cy} r="3" className="visual-filled" />
      {[12, 3, 6, 9].map((label, index) => {
        const angle = (index * 90 * Math.PI) / 180;
        return (
          <text
            key={label}
            x={cx + Math.sin(angle) * 38}
            y={cy - Math.cos(angle) * 38 + 4}
            textAnchor="middle"
            className="visual-text"
          >
            {label}
          </text>
        );
      })}
      <line
        x1={cx}
        y1={cy}
        x2={hourHand.x2}
        y2={hourHand.y2}
        className="visual-line visual-line-bold"
      />
      <line x1={cx} y1={cy} x2={minuteHand.x2} y2={minuteHand.y2} className="visual-accent-line" />
      <text x="262" y="72" textAnchor="middle" className="visual-emphasis">
        {electronic}
      </text>
    </>
  );
}

function Shape({ params }: { params: LessonVisualSpec['params'] }) {
  const sides = Math.max(3, Number(params.sides ?? 4));
  const label = String(params.label ?? `Hình ${sides} cạnh`);
  const cx = 160;
  const cy = 68;
  const radius = 46;
  const points = Array.from({ length: sides }, (_, i) => {
    const angle = (-90 + (360 / sides) * i) * (Math.PI / 180);
    return `${cx + Math.cos(angle) * radius},${cy + Math.sin(angle) * radius}`;
  }).join(' ');
  return (
    <>
      <polygon points={points} className="visual-filled" />
      <text x={cx} y="132" textAnchor="middle" className="visual-emphasis">
        {label}
      </text>
    </>
  );
}

function Solid({ params }: { params: LessonVisualSpec['params'] }) {
  const type = String(params.type ?? 'cylinder');
  if (type === 'sphere') {
    return (
      <>
        <circle cx="160" cy="70" r="44" className="visual-filled" />
        <ellipse cx="146" cy="54" rx="12" ry="7" className="visual-shine" />
        <text x="160" y="130" textAnchor="middle" className="visual-emphasis">
          Khối cầu
        </text>
      </>
    );
  }
  if (type === 'cube') {
    return (
      <>
        <polygon points="120,42 180,42 200,60 140,60" className="visual-accent" />
        <rect x="120" y="60" width="60" height="48" className="visual-filled" />
        <polygon points="180,60 200,60 200,108 180,108" className="visual-empty" />
        <text x="160" y="132" textAnchor="middle" className="visual-emphasis">
          Khối lập phương
        </text>
      </>
    );
  }
  return (
    <>
      <rect x="118" y="34" width="84" height="68" className="visual-filled" />
      <ellipse cx="160" cy="34" rx="42" ry="12" className="visual-accent" />
      <ellipse cx="160" cy="102" rx="42" ry="12" className="visual-empty" />
      <text x="160" y="132" textAnchor="middle" className="visual-emphasis">
        Khối trụ
      </text>
    </>
  );
}

function PictureGraph({ params }: { params: LessonVisualSpec['params'] }) {
  const data = Array.isArray(params.data)
    ? (params.data as Array<{ label?: string; count?: number }>)
    : [];
  return (
    <>
      {data.slice(0, 4).map((row, index) => {
        const count = Math.max(0, Number(row.count ?? 0));
        const shown = Math.min(count, 10);
        const y = 28 + index * 30;
        return (
          <g key={`${row.label}-${index}`}>
            <text x="16" y={y} className="visual-text">
              {String(row.label ?? '')}
            </text>
            {Array.from({ length: shown }, (_, star) => (
              <text key={star} x={92 + star * 15} y={y} className="visual-star">
                ★
              </text>
            ))}
            {count > shown && (
              <text x={92 + shown * 15} y={y} className="visual-text">
                +{count - shown}
              </text>
            )}
            <text x="300" y={y} textAnchor="end" className="visual-emphasis">
              {count}
            </text>
          </g>
        );
      })}
    </>
  );
}

function ArrayGrid({ params }: { params: LessonVisualSpec['params'] }) {
  const rows = Math.max(1, Math.min(10, Number(params.rows ?? 3)));
  const cols = Math.max(1, Math.min(10, Number(params.cols ?? 4)));
  return (
    <>
      {Array.from({ length: rows * cols }, (_, i) => (
        <circle
          key={i}
          cx={160 - (cols - 1) * 11 + (i % cols) * 22}
          cy={70 - (rows - 1) * 11 + Math.floor(i / cols) * 22}
          r="7"
          className="visual-filled"
        />
      ))}
      <text x="160" y="132" textAnchor="middle" className="visual-emphasis">
        {rows} × {cols} = {rows * cols}
      </text>
    </>
  );
}

function Balance({ params }: { params: LessonVisualSpec['params'] }) {
  const left = String(params.left ?? '');
  const right = String(params.right ?? '');
  return (
    <>
      <line x1="60" y1="52" x2="260" y2="52" className="visual-line visual-line-bold" />
      <polygon points="160,52 150,80 170,80" className="visual-filled" />
      <line x1="160" y1="80" x2="160" y2="112" className="visual-line" />
      <line x1="110" y1="112" x2="210" y2="112" className="visual-line" />
      <path d="M 60 52 L 48 76 L 72 76 Z" className="visual-empty" />
      <path d="M 260 52 L 248 76 L 272 76 Z" className="visual-empty" />
      <text x="60" y="94" textAnchor="middle" className="visual-text">
        {left}
      </text>
      <text x="260" y="94" textAnchor="middle" className="visual-text">
        {right}
      </text>
    </>
  );
}

function BrokenLine({ params }: { params: LessonVisualSpec['params'] }) {
  const lengths = Array.isArray(params.lengths)
    ? (params.lengths as number[]).map(Number)
    : [4, 5, 6];
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  let x = 24;
  let high = true;
  const points = [`${x},96`];
  for (const length of lengths) {
    x += (length / total) * 260;
    points.push(`${x},${high ? 40 : 96}`);
    high = !high;
  }
  return (
    <>
      <polyline points={points.join(' ')} className="visual-line visual-line-bold" fill="none" />
      <text x="160" y="128" textAnchor="middle" className="visual-emphasis">
        {lengths.join(' + ')} = {total} cm
      </text>
    </>
  );
}

function Calendar({ params }: { params: LessonVisualSpec['params'] }) {
  const month = Number(params.month ?? 1);
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 30;
  return (
    <>
      <text x="160" y="22" textAnchor="middle" className="visual-emphasis">
        Tháng {month}
      </text>
      {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label, index) => (
        <text key={label} x={34 + index * 40} y="44" textAnchor="middle" className="visual-text">
          {label}
        </text>
      ))}
      {Array.from({ length: days }, (_, i) => (
        <text
          key={i}
          x={34 + (i % 7) * 40}
          y={62 + Math.floor(i / 7) * 13}
          textAnchor="middle"
          className="visual-text"
        >
          {i + 1}
        </text>
      ))}
    </>
  );
}

function Money({ params }: { params: LessonVisualSpec['params'] }) {
  const value = Number(params.value ?? 5000);
  const text = `${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} đồng`;
  return (
    <>
      <rect x="52" y="36" width="216" height="68" rx="8" className="visual-empty" />
      <circle cx="92" cy="70" r="18" className="visual-accent" />
      <text x="176" y="66" textAnchor="middle" className="visual-emphasis">
        {text}
      </text>
      <text x="176" y="88" textAnchor="middle" className="visual-text">
        Ngân hàng Nhà nước Việt Nam
      </text>
    </>
  );
}

function Vertical({ params }: { params: LessonVisualSpec['params'] }) {
  const a = Number(params.a ?? 0);
  const b = Number(params.b ?? 0);
  const op = String(params.op ?? '+');
  const result = op === '-' ? a - b : a + b;
  return (
    <>
      <text x="130" y="40" textAnchor="end" className="visual-emphasis">
        {a}
      </text>
      <text x="104" y="68" textAnchor="middle" className="visual-emphasis">
        {op}
      </text>
      <text x="130" y="68" textAnchor="end" className="visual-emphasis">
        {b}
      </text>
      <line x1="78" y1="78" x2="134" y2="78" className="visual-line visual-line-bold" />
      <text x="130" y="104" textAnchor="end" className="visual-emphasis">
        {result}
      </text>
      <text x="190" y="70" className="visual-text">
        Đặt tính thẳng cột
      </text>
    </>
  );
}

function RomanStrip({ params }: { params: LessonVisualSpec['params'] }) {
  const value = Math.min(20, Math.max(1, Number(params.value ?? 14)));
  const symbols = [
    'I',
    'II',
    'III',
    'IV',
    'V',
    'VI',
    'VII',
    'VIII',
    'IX',
    'X',
    'XI',
    'XII',
    'XIII',
    'XIV',
    'XV',
    'XVI',
    'XVII',
    'XVIII',
    'XIX',
    'XX',
  ];
  return (
    <>
      <text x="16" y="26" className="visual-emphasis">
        Chữ số La Mã từ I đến XX
      </text>
      {symbols.map((symbol, index) => (
        <g key={symbol}>
          <rect
            x={16 + (index % 10) * 29}
            y={40 + Math.floor(index / 10) * 36}
            width="25"
            height="28"
            rx="4"
            className={index + 1 === value ? 'visual-filled' : 'visual-empty'}
          />
          <text
            x={28.5 + (index % 10) * 29}
            y={58 + Math.floor(index / 10) * 36}
            textAnchor="middle"
            className={index + 1 === value ? 'visual-text-light' : 'visual-text'}
          >
            {symbol}
          </text>
        </g>
      ))}
      <text x="160" y="130" textAnchor="middle" className="visual-emphasis">
        {value} = {symbols[value - 1]}
      </text>
    </>
  );
}

function MultiplicationTable({ params }: { params: LessonVisualSpec['params'] }) {
  const factor = Math.max(1, Math.min(9, Number(params.factor ?? 6)));
  return (
    <>
      <text x="16" y="20" className="visual-emphasis">
        Bảng nhân {factor}
      </text>
      {Array.from({ length: 9 }, (_, row) => (
        <g key={row}>
          <text x="40" y={38 + row * 11} textAnchor="end" className="visual-text">
            {row + 1}
          </text>
          <text x="54" y={38 + row * 11} className="visual-text">
            ×
          </text>
          {Array.from({ length: 9 }, (_, col) => (
            <text
              key={col}
              x={76 + col * 24}
              y={38 + row * 11}
              textAnchor="middle"
              className={col + 1 === factor ? 'visual-emphasis' : 'visual-text'}
            >
              {(row + 1) * (col + 1)}
            </text>
          ))}
        </g>
      ))}
    </>
  );
}

function Thermometer({ params }: { params: LessonVisualSpec['params'] }) {
  const value = Math.max(-10, Math.min(45, Number(params.value ?? 25)));
  const percent = ((value + 10) / 55) * 100;
  return (
    <>
      <rect x="140" y="16" width="34" height="100" rx="17" className="visual-empty" />
      <rect
        x="151"
        y={116 - percent}
        width="12"
        height={percent}
        rx="6"
        className="visual-accent"
      />
      <circle cx="157" cy="116" r="20" className="visual-filled" />
      {[45, 25, 0, -10].map((tick) => (
        <g key={tick}>
          <line
            x1="174"
            y1={116 - ((tick + 10) / 55) * 100}
            x2="182"
            y2={116 - ((tick + 10) / 55) * 100}
            className="visual-line"
          />
          <text x="188" y={120 - ((tick + 10) / 55) * 100} className="visual-text">
            {tick} °C
          </text>
        </g>
      ))}
      <text x="110" y="136" textAnchor="middle" className="visual-emphasis">
        Nhiệt kế: {value} °C
      </text>
    </>
  );
}

function PlaceValueLarge({ params }: { params: LessonVisualSpec['params'] }) {
  const value = Math.max(0, Number(params.value ?? 0));
  const digits = String(Math.floor(value)).split('').map(Number);
  const labels =
    digits.length === 5
      ? ['Chục nghìn', 'Nghìn', 'Trăm', 'Chục', 'Đơn vị']
      : digits.length === 4
        ? ['Nghìn', 'Trăm', 'Chục', 'Đơn vị']
        : ['Trăm', 'Chục', 'Đơn vị'];
  const cellWidth = Math.min(56, 280 / digits.length);
  return (
    <>
      {digits.map((digit, index) => (
        <g key={index}>
          <rect
            x={20 + index * cellWidth}
            y="42"
            width={cellWidth - 5}
            height="52"
            rx="6"
            className="visual-empty"
          />
          <text
            x={20 + index * cellWidth + (cellWidth - 5) / 2}
            y="80"
            textAnchor="middle"
            className="visual-emphasis"
          >
            {digit}
          </text>
          <text
            x={20 + index * cellWidth + (cellWidth - 5) / 2}
            y="110"
            textAnchor="middle"
            className="visual-text"
          >
            {labels[index]}
          </text>
        </g>
      ))}
      <text x="160" y="132" textAnchor="middle" className="visual-text">
        Giá trị: {String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}
      </text>
    </>
  );
}

function GridArea({ params }: { params: LessonVisualSpec['params'] }) {
  const length = Math.max(1, Math.min(20, Number(params.length ?? 6)));
  const width = Math.max(1, Math.min(12, Number(params.width ?? 4)));
  const cell = Math.min(18, 240 / length);
  const perimeter = (length + width) * 2;
  const area = length * width;
  return (
    <>
      <rect x="16" y="20" width={length * cell} height={width * cell} className="visual-empty" />
      {Array.from({ length: area }, (_, index) => (
        <rect
          key={index}
          x={16 + (index % length) * cell}
          y={20 + Math.floor(index / length) * cell}
          width={cell - 1}
          height={cell - 1}
          className="visual-filled"
        />
      ))}
      <text x="180" y="56" textAnchor="middle" className="visual-text">
        Dài {length} cm
      </text>
      <text x="180" y="78" textAnchor="middle" className="visual-text">
        Rộng {width} cm
      </text>
      <text x="180" y="104" textAnchor="middle" className="visual-emphasis">
        P = {perimeter} cm
      </text>
      <text x="180" y="124" textAnchor="middle" className="visual-emphasis">
        S = {area} cm²
      </text>
    </>
  );
}

function ProbabilityVisual({ params }: { params: LessonVisualSpec['params'] }) {
  const tool = String(params.tool ?? 'coin');
  if (tool === 'dice') {
    return (
      <>
        <rect x="118" y="24" width="84" height="84" rx="12" className="visual-empty" />
        {[34, 70, 106].map((y, row) =>
          [136, 160, 184].map((x, col) => (
            <circle
              key={`${row}-${col}`}
              cx={x}
              cy={y}
              r="5"
              className={(row + col) % 2 === 0 ? 'visual-filled' : 'visual-empty'}
            />
          )),
        )}
        <text x="160" y="132" textAnchor="middle" className="visual-emphasis">
          Xúc xắc: 1 đến 6
        </text>
      </>
    );
  }
  return (
    <>
      <ellipse cx="160" cy="68" rx="48" ry="24" className="visual-accent" />
      <ellipse cx="160" cy="68" rx="38" ry="17" className="visual-empty" />
      <text x="160" y="74" textAnchor="middle" className="visual-emphasis">
        🪙
      </text>
      <text x="160" y="132" textAnchor="middle" className="visual-emphasis">
        Sấp hoặc ngửa
      </text>
    </>
  );
}

function Protractor({ params }: { params: LessonVisualSpec['params'] }) {
  const angle = Math.max(0, Math.min(180, Number(params.angle ?? 65)));
  const rad = (angle * Math.PI) / 180;
  const ex = 140 + Math.cos(rad) * 104;
  const ey = 118 - Math.sin(rad) * 104;
  return (
    <>
      <path d="M 44 118 A 96 96 0 0 1 236 118" className="visual-empty" />
      {Array.from({ length: 19 }, (_, index) => {
        const a = (index * 10 * Math.PI) / 180;
        return (
          <line
            key={index}
            x1={140 + Math.cos(a) * 88}
            y1={118 - Math.sin(a) * 88}
            x2={140 + Math.cos(a) * 96}
            y2={118 - Math.sin(a) * 96}
            className="visual-line"
          />
        );
      })}
      <line x1="140" y1="118" x2="236" y2="118" className="visual-line visual-line-bold" />
      <line x1="140" y1="118" x2={ex} y2={ey} className="visual-accent-line" />
      <circle cx="140" cy="118" r="4" className="visual-filled" />
      {[0, 90, 180].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return (
          <text
            key={deg}
            x={140 + Math.cos(a) * 76}
            y={122 - Math.sin(a) * 76}
            textAnchor="middle"
            className="visual-text"
          >
            {deg}°
          </text>
        );
      })}
      <text x="160" y="138" textAnchor="middle" className="visual-emphasis">
        Góc {angle}°
      </text>
    </>
  );
}

function ParallelPerpendicular({ params }: { params: LessonVisualSpec['params'] }) {
  const type = String(params.type ?? 'parallel');
  if (type === 'perpendicular') {
    return (
      <>
        <line x1="160" y1="18" x2="160" y2="122" className="visual-line visual-line-bold" />
        <line x1="60" y1="92" x2="260" y2="92" className="visual-line visual-line-bold" />
        <rect x="160" y="80" width="12" height="12" className="visual-empty" />
        <text x="160" y="138" textAnchor="middle" className="visual-emphasis">
          Vuông góc: 90°
        </text>
      </>
    );
  }
  return (
    <>
      <line x1="30" y1="48" x2="290" y2="48" className="visual-line visual-line-bold" />
      <line x1="30" y1="92" x2="290" y2="92" className="visual-line visual-line-bold" />
      <path d="M 70 48 l 10 -7 M 70 92 l 10 7" className="visual-accent-line" />
      <text x="160" y="124" textAnchor="middle" className="visual-emphasis">
        Song song: không gặp nhau
      </text>
    </>
  );
}

function Parallelogram({ params }: { params: LessonVisualSpec['params'] }) {
  const type = String(params.type ?? 'parallelogram');
  const points = type === 'rhombus' ? '110,28 220,66 200,118 90,80' : '80,36 240,36 210,106 50,106';
  return (
    <>
      <polygon points={points} className="visual-empty" />
      <text x="160" y="78" textAnchor="middle" className="visual-emphasis">
        {type === 'rhombus' ? 'Hình thoi' : 'Hình bình hành'}
      </text>
      <text x="160" y="134" textAnchor="middle" className="visual-text">
        {type === 'rhombus' ? '4 cạnh bằng nhau' : '2 cặp cạnh đối song song'}
      </text>
    </>
  );
}

function PlaceClasses({ params }: { params: LessonVisualSpec['params'] }) {
  const value = Math.max(0, Math.floor(Number(params.value ?? 0)));
  const text = String(value).padStart(9, ' ');
  const digits = text.split('');
  const classes = [
    'Triệu',
    'Triệu',
    'Triệu',
    'Nghìn',
    'Nghìn',
    'Nghìn',
    'Đơn vị',
    'Đơn vị',
    'Đơn vị',
  ];
  const labels = [
    'Trăm triệu',
    'Chục triệu',
    'Triệu',
    'Trăm nghìn',
    'Chục nghìn',
    'Nghìn',
    'Trăm',
    'Chục',
    'Đơn vị',
  ];
  const fmt = String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (
    <>
      {digits.map((digit, index) => (
        <g key={index}>
          <rect
            x={10 + index * 33}
            y="36"
            width="29"
            height="34"
            rx="4"
            className={digit === ' ' ? 'visual-empty' : 'visual-filled'}
          />
          <text
            x={24.5 + index * 33}
            y="59"
            textAnchor="middle"
            className={digit === ' ' ? 'visual-text' : 'visual-text-light'}
          >
            {digit === ' ' ? '·' : digit}
          </text>
          <text
            x={24.5 + index * 33}
            y="86"
            textAnchor="middle"
            className="visual-text"
            fontSize="8"
          >
            {labels[index]}
          </text>
          <text
            x={24.5 + index * 33}
            y="100"
            textAnchor="middle"
            className="visual-text"
            fontSize="8"
          >
            {classes[index]}
          </text>
        </g>
      ))}
      <text x="160" y="130" textAnchor="middle" className="visual-emphasis">
        {fmt}
      </text>
    </>
  );
}

function SumDiff({ params }: { params: LessonVisualSpec['params'] }) {
  const total = Math.max(1, Number(params.total ?? 90));
  const diff = Math.max(0, Number(params.diff ?? 10));
  const large = (total + diff) / 2;
  const small = (total - diff) / 2;
  const max = Math.max(large, 1);
  const wLarge = (large / max) * 200;
  const wSmall = Math.max(10, (small / max) * 200);
  return (
    <>
      <rect x="30" y="34" width={wLarge} height="24" className="visual-filled" />
      <text x={36} y="52" className="visual-text-light">
        Số lớn {large}
      </text>
      <rect x="30" y="70" width={wSmall} height="24" className="visual-accent" />
      <text x={36} y="88" className="visual-text">
        Số bé {small}
      </text>
      <text x="260" y="52" className="visual-text">
        Tổng {total}
      </text>
      <text x="260" y="88" className="visual-text">
        Hiệu {diff}
      </text>
      <text x="160" y="126" textAnchor="middle" className="visual-emphasis">
        Lớn = (Tổng + Hiệu) : 2
      </text>
    </>
  );
}

function BarChart({ params }: { params: LessonVisualSpec['params'] }) {
  const data = Array.isArray(params.data)
    ? (params.data as Array<{ label?: string; count?: number }>)
    : [];
  const rows = data.slice(0, 5);
  const max = Math.max(1, ...rows.map((row) => Number(row.count ?? 0)));
  return (
    <>
      <line x1="44" y1="118" x2="300" y2="118" className="visual-line" />
      {rows.map((row, index) => {
        const height = (Number(row.count ?? 0) / max) * 78;
        const x = 58 + index * 52;
        return (
          <g key={`${row.label}-${index}`}>
            <rect
              x={x}
              y={118 - height}
              width="30"
              height={height}
              className={index % 2 ? 'visual-accent' : 'visual-filled'}
            />
            <text x={x + 15} y={112 - height} textAnchor="middle" className="visual-emphasis">
              {Number(row.count ?? 0)}
            </text>
            <text x={x + 15} y="134" textAnchor="middle" className="visual-text">
              {String(row.label ?? `Cột ${index + 1}`)}
            </text>
          </g>
        );
      })}
    </>
  );
}

function AverageBars({ params }: { params: LessonVisualSpec['params'] }) {
  const values = Array.isArray(params.values)
    ? (params.values as number[]).map(Number)
    : [18, 14, 20, 12];
  const max = Math.max(1, ...values);
  const avg = values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
  const avgY = 118 - (avg / max) * 84;
  return (
    <>
      {values.map((value, index) => {
        const height = (value / max) * 84;
        const x = 58 + index * 56;
        return (
          <g key={index}>
            <rect x={x} y={118 - height} width="32" height={height} className="visual-filled" />
            <text x={x + 16} y={112 - height} textAnchor="middle" className="visual-text">
              {value}
            </text>
          </g>
        );
      })}
      <line x1="40" y1={avgY} x2="300" y2={avgY} className="visual-accent-line" />
      <text x="300" y={avgY - 6} textAnchor="end" className="visual-emphasis">
        TBC {Number.isInteger(avg) ? avg : avg.toFixed(1)}
      </text>
      <line x1="44" y1="118" x2="300" y2="118" className="visual-line" />
    </>
  );
}

function FractionBars({ params }: { params: LessonVisualSpec['params'] }) {
  const fractions = Array.isArray(params.fractions)
    ? (params.fractions as Array<[number, number]>)
    : [
        [1, 2],
        [2, 4],
        [3, 6],
      ];
  return (
    <>
      {fractions.slice(0, 4).map((pair, row) => {
        const n = Math.max(0, Number(pair[0] ?? 0));
        const d = Math.max(1, Number(pair[1] ?? 1));
        const y = 24 + row * 30;
        return (
          <g key={row}>
            {Array.from({ length: d }, (_, col) => (
              <rect
                key={col}
                x={60 + col * (220 / d)}
                y={y}
                width={220 / d - 2}
                height="20"
                className={col < n ? 'visual-filled' : 'visual-empty'}
              />
            ))}
            <text x="292" y={y + 15} textAnchor="end" className="visual-emphasis">
              {n}/{d}
            </text>
          </g>
        );
      })}
    </>
  );
}

function FractionGrid({ params }: { params: LessonVisualSpec['params'] }) {
  const n = Math.max(1, Math.min(9, Number(params.numerator ?? 2)));
  const d = Math.max(1, Math.min(9, Number(params.denominator ?? 3)));
  const n2 = Math.max(1, Math.min(9, Number(params.numerator2 ?? 3)));
  const d2 = Math.max(1, Math.min(9, Number(params.denominator2 ?? 4)));
  const cellW = 200 / d;
  const cellH = 84 / d2;
  return (
    <>
      <rect x="60" y="18" width="200" height="84" className="visual-empty" />
      {Array.from({ length: d2 }, (_, row) =>
        Array.from({ length: d }, (_, col) => (
          <rect
            key={`${row}-${col}`}
            x={60 + col * cellW + 1}
            y={18 + row * cellH + 1}
            width={cellW - 2}
            height={cellH - 2}
            className={col < n && row < n2 ? 'visual-filled' : 'visual-empty'}
          />
        )),
      )}
      <text x="160" y="126" textAnchor="middle" className="visual-emphasis">
        {n}/{d} × {n2}/{d2} = {n * n2}/{d * d2}
      </text>
    </>
  );
}

function UnitLadder({ params }: { params: LessonVisualSpec['params'] }) {
  const chain = Array.isArray(params.chain)
    ? (params.chain as string[])
    : ['tấn', 'tạ', 'yến', 'kg'];
  return (
    <>
      {chain.slice(0, 5).map((unit, index) => (
        <g key={`${unit}-${index}`}>
          <rect x={18 + index * 60} y="48" width="52" height="34" rx="6" className="visual-empty" />
          <text x={44 + index * 60} y="70" textAnchor="middle" className="visual-text">
            {unit}
          </text>
          {index < chain.length - 1 && (
            <text x={76 + index * 60} y="70" textAnchor="middle" className="visual-emphasis">
              →
            </text>
          )}
        </g>
      ))}
      <text x="160" y="118" textAnchor="middle" className="visual-text">
        Mỗi bậc gấp 10 lần (khối lượng)
      </text>
    </>
  );
}

function DecimalLine({ params }: { params: LessonVisualSpec['params'] }) {
  const min = Number(params.min ?? 0);
  const max = Number(params.max ?? 1);
  const value = Number(params.value ?? 0.7);
  const span = Math.max(0.0001, max - min);
  const x = (n: number) => 24 + ((n - min) / span) * 272;
  const ticks = Array.from({ length: 11 }, (_, i) => min + (span / 10) * i);
  const fmt = (n: number) => String(Number(n.toFixed(2))).replace('.', ',');
  return (
    <>
      <line x1="20" y1="78" x2="300" y2="78" className="visual-line" />
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} y1="72" x2={x(tick)} y2="84" className="visual-line" />
          <text x={x(tick)} y="102" textAnchor="middle" className="visual-text">
            {fmt(tick)}
          </text>
        </g>
      ))}
      <circle cx={x(value)} cy="78" r="7" className="visual-filled" />
      <text x={x(value)} y="58" textAnchor="middle" className="visual-emphasis">
        {fmt(value)}
      </text>
    </>
  );
}

function PercentGrid({ params }: { params: LessonVisualSpec['params'] }) {
  const percent = Math.max(0, Math.min(100, Number(params.percent ?? 25)));
  return (
    <>
      {Array.from({ length: 100 }, (_, index) => (
        <rect
          key={index}
          x={36 + (index % 10) * 25}
          y={14 + Math.floor(index / 10) * 11}
          width="22"
          height="9"
          className={index < percent ? 'visual-filled' : 'visual-empty'}
        />
      ))}
      <text x="160" y="136" textAnchor="middle" className="visual-emphasis">
        {percent}% = {percent}/100
      </text>
    </>
  );
}

function MixedNumber({ params }: { params: LessonVisualSpec['params'] }) {
  const whole = Math.max(0, Number(params.whole ?? 2));
  const n = Math.max(0, Number(params.numerator ?? 3));
  const d = Math.max(1, Number(params.denominator ?? 4));
  return (
    <>
      {Array.from({ length: Math.min(whole, 4) }, (_, block) => (
        <g key={block}>
          <rect x={24 + block * 66} y="36" width="58" height="42" className="visual-filled" />
          <text x={53 + block * 66} y="64" textAnchor="middle" className="visual-text-light">
            1
          </text>
        </g>
      ))}
      <g>
        {Array.from({ length: d }, (_, col) => (
          <rect
            key={col}
            x={24 + whole * 66 + col * (150 / d)}
            y="36"
            width={150 / d - 2}
            height="42"
            className={col < n ? 'visual-accent' : 'visual-empty'}
          />
        ))}
      </g>
      <text x="160" y="112" textAnchor="middle" className="visual-emphasis">
        {whole} {n}/{d} = {whole * d + n}/{d}
      </text>
    </>
  );
}

function VerticalDecimal({ params }: { params: LessonVisualSpec['params'] }) {
  const a = Number(params.a ?? 3.47);
  const b = Number(params.b ?? 2.5);
  const op = String(params.op ?? '+');
  const result = op === '-' ? a - b : op === '×' ? a * b : op === ':' && b !== 0 ? a / b : a + b;
  const fmt = (n: number) => String(Number(n.toFixed(4))).replace('.', ',');
  return (
    <>
      <text x="150" y="38" textAnchor="end" className="visual-emphasis">
        {fmt(a)}
      </text>
      <text x="112" y="66" textAnchor="middle" className="visual-emphasis">
        {op}
      </text>
      <text x="150" y="66" textAnchor="end" className="visual-emphasis">
        {fmt(b)}
      </text>
      <line x1="92" y1="76" x2="154" y2="76" className="visual-line visual-line-bold" />
      <text x="150" y="104" textAnchor="end" className="visual-emphasis">
        {fmt(result)}
      </text>
      <text x="210" y="70" className="visual-text">
        Thẳng dấu phẩy
      </text>
    </>
  );
}

function TriangleArea({ params }: { params: LessonVisualSpec['params'] }) {
  const base = Math.max(1, Number(params.base ?? 8));
  const height = Math.max(1, Number(params.height ?? 5));
  const w = Math.min(220, base * 18);
  const h = Math.min(76, height * 12);
  const area = (base * height) / 2;
  const fmt = (n: number) => String(Number(n.toFixed(2))).replace('.', ',');
  return (
    <>
      <polygon points={`50,104 ${50 + w},104 ${50 + w / 2},${104 - h}`} className="visual-empty" />
      <line
        x1={50 + w / 2}
        y1={104 - h}
        x2={50 + w / 2}
        y2="104"
        className="visual-accent-line"
        strokeDasharray="5 4"
      />
      <text x={50 + w / 2} y="124" textAnchor="middle" className="visual-text">
        Đáy {base} cm
      </text>
      <text x={58 + w / 2} y={104 - h / 2} className="visual-text">
        Cao {height} cm
      </text>
      <text x="250" y="80" textAnchor="middle" className="visual-emphasis">
        S = {fmt(area)} cm²
      </text>
    </>
  );
}

function TrapezoidArea({ params }: { params: LessonVisualSpec['params'] }) {
  const b1 = Math.max(1, Number(params.base1 ?? 6));
  const b2 = Math.max(1, Number(params.base2 ?? 4));
  const h = Math.max(1, Number(params.height ?? 5));
  const area = ((b1 + b2) * h) / 2;
  const fmt = (n: number) => String(Number(n.toFixed(2))).replace('.', ',');
  return (
    <>
      <polygon
        points={`50,104 ${50 + b1 * 16},104 ${50 + b1 * 16 - 24},${104 - h * 11} 74,${104 - h * 11}`}
        className="visual-empty"
      />
      <line
        x1="150"
        y1={104 - h * 11}
        x2="150"
        y2="104"
        className="visual-accent-line"
        strokeDasharray="5 4"
      />
      <text x="150" y="124" textAnchor="middle" className="visual-text">
        Đáy {b1} cm và {b2} cm · Cao {h} cm
      </text>
      <text x="262" y="80" textAnchor="middle" className="visual-emphasis">
        S = {fmt(area)} cm²
      </text>
    </>
  );
}

function CircleArea({ params }: { params: LessonVisualSpec['params'] }) {
  const r = Math.max(1, Number(params.radius ?? 3));
  const scale = Math.min(7, 58 / r);
  const peri = (2 * 3.14 * r).toFixed(2).replace('.', ',');
  const area = (3.14 * r * r).toFixed(2).replace('.', ',');
  return (
    <>
      <circle cx="110" cy="70" r={r * scale} className="visual-empty" />
      <line x1="110" y1="70" x2={110 + r * scale} y2="70" className="visual-accent-line" />
      <circle cx="110" cy="70" r="3" className="visual-filled" />
      <text x="110" y="140" textAnchor="middle" className="visual-text">
        r = {r} cm
      </text>
      <text x="228" y="58" textAnchor="middle" className="visual-emphasis">
        C = {peri} cm
      </text>
      <text x="228" y="84" textAnchor="middle" className="visual-emphasis">
        S = {area} cm²
      </text>
    </>
  );
}

function Cuboid({ params }: { params: LessonVisualSpec['params'] }) {
  const type = String(params.type ?? 'cuboid');
  if (type === 'cube') {
    return (
      <>
        <polygon points="118,36 186,36 206,54 138,54" className="visual-accent" />
        <rect x="118" y="54" width="68" height="64" className="visual-filled" />
        <polygon points="186,54 206,54 206,118 186,118" className="visual-empty" />
        <text x="160" y="136" textAnchor="middle" className="visual-emphasis">
          Hình lập phương
        </text>
      </>
    );
  }
  return (
    <>
      <polygon points="86,38 226,38 252,60 112,60" className="visual-accent" />
      <rect x="86" y="60" width="140" height="66" className="visual-filled" />
      <polygon points="226,60 252,60 252,126 226,126" className="visual-empty" />
      <text x="160" y="100" textAnchor="middle" className="visual-text-light">
        Dài × Rộng × Cao
      </text>
      <text x="160" y="140" textAnchor="middle" className="visual-emphasis">
        Hình hộp chữ nhật
      </text>
    </>
  );
}

function UnitCubes({ params }: { params: LessonVisualSpec['params'] }) {
  const l = Math.max(1, Math.min(6, Number(params.length ?? 3)));
  const w = Math.max(1, Math.min(5, Number(params.width ?? 2)));
  const h = Math.max(1, Math.min(4, Number(params.height ?? 2)));
  const cell = 22;
  return (
    <>
      {Array.from({ length: h }, (_, layer) => (
        <g key={layer}>
          {Array.from({ length: l * w }, (_, index) => (
            <rect
              key={index}
              x={70 + (index % l) * cell + layer * 3}
              y={96 - layer * 20 - Math.floor(index / l) * cell}
              width={cell - 2}
              height={cell - 2}
              className={layer % 2 ? 'visual-accent' : 'visual-filled'}
            />
          ))}
        </g>
      ))}
      <text x="160" y="134" textAnchor="middle" className="visual-emphasis">
        {l} × {w} × {h} = {l * w * h} cm³
      </text>
    </>
  );
}

function PieChart({ params }: { params: LessonVisualSpec['params'] }) {
  const data = Array.isArray(params.data)
    ? (params.data as Array<{ label?: string; percent?: number; count?: number }>)
    : [];
  const rows = data.slice(0, 5);
  const colors = ['#146650', '#f2b544', '#4f7fe0', '#e05a4f', '#8a6fd6'];
  let acc = 0;
  const cx = 110;
  const cy = 72;
  const r = 56;
  const arc = (start: number, end: number) => {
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
    <>
      {rows.map((row, index) => {
        const percent = Math.max(0, Number(row.percent ?? row.count ?? 0));
        const start = acc * 3.6;
        acc += percent;
        const end = acc * 3.6;
        return (
          <path
            key={`${row.label}-${index}`}
            d={arc(start, end)}
            fill={colors[index % colors.length]}
            stroke="#fff"
            strokeWidth="2"
          />
        );
      })}
      {rows.map((row, index) => (
        <g key={`legend-${row.label}-${index}`}>
          <rect
            x="196"
            y={30 + index * 18}
            width="10"
            height="10"
            fill={colors[index % colors.length]}
          />
          <text x="210" y={39 + index * 18} className="visual-text">
            {String(row.label ?? '')}: {Number(row.percent ?? row.count ?? 0)}%
          </text>
        </g>
      ))}
    </>
  );
}

function RatioBars({ params }: { params: LessonVisualSpec['params'] }) {
  const rawParts = Array.isArray(params.parts) ? (params.parts as number[]).map(Number) : [1, 2];
  const p1 = Math.max(1, Math.min(8, Math.round(rawParts[0] || 1)));
  const p2 = Math.max(1, Math.min(8, Math.round(rawParts[1] || 2)));
  const total = params.total !== undefined ? Number(params.total) : undefined;
  const diff = params.diff !== undefined ? Number(params.diff) : undefined;
  const unitW = Math.min(26, 200 / Math.max(p1, p2));
  return (
    <>
      <text x="16" y="42" className="visual-text">
        Số thứ nhất
      </text>
      {Array.from({ length: p1 }, (_, i) => (
        <rect
          key={`p1-${i}`}
          x={96 + i * unitW}
          y="26"
          width={unitW - 2}
          height="22"
          rx="3"
          className="visual-filled"
        />
      ))}
      <text x="16" y="84" className="visual-text">
        Số thứ hai
      </text>
      {Array.from({ length: p2 }, (_, i) => (
        <rect
          key={`p2-${i}`}
          x={96 + i * unitW}
          y="68"
          width={unitW - 2}
          height="22"
          rx="3"
          className="visual-accent"
        />
      ))}
      <text x="160" y="122" textAnchor="middle" className="visual-emphasis">
        Tỉ số {p1} : {p2}
        {total !== undefined ? ` · Tổng ${total}` : diff !== undefined ? ` · Hiệu ${diff}` : ''}
      </text>
    </>
  );
}

function MotionDiagram({ params }: { params: LessonVisualSpec['params'] }) {
  const distance = Math.max(1, Number(params.distance ?? 120));
  const v1 = Math.max(1, Number(params.v1 ?? 40));
  const v2 = Math.max(1, Number(params.v2 ?? 30));
  const t = distance / (v1 + v2);
  const meetX = 30 + ((v1 * t) / distance) * 240;
  return (
    <>
      <line x1="30" y1="70" x2="270" y2="70" className="visual-line visual-line-bold" />
      <text x="30" y="52" className="visual-text">
        A
      </text>
      <text x="266" y="52" className="visual-text">
        B
      </text>
      <circle cx="30" cy="70" r="8" className="visual-filled" />
      <circle cx="270" cy="70" r="8" className="visual-accent" />
      <line x1={meetX} y1="52" x2={meetX} y2="88" className="visual-accent-line" />
      <text x={meetX} y="44" textAnchor="middle" className="visual-emphasis">
        Gặp nhau
      </text>
      <text x="150" y="112" textAnchor="middle" className="visual-text">
        {distance} km · {v1} km/giờ + {v2} km/giờ
      </text>
      <text x="150" y="132" textAnchor="middle" className="visual-emphasis">
        Sau {String(Number(t.toFixed(2))).replace('.', ',')} giờ
      </text>
    </>
  );
}

export default function MathVisualSvg({ visual }: { visual: LessonVisualSpec }) {
  const { preset, params } = visual;
  let body: React.ReactNode;
  switch (preset) {
    case 'ten-frame': {
      const count = Number(params.count ?? 5);
      body = Array.from({ length: 10 }, (_, i) => (
        <rect
          key={i}
          x={i * 29 + 12}
          y="38"
          width="24"
          height="48"
          rx="4"
          className={i < count ? 'visual-filled' : 'visual-empty'}
        />
      ));
      break;
    }
    case 'fraction-bar': {
      const numerator = Number(params.numerator ?? 1);
      const denominator = Math.max(1, Number(params.denominator ?? 4));
      body = Array.from({ length: denominator }, (_, i) => (
        <rect
          key={i}
          x={i * (290 / denominator) + 12}
          y="40"
          width={290 / denominator - 2}
          height="40"
          className={i < numerator ? 'visual-filled' : 'visual-empty'}
        />
      ));
      break;
    }
    case 'number-line':
      body = <NumberLine params={params} />;
      break;
    case 'place-value':
      body = <PlaceValue params={params} />;
      break;
    case 'ruler':
      body = <Ruler params={params} />;
      break;
    case 'clock-face':
      body = <ClockFace params={params} />;
      break;
    case 'shape':
      body = <Shape params={params} />;
      break;
    case 'solid':
      body = <Solid params={params} />;
      break;
    case 'picture-graph':
      body = <PictureGraph params={params} />;
      break;
    case 'array':
      body = <ArrayGrid params={params} />;
      break;
    case 'balance':
      body = <Balance params={params} />;
      break;
    case 'broken-line':
      body = <BrokenLine params={params} />;
      break;
    case 'calendar':
      body = <Calendar params={params} />;
      break;
    case 'money':
      body = <Money params={params} />;
      break;
    case 'protractor':
      body = <Protractor params={params} />;
      break;
    case 'parallel-perpendicular':
      body = <ParallelPerpendicular params={params} />;
      break;
    case 'parallelogram':
      body = <Parallelogram params={params} />;
      break;
    case 'place-classes':
      body = <PlaceClasses params={params} />;
      break;
    case 'sum-diff':
      body = <SumDiff params={params} />;
      break;
    case 'bar-chart':
      body = <BarChart params={params} />;
      break;
    case 'average-bars':
      body = <AverageBars params={params} />;
      break;
    case 'fraction-bars':
      body = <FractionBars params={params} />;
      break;
    case 'fraction-grid':
      body = <FractionGrid params={params} />;
      break;
    case 'unit-ladder':
      body = <UnitLadder params={params} />;
      break;
    case 'decimal-line':
      body = <DecimalLine params={params} />;
      break;
    case 'percent-grid':
      body = <PercentGrid params={params} />;
      break;
    case 'mixed-number':
      body = <MixedNumber params={params} />;
      break;
    case 'vertical-decimal':
      body = <VerticalDecimal params={params} />;
      break;
    case 'triangle-area':
      body = <TriangleArea params={params} />;
      break;
    case 'trapezoid-area':
      body = <TrapezoidArea params={params} />;
      break;
    case 'circle-area':
      body = <CircleArea params={params} />;
      break;
    case 'cuboid':
      body = <Cuboid params={params} />;
      break;
    case 'unit-cubes':
      body = <UnitCubes params={params} />;
      break;
    case 'pie-chart':
      body = <PieChart params={params} />;
      break;
    case 'motion-diagram':
      body = <MotionDiagram params={params} />;
      break;
    case 'ratio-bars':
      body = <RatioBars params={params} />;
      break;
    case 'vertical':
      body = <Vertical params={params} />;
      break;
    case 'roman':
      body = <RomanStrip params={params} />;
      break;
    case 'multiplication-table':
      body = <MultiplicationTable params={params} />;
      break;
    case 'thermometer':
      body = <Thermometer params={params} />;
      break;
    case 'place-value-large':
      body = <PlaceValueLarge params={params} />;
      break;
    case 'grid-area':
      body = <GridArea params={params} />;
      break;
    case 'probability':
      body = <ProbabilityVisual params={params} />;
      break;
    default:
      body = (
        <>
          <rect x="20" y="20" width="280" height="90" rx="12" className="visual-empty" />
          <text x="160" y="72" textAnchor="middle" className="visual-emphasis">
            {preset}
          </text>
        </>
      );
  }
  return <Frame visual={visual}>{body}</Frame>;
}
