import type { VisualIllustrationItem } from '../../lib/kham-pha/schema';

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&apos;';
      default:
        return ch;
    }
  });
}

function getPalette(grade: number): {
  bg: string;
  primary: string;
  secondary: string;
  accent: string;
} {
  if (grade <= 5) {
    return { bg: '#ecfdf5', primary: '#0f766e', secondary: '#14b8a6', accent: '#f59e0b' };
  }
  if (grade <= 9) {
    return { bg: '#eff6ff', primary: '#1d4ed8', secondary: '#3b82f6', accent: '#ef4444' };
  }
  return { bg: '#f5f3ff', primary: '#6d28d9', secondary: '#8b5cf6', accent: '#ec4899' };
}

function buildPresetBodyMarkup(item: VisualIllustrationItem, hideLabels: boolean): string {
  const pal = getPalette(item.grade);
  const preset = item.svgPreset ?? 'infographic';
  const params = item.svgParams ?? {};
  const caption = typeof params.caption === 'string' ? params.caption : item.title;
  const label = (text: string) => (hideLabels ? '???' : escapeXml(text));

  switch (preset) {
    case 'number-bonds': {
      const whole = Number(params.whole ?? 10);
      const pairs = Array.isArray(params.pairs)
        ? (params.pairs as number[][])
        : [
            [4, 6],
            [5, 5],
          ];
      const p0 = pairs[0] ?? [4, 6];
      const p1 = pairs[1] ?? [5, 5];
      return `
        <polygon points="400,60 180,175 620,175" fill="${pal.primary}" opacity="0.16" stroke="${pal.primary}" stroke-width="4"/>
        <rect x="200" y="175" width="400" height="235" rx="14" fill="#ffffff" stroke="${pal.primary}" stroke-width="3"/>
        <circle cx="400" cy="122" r="36" fill="${pal.primary}"/>
        <text x="400" y="132" text-anchor="middle" font-size="28" font-weight="800" fill="#ffffff">${label(String(whole))}</text>
        <line x1="400" y1="205" x2="290" y2="270" stroke="${pal.secondary}" stroke-width="3"/>
        <line x1="400" y1="205" x2="510" y2="270" stroke="${pal.secondary}" stroke-width="3"/>
        <rect x="235" y="255" width="110" height="52" rx="12" fill="${pal.bg}" stroke="${pal.secondary}" stroke-width="2.5"/>
        <rect x="455" y="255" width="110" height="52" rx="12" fill="${pal.bg}" stroke="${pal.secondary}" stroke-width="2.5"/>
        <text x="290" y="290" text-anchor="middle" font-size="24" font-weight="700" fill="${pal.primary}">${label(`${p0[0]} + ${p0[1]}`)}</text>
        <text x="510" y="290" text-anchor="middle" font-size="24" font-weight="700" fill="${pal.primary}">${label(`${p1[0]} + ${p1[1]}`)}</text>
        <text x="400" y="370" text-anchor="middle" font-size="20" font-weight="700" fill="#334155">${label(caption)}</text>`;
    }
    case 'number-line': {
      const min = Number(params.min ?? 0);
      const max = Number(params.max ?? 10);
      const start = Number(params.start ?? min);
      const step = Number(params.step ?? 3);
      const end = Math.min(max, start + step);
      const xPos = (v: number) => 90 + ((v - min) / Math.max(1e-6, max - min)) * 620;
      const sx = xPos(start);
      const ex = xPos(end);
      const ticks = Array.from({ length: 6 }, (_, i) => min + ((max - min) * i) / 5);
      return `
        <line x1="70" y1="275" x2="730" y2="275" stroke="#1e293b" stroke-width="4"/>
        ${ticks
          .map((t) => {
            const tx = xPos(t);
            const txt = Number.isInteger(t) ? String(t) : t.toFixed(1);
            return `<line x1="${tx}" y1="262" x2="${tx}" y2="288" stroke="#475569" stroke-width="2.5"/><text x="${tx}" y="318" text-anchor="middle" font-size="18" fill="#334155">${label(txt)}</text>`;
          })
          .join('')}
        <path d="M ${sx} 270 Q ${(sx + ex) / 2} 145 ${ex} 265" fill="none" stroke="${pal.accent}" stroke-width="4" stroke-dasharray="8 6"/>
        <circle cx="${sx}" cy="275" r="10" fill="${pal.primary}"/>
        <circle cx="${ex}" cy="275" r="11" fill="${pal.accent}"/>
        <text x="${(sx + ex) / 2}" y="165" text-anchor="middle" font-size="22" font-weight="800" fill="${pal.primary}">${label(String(params.label ?? caption))}</text>`;
    }
    case 'place-value': {
      const tens = Math.min(9, Number(params.tens ?? 3));
      const ones = Math.min(9, Number(params.ones ?? 5));
      const bars = Array.from(
        { length: tens },
        (_, i) =>
          `<rect x="${90 + i * 32}" y="130" width="22" height="170" rx="4" fill="${pal.primary}" opacity="0.85"/>`,
      ).join('');
      const cubes = Array.from(
        { length: ones },
        (_, i) =>
          `<rect x="${450 + (i % 3) * 44}" y="${150 + Math.floor(i / 3) * 44}" width="32" height="32" rx="6" fill="${pal.accent}"/>`,
      ).join('');
      return `${bars}${cubes}<text x="400" y="385" text-anchor="middle" font-size="24" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }
    case 'shapes-2d-3d':
      return `
        <rect x="115" y="130" width="130" height="130" rx="8" fill="${pal.primary}" opacity="0.2" stroke="${pal.primary}" stroke-width="4"/>
        <circle cx="385" cy="195" r="68" fill="${pal.secondary}" opacity="0.22" stroke="${pal.secondary}" stroke-width="4"/>
        <polygon points="560,125 655,260 475,260" fill="${pal.accent}" opacity="0.22" stroke="${pal.accent}" stroke-width="4"/>
        <polygon points="620,145 710,145 735,175 645,175" fill="${pal.primary}" opacity="0.3"/>
        <rect x="620" y="175" width="90" height="85" fill="${pal.primary}" opacity="0.18" stroke="${pal.primary}" stroke-width="3"/>
        <text x="400" y="370" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(String(params.label ?? item.title))}</text>`;
    case 'ruler-clock': {
      const hour = Number(params.hour ?? 9);
      const minute = Number(params.minute ?? 0);
      const hAng = (((hour % 12) * 30 + minute * 0.5 - 90) * Math.PI) / 180;
      const mAng = ((minute * 6 - 90) * Math.PI) / 180;
      const cx = 590;
      const cy = 220;
      return `
        <rect x="75" y="175" width="330" height="72" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="3"/>
        ${Array.from({ length: 11 }, (_, i) => `<line x1="${95 + i * 28}" y1="175" x2="${95 + i * 28}" y2="${i % 5 === 0 ? 210 : 198}" stroke="#78350f" stroke-width="2.5"/><text x="${95 + i * 28}" y="232" text-anchor="middle" font-size="14" fill="#78350f">${i}</text>`).join('')}
        <circle cx="${cx}" cy="${cy}" r="110" fill="#ffffff" stroke="${pal.primary}" stroke-width="5"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(hAng) * 58}" y2="${cy + Math.sin(hAng) * 58}" stroke="#0f172a" stroke-width="6" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(mAng) * 86}" y2="${cy + Math.sin(mAng) * 86}" stroke="${pal.accent}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="${cx}" cy="${cy}" r="6" fill="${pal.primary}"/>
        <text x="240" y="325" text-anchor="middle" font-size="20" font-weight="700" fill="#334155">${label(`${params.rulerVal ?? 7} ${params.unit ?? 'cm'}`)}</text>`;
    }
    case 'multiplication-array': {
      const rows = Math.min(6, Number(params.rows ?? 3));
      const cols = Math.min(8, Number(params.cols ?? 5));
      let dots = '';
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          dots += `<circle cx="${160 + c * 62}" cy="${110 + r * 46}" r="15" fill="${pal.primary}"/>`;
        }
      }
      return `${dots}<text x="400" y="420" text-anchor="middle" font-size="24" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }
    case 'area-grid': {
      const cols = Math.min(8, Number(params.cols ?? 5));
      const rows = Math.min(5, Number(params.rows ?? 3));
      const cell = 54;
      const sx = 400 - (cols * cell) / 2;
      const sy = 105;
      let cells = '';
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          cells += `<rect x="${sx + c * cell}" y="${sy + r * cell}" width="${cell}" height="${cell}" fill="${pal.secondary}" fill-opacity="0.22" stroke="${pal.primary}" stroke-width="2.5"/>`;
        }
      }
      return `${cells}<text x="400" y="415" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }
    case 'fraction-bars': {
      const pairs = Array.isArray(params.pairs)
        ? (params.pairs as number[][])
        : [
            [1, 2],
            [2, 4],
            [3, 6],
          ];
      const bars = pairs
        .slice(0, 3)
        .map(([n, d], idx) => {
          const y = 105 + idx * 88;
          const totalW = 520;
          const segW = totalW / Math.max(1, d ?? 1);
          const segs = Array.from(
            { length: d ?? 1 },
            (_, k) =>
              `<rect x="${140 + k * segW}" y="${y}" width="${segW}" height="52" fill="${k < (n ?? 0) ? pal.primary : '#ffffff'}" stroke="#334155" stroke-width="2"/>`,
          ).join('');
          return `${segs}<text x="115" y="${y + 34}" text-anchor="end" font-size="22" font-weight="700" fill="#0f172a">${label(`${n}/${d}`)}</text>`;
        })
        .join('');
      return `${bars}<text x="400" y="420" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }
    case 'angle-protractor': {
      const angle = Number(params.angle ?? 60);
      const rad = (angle * Math.PI) / 180;
      const cx = 400;
      const cy = 325;
      return `
        <path d="M 220 325 A 180 180 0 0 1 580 325 Z" fill="${pal.primary}" opacity="0.14" stroke="${pal.primary}" stroke-width="3"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + 195}" y2="${cy}" stroke="#0f172a" stroke-width="4.5"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(rad) * 195}" y2="${cy - Math.sin(rad) * 195}" stroke="${pal.accent}" stroke-width="4.5"/>
        <circle cx="${cx}" cy="${cy}" r="7" fill="${pal.primary}"/>
        <text x="400" y="410" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }
    case 'chart-motion': {
      const values = Array.isArray(params.values) ? (params.values as number[]) : [20, 35, 28, 42];
      const labels = Array.isArray(params.labels)
        ? (params.labels as string[])
        : ['A', 'B', 'C', 'D'];
      const maxVal = Math.max(1, ...values);
      const bars = values
        .slice(0, 4)
        .map((v, i) => {
          const h = (v / maxVal) * 210;
          const x = 140 + i * 140;
          const y = 340 - h;
          return `<rect x="${x}" y="${y}" width="84" height="${h}" rx="8" fill="${i % 2 === 0 ? pal.primary : pal.secondary}"/><text x="${x + 42}" y="${y - 10}" text-anchor="middle" font-size="18" font-weight="700" fill="#0f172a">${label(String(v))}</text><text x="${x + 42}" y="372" text-anchor="middle" font-size="18" fill="#334155">${label(String(labels[i] ?? ''))}</text>`;
        })
        .join('');
      return `<line x1="100" y1="340" x2="700" y2="340" stroke="#334155" stroke-width="3"/>${bars}<text x="400" y="425" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(String(params.title ?? caption))}</text>`;
    }
    case 'sieve-eratosthenes': {
      const primes = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
      let cells = '';
      for (let i = 1; i <= 30; i += 1) {
        const col = (i - 1) % 10;
        const row = Math.floor((i - 1) / 10);
        const x = 120 + col * 56;
        const y = 105 + row * 62;
        const isPrime = primes.has(i);
        cells += `<rect x="${x}" y="${y}" width="48" height="48" rx="8" fill="${isPrime ? '#bbf7d0' : i === 1 ? '#e2e8f0' : '#fee2e2'}" stroke="#94a3b8"/><text x="${x + 24}" y="${y + 31}" text-anchor="middle" font-size="20" font-weight="700" fill="#0f172a">${i}</text>`;
      }
      return `${cells}<text x="400" y="375" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }
    case 'number-sets':
      return `
        <ellipse cx="400" cy="245" rx="280" ry="150" fill="${pal.primary}" fill-opacity="0.1" stroke="${pal.primary}" stroke-width="3"/>
        <ellipse cx="365" cy="245" rx="205" ry="118" fill="${pal.secondary}" fill-opacity="0.14" stroke="${pal.secondary}" stroke-width="3"/>
        <ellipse cx="330" cy="245" rx="135" ry="86" fill="#fef3c7" stroke="#d97706" stroke-width="3"/>
        <circle cx="295" cy="245" r="50" fill="#ffffff" stroke="#0f766e" stroke-width="3"/>
        <text x="295" y="253" text-anchor="middle" font-size="22" font-weight="800" fill="#0f766e">${label('N')}</text>
        <text x="405" y="253" text-anchor="middle" font-size="22" font-weight="800" fill="#b45309">${label('Z')}</text>
        <text x="505" y="253" text-anchor="middle" font-size="22" font-weight="800" fill="#1d4ed8">${label('Q')}</text>
        <text x="615" y="253" text-anchor="middle" font-size="22" font-weight="800" fill="${pal.primary}">${label('R')}</text>`;
    case 'identity-squares':
      return `
        <rect x="235" y="85" width="180" height="180" fill="#93c5fd" stroke="#1d4ed8" stroke-width="3"/>
        <rect x="415" y="85" width="110" height="180" fill="#bae6fd" stroke="#0284c7" stroke-width="3"/>
        <rect x="235" y="265" width="180" height="110" fill="#bae6fd" stroke="#0284c7" stroke-width="3"/>
        <rect x="415" y="265" width="110" height="110" fill="#fde68a" stroke="#d97706" stroke-width="3"/>
        <text x="325" y="182" text-anchor="middle" font-size="28" font-weight="800" fill="#1e3a8a">${label('a²')}</text>
        <text x="470" y="182" text-anchor="middle" font-size="24" font-weight="700" fill="#0369a1">${label('ab')}</text>
        <text x="325" y="325" text-anchor="middle" font-size="24" font-weight="700" fill="#0369a1">${label('ab')}</text>
        <text x="470" y="325" text-anchor="middle" font-size="24" font-weight="700" fill="#b45309">${label('b²')}</text>
        <text x="400" y="430" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    case 'thales-triangle':
      return `
        <polygon points="400,85 180,355 620,355" fill="${pal.primary}" fill-opacity="0.1" stroke="${pal.primary}" stroke-width="4"/>
        <line x1="290" y1="220" x2="510" y2="220" stroke="${pal.accent}" stroke-width="4"/>
        <text x="400" y="72" text-anchor="middle" font-size="22" font-weight="800">A</text>
        <text x="160" y="365" font-size="22" font-weight="800">B</text>
        <text x="630" y="365" font-size="22" font-weight="800">C</text>
        <text x="262" y="224" font-size="20" font-weight="800" fill="${pal.accent}">D</text>
        <text x="524" y="224" font-size="20" font-weight="800" fill="${pal.accent}">E</text>
        <text x="400" y="420" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    case 'circle-angles':
      return `
        <circle cx="400" cy="235" r="145" fill="#ffffff" stroke="${pal.primary}" stroke-width="4"/>
        <line x1="400" y1="235" x2="298" y2="338" stroke="${pal.accent}" stroke-width="3.5"/>
        <line x1="400" y1="235" x2="502" y2="338" stroke="${pal.accent}" stroke-width="3.5"/>
        <line x1="400" y1="90" x2="298" y2="338" stroke="#059669" stroke-width="3.5"/>
        <line x1="400" y1="90" x2="502" y2="338" stroke="#059669" stroke-width="3.5"/>
        <circle cx="400" cy="235" r="6" fill="#0f172a"/>
        <text x="400" y="425" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    case 'parabola-graph':
      return `
        <line x1="120" y1="290" x2="680" y2="290" stroke="#64748b" stroke-width="2.5"/>
        <line x1="400" y1="75" x2="400" y2="380" stroke="#64748b" stroke-width="2.5"/>
        ${params.linear ? `<line x1="190" y1="350" x2="610" y2="110" stroke="${pal.primary}" stroke-width="5"/>` : `<path d="M 220 95 Q 400 445 580 95" fill="none" stroke="${pal.primary}" stroke-width="5"/>`}
        <text x="400" y="430" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    case 'conic-sections':
      return `
        <ellipse cx="400" cy="220" rx="220" ry="125" fill="none" stroke="${pal.primary}" stroke-width="4.5"/>
        <circle cx="240" cy="220" r="8" fill="${pal.accent}"/>
        <circle cx="560" cy="220" r="8" fill="${pal.accent}"/>
        <line x1="240" y1="220" x2="455" y2="104" stroke="#f59e0b" stroke-width="3" stroke-dasharray="6 5"/>
        <line x1="560" y1="220" x2="455" y2="104" stroke="#f59e0b" stroke-width="3" stroke-dasharray="6 5"/>
        <circle cx="455" cy="104" r="8" fill="#059669"/>
        <text x="400" y="415" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    case 'trig-circle':
      return `
        <circle cx="220" cy="235" r="115" fill="#ffffff" stroke="${pal.primary}" stroke-width="4"/>
        <line x1="90" y1="235" x2="350" y2="235" stroke="#94a3b8" stroke-width="2"/>
        <line x1="220" y1="100" x2="220" y2="370" stroke="#94a3b8" stroke-width="2"/>
        <line x1="220" y1="235" x2="300" y2="155" stroke="${pal.accent}" stroke-width="4"/>
        <path d="M 380 235 Q 450 105 520 235 T 660 235" fill="none" stroke="${pal.accent}" stroke-width="4.5"/>
        <text x="400" y="420" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    case 'calculus-graph':
      return `
        <line x1="120" y1="320" x2="680" y2="320" stroke="#64748b" stroke-width="2.5"/>
        <line x1="180" y1="75" x2="180" y2="365" stroke="#64748b" stroke-width="2.5"/>
        <rect x="260" y="210" width="52" height="110" fill="${pal.secondary}" fill-opacity="0.3" stroke="${pal.primary}"/>
        <rect x="312" y="175" width="52" height="145" fill="${pal.secondary}" fill-opacity="0.3" stroke="${pal.primary}"/>
        <rect x="364" y="140" width="52" height="180" fill="${pal.secondary}" fill-opacity="0.3" stroke="${pal.primary}"/>
        <rect x="416" y="160" width="52" height="160" fill="${pal.secondary}" fill-opacity="0.3" stroke="${pal.primary}"/>
        <path d="M 190 290 C 290 240, 360 110, 580 185" fill="none" stroke="${pal.accent}" stroke-width="5"/>
        <text x="400" y="418" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    case 'oxyz-space':
      return `
        <line x1="380" y1="265" x2="210" y2="375" stroke="#ef4444" stroke-width="4"/>
        <line x1="380" y1="265" x2="610" y2="265" stroke="#10b981" stroke-width="4"/>
        <line x1="380" y1="265" x2="380" y2="85" stroke="#3b82f6" stroke-width="4"/>
        <circle cx="485" cy="185" r="78" fill="${pal.primary}" fill-opacity="0.14" stroke="${pal.primary}" stroke-width="3.5"/>
        <text x="195" y="385" font-size="22" font-weight="800" fill="#ef4444">x</text>
        <text x="622" y="272" font-size="22" font-weight="800" fill="#10b981">y</text>
        <text x="380" y="72" text-anchor="middle" font-size="22" font-weight="800" fill="#3b82f6">z</text>
        <text x="400" y="430" text-anchor="middle" font-size="20" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    case 'bayes-tree':
      return `
        <circle cx="170" cy="225" r="24" fill="${pal.primary}"/>
        <line x1="194" y1="225" x2="365" y2="145" stroke="#334155" stroke-width="3.5"/>
        <line x1="194" y1="225" x2="365" y2="305" stroke="#334155" stroke-width="3.5"/>
        <line x1="405" y1="145" x2="590" y2="105" stroke="#10b981" stroke-width="3.5"/>
        <line x1="405" y1="145" x2="590" y2="185" stroke="#ef4444" stroke-width="3.5"/>
        <line x1="405" y1="305" x2="590" y2="265" stroke="#10b981" stroke-width="3.5"/>
        <line x1="405" y1="305" x2="590" y2="345" stroke="#ef4444" stroke-width="3.5"/>
        <circle cx="385" cy="145" r="20" fill="${pal.secondary}"/>
        <circle cx="385" cy="305" r="20" fill="${pal.accent}"/>
        <text x="400" y="420" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    default:
      return `<text x="400" y="250" text-anchor="middle" font-size="28" font-weight="800" fill="${pal.primary}">${label(item.title)}</text>`;
  }
}

export function renderVisualSvgMarkup(item: VisualIllustrationItem, hideLabels = false): string {
  const pal = getPalette(item.grade);
  const body = buildPresetBodyMarkup(item, hideLabels);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${item.width} ${item.height}" width="${item.width}" height="${item.height}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif"><rect width="100%" height="100%" fill="${pal.bg}"/><rect x="18" y="18" width="${item.width - 36}" height="${item.height - 36}" rx="18" fill="#ffffff" fill-opacity="0.72" stroke="${pal.secondary}" stroke-opacity="0.35" stroke-width="2"/>${body}</svg>`;
}

export function VisualSvgArt({
  item,
  hideLabels = false,
  className = 'w-full h-full rounded-lg',
}: {
  item: VisualIllustrationItem;
  hideLabels?: boolean;
  className?: string;
}) {
  const pal = getPalette(item.grade);
  const body = buildPresetBodyMarkup(item, hideLabels);
  return (
    <svg
      viewBox={`0 0 ${item.width} ${item.height}`}
      role="img"
      aria-label={item.alt}
      className={className}
    >
      <rect width={item.width} height={item.height} fill={pal.bg} />
      <rect
        x={18}
        y={18}
        width={item.width - 36}
        height={item.height - 36}
        rx={18}
        fill="#ffffff"
        fillOpacity={0.72}
        stroke={pal.secondary}
        strokeOpacity={0.35}
        strokeWidth={2}
      />
      <g dangerouslySetInnerHTML={{ __html: body }} />
    </svg>
  );
}
