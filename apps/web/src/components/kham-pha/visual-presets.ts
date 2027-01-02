import type { VisualIllustrationItem } from '../../lib/kham-pha/schema';

export interface GradePalette {
  bg: string;
  primary: string;
  secondary: string;
  accent: string;
}

export const SUPPORTED_VISUAL_PRESETS = [
  // 21 original presets
  'number-bonds',
  'number-line',
  'place-value',
  'shapes-2d-3d',
  'ruler-clock',
  'multiplication-array',
  'area-grid',
  'fraction-bars',
  'angle-protractor',
  'chart-motion',
  'sieve-eratosthenes',
  'number-sets',
  'identity-squares',
  'thales-triangle',
  'circle-angles',
  'parabola-graph',
  'conic-sections',
  'trig-circle',
  'calculus-graph',
  'oxyz-space',
  'bayes-tree',
  // 27 specialized presets (Phase 2)
  'ten-frame',
  'division-groups',
  'unit-conversion',
  'pictograph-prob',
  'multiplication-table',
  'clock-minutes',
  'bar-model-sum-diff',
  'parallel-quads',
  'box-net-3d',
  'pie-chart-percent',
  'motion-two-cars',
  'symmetry-axis',
  'parallel-angles',
  'polynomial-anatomy',
  'quadrilateral-tree',
  'pyramid-net',
  'linear-systems',
  'right-triangle-trig',
  'solids-cylinder-cone-sphere',
  'half-plane-venn',
  'vector-parallelogram',
  'pascal-triangle',
  'exp-log-symmetry',
  'secant-tangent',
  'euler-graph',
  'solid-revolution',
  'compound-interest',
] as const;

export type VisualPresetKey = (typeof SUPPORTED_VISUAL_PRESETS)[number];

export function escapeXml(value: string): string {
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

export function getPalette(grade: number): GradePalette {
  if (grade <= 5) {
    return { bg: '#ecfdf5', primary: '#0f766e', secondary: '#14b8a6', accent: '#f59e0b' };
  }
  if (grade <= 9) {
    return { bg: '#eff6ff', primary: '#1d4ed8', secondary: '#3b82f6', accent: '#ef4444' };
  }
  return { bg: '#f5f3ff', primary: '#6d28d9', secondary: '#8b5cf6', accent: '#ec4899' };
}

export type VisualArtInput = Pick<
  VisualIllustrationItem,
  'grade' | 'title' | 'width' | 'height' | 'svgPreset' | 'svgParams'
>;

export function buildPresetBodyMarkup(item: VisualArtInput, hideLabels: boolean): string {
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

    case 'ten-frame': {
      const whole = Math.min(10, Math.max(0, Number(params.whole ?? 8)));
      const cellW = 88;
      const cellH = 88;
      const startX = 180;
      const startY = 120;
      let cells = '';
      for (let i = 0; i < 10; i += 1) {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const x = startX + col * cellW;
        const y = startY + row * cellH;
        const filled = i < whole;
        const isFirstRow = row === 0;
        cells += `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="${isFirstRow ? '#f0fdfa' : '#ffffff'}" stroke="${pal.primary}" stroke-width="3"/>`;
        if (filled) {
          cells += `<circle cx="${x + cellW / 2}" cy="${y + cellH / 2}" r="26" fill="${isFirstRow ? pal.primary : pal.accent}"/>`;
        } else {
          cells += `<circle cx="${x + cellW / 2}" cy="${y + cellH / 2}" r="20" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5 5"/>`;
        }
      }
      return `
        ${cells}
        <text x="150" y="172" text-anchor="end" font-size="20" font-weight="800" fill="${pal.primary}">${label('5')}</text>
        <text x="150" y="260" text-anchor="end" font-size="20" font-weight="800" fill="${pal.accent}">${label(String(Math.max(0, whole - 5)))}</text>
        <rect x="200" y="330" width="400" height="58" rx="14" fill="${pal.bg}" stroke="${pal.secondary}" stroke-width="2.5"/>
        <text x="400" y="367" text-anchor="middle" font-size="24" font-weight="800" fill="${pal.primary}">${label(`${whole} + ${10 - whole} = 10`)}</text>
        <text x="400" y="432" text-anchor="middle" font-size="19" font-weight="700" fill="#334155">${label('Khung 10 ô · Nhìn mốc 5 để đếm nhanh')}</text>`;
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

    case 'clock-minutes': {
      const cx = 400;
      const cy = 225;
      const r = 135;
      const ticks = Array.from({ length: 60 }, (_, i) => {
        const ang = ((i * 6 - 90) * Math.PI) / 180;
        const inner = i % 5 === 0 ? r - 18 : r - 9;
        return `<line x1="${cx + Math.cos(ang) * inner}" y1="${cy + Math.sin(ang) * inner}" x2="${cx + Math.cos(ang) * r}" y2="${cy + Math.sin(ang) * r}" stroke="${i % 5 === 0 ? '#0f172a' : '#94a3b8'}" stroke-width="${i % 5 === 0 ? 3.5 : 1.5}"/>`;
      }).join('');
      const nums = Array.from({ length: 12 }, (_, i) => {
        const n = i === 0 ? 12 : i;
        const ang = ((i * 30 - 90) * Math.PI) / 180;
        return `<text x="${cx + Math.cos(ang) * (r - 36)}" y="${cy + Math.sin(ang) * (r - 36) + 7}" text-anchor="middle" font-size="18" font-weight="800" fill="#0f172a">${n}</text>`;
      }).join('');
      return `
        <path d="M ${cx} ${cy - r - 12} A ${r + 12} ${r + 12} 0 0 1 ${cx} ${cy + r + 12}" fill="none" stroke="${pal.secondary}" stroke-width="10" stroke-opacity="0.35"/>
        <path d="M ${cx} ${cy + r + 12} A ${r + 12} ${r + 12} 0 0 1 ${cx} ${cy - r - 12}" fill="none" stroke="${pal.accent}" stroke-width="10" stroke-opacity="0.35"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" stroke="${pal.primary}" stroke-width="5"/>
        ${ticks}${nums}
        <line x1="${cx}" y1="${cy}" x2="${cx + 58}" y2="${cy - 30}" stroke="#0f172a" stroke-width="7" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${cx - 65}" y2="${cy - 72}" stroke="${pal.accent}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="${cx}" cy="${cy}" r="7" fill="${pal.primary}"/>
        <text x="645" y="185" text-anchor="middle" font-size="18" font-weight="800" fill="${pal.primary}">${label('Giờ hơn (+)')}</text>
        <text x="155" y="185" text-anchor="middle" font-size="18" font-weight="800" fill="#b45309">${label('Giờ kém (−)')}</text>
        <text x="400" y="432" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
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

    case 'multiplication-table': {
      const size = 9;
      const cell = 36;
      const sx = 238;
      const sy = 62;
      let grid = '';
      for (let r = 0; r <= size; r += 1) {
        for (let c = 0; c <= size; c += 1) {
          const x = sx + c * cell;
          const y = sy + r * cell;
          const isHeader = r === 0 || c === 0;
          const isDiag = r === c && r > 0;
          const val = r === 0 && c === 0 ? '×' : r === 0 ? c : c === 0 ? r : r * c;
          grid += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${isHeader ? pal.primary : isDiag ? '#fef08a' : (r + c) % 2 === 0 ? pal.bg : '#ffffff'}" stroke="#cbd5e1" stroke-width="1"/>`;
          if (!hideLabels || isHeader) {
            grid += `<text x="${x + cell / 2}" y="${y + 23}" text-anchor="middle" font-size="14" font-weight="${isHeader || isDiag ? '800' : '600'}" fill="${isHeader ? '#ffffff' : '#0f172a'}">${val}</text>`;
          }
        }
      }
      return `${grid}<text x="400" y="452" text-anchor="middle" font-size="20" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    case 'division-groups': {
      const groups = [0, 1, 2];
      let svg = '';
      groups.forEach((g) => {
        const cx = 175 + g * 165;
        svg += `<rect x="${cx - 64}" y="110" width="128" height="190" rx="18" fill="${pal.bg}" stroke="${pal.primary}" stroke-width="3" stroke-dasharray="7 4"/>`;
        for (let k = 0; k < 4; k += 1) {
          const ox = cx + (k % 2 === 0 ? -24 : 24);
          const oy = 170 + Math.floor(k / 2) * 56;
          svg += `<circle cx="${ox}" cy="${oy}" r="18" fill="${pal.primary}"/>`;
        }
        svg += `<text x="${cx}" y="280" text-anchor="middle" font-size="17" font-weight="700" fill="${pal.primary}">${label('Nhóm ' + (g + 1))}</text>`;
      });
      svg += `<rect x="615" y="150" width="108" height="130" rx="16" fill="#fef3c7" stroke="${pal.accent}" stroke-width="3"/>`;
      svg += `<circle cx="650" cy="208" r="16" fill="${pal.accent}"/><circle cx="690" cy="208" r="16" fill="${pal.accent}"/>`;
      svg += `<text x="669" y="260" text-anchor="middle" font-size="17" font-weight="800" fill="#b45309">${label('Dư 2')}</text>`;
      svg += `<text x="400" y="380" text-anchor="middle" font-size="24" font-weight="800" fill="#1e293b">${label('14 : 3 = 4 (dư 2) · Số dư < Số chia')}</text>`;
      svg += `<text x="400" y="420" text-anchor="middle" font-size="18" font-weight="600" fill="#475569">${label(caption)}</text>`;
      return svg;
    }

    case 'unit-conversion': {
      const units = ['mm', 'cm', 'dm', 'm', 'dam', 'hm', 'km'];
      let stairs = '';
      units.forEach((u, i) => {
        const x = 80 + i * 92;
        const y = 320 - i * 32;
        stairs += `<rect x="${x}" y="${y}" width="84" height="44" rx="10" fill="${i % 2 === 0 ? pal.primary : pal.secondary}"/>`;
        stairs += `<text x="${x + 42}" y="${y + 29}" text-anchor="middle" font-size="20" font-weight="800" fill="#ffffff">${label(u)}</text>`;
        if (i < units.length - 1) {
          stairs += `<text x="${x + 88}" y="${y - 4}" text-anchor="middle" font-size="13" font-weight="700" fill="${pal.accent}">${label('×10')}</text>`;
        }
      });
      return `
        ${stairs}
        <path d="M 130 140 L 340 140" stroke="${pal.accent}" stroke-width="4" stroke-dasharray="6 4"/>
        <text x="235" y="128" text-anchor="middle" font-size="17" font-weight="800" fill="#b45309">${label('Xuống bậc: ×10 · Lên bậc: :10')}</text>
        <text x="400" y="420" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    case 'pictograph-prob': {
      const rows = [
        { name: 'Chắc chắn', color: '#059669', bg: '#dcfce7', dots: 4 },
        { name: 'Có thể', color: '#d97706', bg: '#fef3c7', dots: 2 },
        { name: 'Không thể', color: '#dc2626', bg: '#fee2e2', dots: 0 },
      ];
      const svgRows = rows
        .map((r, i) => {
          const y = 95 + i * 95;
          const icons = Array.from(
            { length: 4 },
            (_, k) =>
              `<circle cx="${350 + k * 78}" cy="${y + 34}" r="22" fill="${k < r.dots ? r.color : '#e2e8f0'}" opacity="${k < r.dots ? '0.9' : '0.6'}"/>`,
          ).join('');
          return `<rect x="85" y="${y}" width="630" height="68" rx="14" fill="${r.bg}" stroke="${r.color}" stroke-width="2.5"/><text x="115" y="${y + 41}" font-size="21" font-weight="800" fill="${r.color}">${label(r.name)}</text>${icons}`;
        })
        .join('');
      return `${svgRows}<text x="400" y="425" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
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

    case 'bar-model-sum-diff': {
      return `
        <text x="105" y="138" font-size="20" font-weight="800" fill="${pal.primary}">${label('Số lớn')}</text>
        <rect x="200" y="105" width="300" height="52" rx="10" fill="${pal.primary}"/>
        <rect x="504" y="105" width="140" height="52" rx="10" fill="${pal.accent}"/>
        <text x="574" y="138" text-anchor="middle" font-size="18" font-weight="800" fill="#ffffff">${label('Hiệu')}</text>

        <text x="105" y="228" font-size="20" font-weight="800" fill="${pal.secondary}">${label('Số bé')}</text>
        <rect x="200" y="195" width="300" height="52" rx="10" fill="${pal.secondary}"/>

        <line x1="420" y1="88" x2="420" y2="275" stroke="#dc2626" stroke-width="3.5" stroke-dasharray="8 6"/>
        <text x="420" y="298" text-anchor="middle" font-size="16" font-weight="800" fill="#dc2626">${label('Mức trung bình cộng')}</text>

        <rect x="130" y="330" width="540" height="62" rx="14" fill="${pal.bg}" stroke="${pal.primary}" stroke-width="2"/>
        <text x="400" y="369" text-anchor="middle" font-size="20" font-weight="800" fill="${pal.primary}">${label('Số lớn = (Tổng + Hiệu) : 2  ·  Số bé = (Tổng − Hiệu) : 2')}</text>
        <text x="400" y="432" text-anchor="middle" font-size="18" font-weight="700" fill="#334155">${label(caption)}</text>`;
    }

    case 'parallel-quads': {
      return `
        <line x1="85" y1="130" x2="295" y2="130" stroke="${pal.primary}" stroke-width="5"/>
        <line x1="85" y1="190" x2="295" y2="190" stroke="${pal.primary}" stroke-width="5"/>
        <line x1="190" y1="95" x2="190" y2="255" stroke="${pal.accent}" stroke-width="4"/>
        <rect x="190" y="130" width="18" height="18" fill="none" stroke="${pal.accent}" stroke-width="3"/>
        <text x="190" y="288" text-anchor="middle" font-size="18" font-weight="800" fill="#1e293b">${label('Song song & Vuông góc')}</text>

        <polygon points="390,115 545,115 505,245 350,245" fill="${pal.secondary}" fill-opacity="0.22" stroke="${pal.primary}" stroke-width="4"/>
        <text x="448" y="288" text-anchor="middle" font-size="18" font-weight="800" fill="${pal.primary}">${label('Hình bình hành')}</text>

        <polygon points="650,95 725,180 650,265 575,180" fill="${pal.accent}" fill-opacity="0.2" stroke="${pal.accent}" stroke-width="4"/>
        <line x1="650" y1="95" x2="650" y2="265" stroke="${pal.accent}" stroke-width="2" stroke-dasharray="5 4"/>
        <line x1="575" y1="180" x2="725" y2="180" stroke="${pal.accent}" stroke-width="2" stroke-dasharray="5 4"/>
        <text x="650" y="298" text-anchor="middle" font-size="18" font-weight="800" fill="#b45309">${label('Hình thoi (chéo ⊥)')}</text>
        <text x="400" y="405" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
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

    case 'pie-chart-percent': {
      if (params.mode === 'grid100') {
        const pct = Math.min(100, Math.max(0, Number(params.percent ?? 35)));
        const cell = 24;
        const sx = 120;
        const sy = 95;
        let grid = '';
        for (let i = 0; i < 100; i += 1) {
          const r = Math.floor(i / 10);
          const c = i % 10;
          grid += `<rect x="${sx + c * cell}" y="${sy + r * cell}" width="${cell - 2}" height="${cell - 2}" rx="3" fill="${i < pct ? pal.primary : '#e2e8f0'}"/>`;
        }
        return `
          ${grid}
          <circle cx="570" cy="215" r="105" fill="#ffffff" stroke="${pal.primary}" stroke-width="4"/>
          <circle cx="570" cy="215" r="78" fill="none" stroke="${pal.accent}" stroke-width="24" stroke-dasharray="172 318" transform="rotate(-90 570 215)"/>
          <text x="570" y="224" text-anchor="middle" font-size="28" font-weight="800" fill="${pal.primary}">${label(`${pct}%`)}</text>
          <text x="400" y="410" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
      }
      const cx = 310;
      const cy = 225;
      return `
        <circle cx="${cx}" cy="${cy}" r="128" fill="#e2e8f0" stroke="#ffffff" stroke-width="4"/>
        <path d="M ${cx} ${cy} L ${cx} ${cy - 128} A 128 128 0 0 1 ${cx + 122} ${cy + 40} Z" fill="${pal.primary}"/>
        <path d="M ${cx} ${cy} L ${cx + 122} ${cy + 40} A 128 128 0 0 1 ${cx - 88} ${cy + 93} Z" fill="${pal.secondary}"/>
        <path d="M ${cx} ${cy} L ${cx - 88} ${cy + 93} A 128 128 0 0 1 ${cx} ${cy - 128} Z" fill="${pal.accent}"/>
        <rect x="495" y="128" width="24" height="24" rx="5" fill="${pal.primary}"/>
        <text x="532" y="147" font-size="20" font-weight="700" fill="#0f172a">${label('Nhóm A · 40%')}</text>
        <rect x="495" y="188" width="24" height="24" rx="5" fill="${pal.secondary}"/>
        <text x="532" y="207" font-size="20" font-weight="700" fill="#0f172a">${label('Nhóm B · 35%')}</text>
        <rect x="495" y="248" width="24" height="24" rx="5" fill="${pal.accent}"/>
        <text x="532" y="267" font-size="20" font-weight="700" fill="#0f172a">${label('Nhóm C · 25%')}</text>
        <text x="400" y="420" text-anchor="middle" font-size="22" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    case 'box-net-3d': {
      return `
        <g stroke="${pal.primary}" stroke-width="3">
          <rect x="260" y="80" width="110" height="75" fill="${pal.secondary}" fill-opacity="0.28"/>
          <rect x="150" y="155" width="110" height="90" fill="${pal.accent}" fill-opacity="0.28"/>
          <rect x="260" y="155" width="110" height="90" fill="${pal.primary}" fill-opacity="0.22"/>
          <rect x="370" y="155" width="110" height="90" fill="${pal.accent}" fill-opacity="0.28"/>
          <rect x="480" y="155" width="110" height="90" fill="${pal.primary}" fill-opacity="0.22"/>
          <rect x="260" y="245" width="110" height="75" fill="${pal.secondary}" fill-opacity="0.28"/>
        </g>
        <text x="315" y="124" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${label('Mặt trên')}</text>
        <text x="315" y="206" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${label('Mặt trước')}</text>
        <text x="205" y="206" text-anchor="middle" font-size="16" font-weight="800" fill="#b45309">${label('Trái')}</text>
        <text x="425" y="206" text-anchor="middle" font-size="16" font-weight="800" fill="#b45309">${label('Phải')}</text>
        <text x="535" y="206" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${label('Mặt sau')}</text>
        <text x="315" y="290" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${label('Mặt đáy')}</text>
        <rect x="160" y="352" width="480" height="58" rx="12" fill="${pal.bg}" stroke="${pal.secondary}" stroke-width="2"/>
        <text x="400" y="388" text-anchor="middle" font-size="20" font-weight="800" fill="${pal.primary}">${label('6 mặt khai triển · V = a × b × c')}</text>`;
    }

    case 'motion-two-cars': {
      return `
        <line x1="80" y1="255" x2="720" y2="255" stroke="#334155" stroke-width="8" stroke-linecap="round"/>
        <line x1="80" y1="255" x2="720" y2="255" stroke="#f8fafc" stroke-width="2" stroke-dasharray="14 12"/>
        <rect x="115" y="190" width="96" height="48" rx="12" fill="${pal.primary}"/>
        <circle cx="138" cy="240" r="11" fill="#0f172a"/><circle cx="188" cy="240" r="11" fill="#0f172a"/>
        <line x1="220" y1="212" x2="345" y2="212" stroke="${pal.primary}" stroke-width="5"/>
        <polygon points="345,200 368,212 345,224" fill="${pal.primary}"/>
        <text x="285" y="194" text-anchor="middle" font-size="20" font-weight="800" fill="${pal.primary}">${label('v₁')}</text>

        <rect x="590" y="190" width="96" height="48" rx="12" fill="${pal.accent}"/>
        <circle cx="613" cy="240" r="11" fill="#0f172a"/><circle cx="663" cy="240" r="11" fill="#0f172a"/>
        <line x1="580" y1="212" x2="455" y2="212" stroke="${pal.accent}" stroke-width="5"/>
        <polygon points="455,200 432,212 455,224" fill="${pal.accent}"/>
        <text x="515" y="194" text-anchor="middle" font-size="20" font-weight="800" fill="#b45309">${label('v₂')}</text>

        <line x1="400" y1="150" x2="400" y2="275" stroke="#dc2626" stroke-width="3" stroke-dasharray="6 5"/>
        <text x="400" y="138" text-anchor="middle" font-size="18" font-weight="800" fill="#dc2626">${label('Điểm gặp nhau')}</text>
        <text x="400" y="340" text-anchor="middle" font-size="23" font-weight="800" fill="#1e293b">${label('s = v × t  ·  t_gặp = S / (v₁ + v₂)')}</text>
        <text x="400" y="395" text-anchor="middle" font-size="18" font-weight="600" fill="#475569">${label(caption)}</text>`;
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

    case 'symmetry-axis': {
      return `
        <path d="M 270 115 C 145 75, 110 190, 210 230 C 130 270, 170 360, 270 305 Z" fill="${pal.primary}" fill-opacity="0.28" stroke="${pal.primary}" stroke-width="3.5"/>
        <path d="M 270 115 C 395 75, 430 190, 330 230 C 410 270, 370 360, 270 305 Z" fill="${pal.secondary}" fill-opacity="0.28" stroke="${pal.secondary}" stroke-width="3.5"/>
        <line x1="270" y1="68" x2="270" y2="352" stroke="${pal.accent}" stroke-width="4" stroke-dasharray="9 6"/>
        <text x="270" y="382" text-anchor="middle" font-size="18" font-weight="800" fill="#dc2626">${label('Trục đối xứng d')}</text>

        <rect x="520" y="135" width="160" height="160" rx="14" transform="rotate(45 600 215)" fill="${pal.primary}" fill-opacity="0.16" stroke="${pal.primary}" stroke-width="3.5"/>
        <circle cx="600" cy="215" r="10" fill="${pal.accent}"/>
        <text x="600" y="382" text-anchor="middle" font-size="18" font-weight="800" fill="${pal.primary}">${label('Tâm đối xứng O')}</text>
        <text x="400" y="438" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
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

    case 'parallel-angles': {
      return `
        <line x1="120" y1="150" x2="680" y2="150" stroke="${pal.primary}" stroke-width="5"/>
        <line x1="120" y1="295" x2="680" y2="295" stroke="${pal.primary}" stroke-width="5"/>
        <line x1="255" y1="75" x2="545" y2="375" stroke="#0f172a" stroke-width="4.5"/>
        <path d="M 328 150 A 38 38 0 0 1 355 177" fill="none" stroke="${pal.accent}" stroke-width="6"/>
        <path d="M 468 295 A 38 38 0 0 1 441 268" fill="none" stroke="${pal.accent}" stroke-width="6"/>
        <path d="M 328 150 A 38 38 0 0 0 302 123" fill="none" stroke="#059669" stroke-width="6"/>
        <path d="M 468 295 A 38 38 0 0 0 494 322" fill="none" stroke="#059669" stroke-width="6"/>
        <text x="145" y="138" font-size="20" font-weight="800" fill="${pal.primary}">${label('a')}</text>
        <text x="145" y="283" font-size="20" font-weight="800" fill="${pal.primary}">${label('b (a ∥ b)')}</text>
        <text x="560" y="375" font-size="20" font-weight="800" fill="#0f172a">${label('c')}</text>
        <text x="385" y="190" font-size="17" font-weight="800" fill="${pal.accent}">${label('So le trong (=)')}</text>
        <text x="520" y="275" font-size="17" font-weight="800" fill="#059669">${label('Đồng vị (=)')}</text>
        <text x="400" y="432" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    case 'polynomial-anatomy': {
      return `
        <rect x="95" y="125" width="610" height="125" rx="20" fill="${pal.bg}" stroke="${pal.primary}" stroke-width="3"/>
        <text x="400" y="205" text-anchor="middle" font-size="44" font-weight="800" fill="#0f172a">P(x) = <tspan fill="${pal.accent}">3</tspan>x<tspan font-size="26" dy="-22" fill="${pal.primary}">4</tspan><tspan dy="22"> − 2x² + </tspan><tspan fill="#059669">5</tspan></text>
        <line x1="322" y1="220" x2="210" y2="310" stroke="${pal.accent}" stroke-width="3"/>
        <text x="200" y="340" text-anchor="middle" font-size="19" font-weight="800" fill="${pal.accent}">${label('Hệ số cao nhất: 3')}</text>
        <line x1="365" y1="145" x2="400" y2="85" stroke="${pal.primary}" stroke-width="3"/>
        <text x="400" y="72" text-anchor="middle" font-size="19" font-weight="800" fill="${pal.primary}">${label('Bậc đa thức: 4')}</text>
        <line x1="560" y1="220" x2="600" y2="310" stroke="#059669" stroke-width="3"/>
        <text x="600" y="340" text-anchor="middle" font-size="19" font-weight="800" fill="#059669">${label('Hệ số tự do: 5')}</text>
        <text x="400" y="425" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label('Nghiệm x₀: P(x₀) = 0')}</text>`;
    }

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

    case 'quadrilateral-tree': {
      return `
        <g stroke="#334155" stroke-width="3" fill="none">
          <line x1="400" y1="106" x2="400" y2="146"/>
          <line x1="400" y1="196" x2="400" y2="232"/>
          <line x1="400" y1="282" x2="250" y2="320"/>
          <line x1="400" y1="282" x2="550" y2="320"/>
          <line x1="250" y1="370" x2="400" y2="404"/>
          <line x1="550" y1="370" x2="400" y2="404"/>
        </g>
        <rect x="305" y="60" width="190" height="46" rx="12" fill="${pal.bg}" stroke="${pal.primary}" stroke-width="3"/>
        <text x="400" y="90" text-anchor="middle" font-size="19" font-weight="800" fill="${pal.primary}">${label('Tứ giác')}</text>
        <rect x="295" y="146" width="210" height="50" rx="12" fill="${pal.bg}" stroke="${pal.primary}" stroke-width="3"/>
        <text x="400" y="178" text-anchor="middle" font-size="19" font-weight="800" fill="${pal.primary}">${label('Hình thang')}</text>
        <rect x="275" y="232" width="250" height="50" rx="12" fill="${pal.secondary}" fill-opacity="0.22" stroke="${pal.primary}" stroke-width="3"/>
        <text x="400" y="264" text-anchor="middle" font-size="19" font-weight="800" fill="${pal.primary}">${label('Hình bình hành')}</text>
        <rect x="145" y="320" width="210" height="50" rx="12" fill="#dbeafe" stroke="#1d4ed8" stroke-width="3"/>
        <text x="250" y="352" text-anchor="middle" font-size="19" font-weight="800" fill="#1e3a8a">${label('Hình chữ nhật')}</text>
        <rect x="445" y="320" width="210" height="50" rx="12" fill="#fef3c7" stroke="#d97706" stroke-width="3"/>
        <text x="550" y="352" text-anchor="middle" font-size="19" font-weight="800" fill="#b45309">${label('Hình thoi')}</text>
        <rect x="295" y="400" width="210" height="50" rx="12" fill="${pal.accent}"/>
        <text x="400" y="432" text-anchor="middle" font-size="20" font-weight="800" fill="#ffffff">${label('Hình vuông')}</text>`;
    }

    case 'pyramid-net': {
      return `
        <rect x="330" y="175" width="140" height="140" fill="${pal.primary}" fill-opacity="0.22" stroke="${pal.primary}" stroke-width="3.5"/>
        <polygon points="330,175 470,175 400,65" fill="${pal.secondary}" fill-opacity="0.28" stroke="${pal.primary}" stroke-width="3"/>
        <polygon points="330,315 470,315 400,425" fill="${pal.secondary}" fill-opacity="0.28" stroke="${pal.primary}" stroke-width="3"/>
        <polygon points="330,175 330,315 215,245" fill="${pal.accent}" fill-opacity="0.24" stroke="${pal.accent}" stroke-width="3"/>
        <polygon points="470,175 470,315 585,245" fill="${pal.accent}" fill-opacity="0.24" stroke="${pal.accent}" stroke-width="3"/>
        <text x="400" y="252" text-anchor="middle" font-size="19" font-weight="800" fill="${pal.primary}">${label('Mặt đáy')}</text>
        <text x="400" y="142" text-anchor="middle" font-size="16" font-weight="700" fill="#0f172a">${label('Mặt bên')}</text>
        <text x="400" y="460" text-anchor="middle" font-size="20" font-weight="800" fill="#1e293b">${label('Hình chóp tứ giác đều · V = ⅓ S_đáy · h')}</text>`;
    }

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

    case 'linear-systems': {
      const panels = [
        {
          x: 65,
          title: 'Cắt nhau (1 nghiệm)',
          lineA: 'M 85 280 L 245 120',
          lineB: 'M 85 130 L 245 270',
          dot: [165, 198],
        },
        {
          x: 305,
          title: 'Song song (Vô nghiệm)',
          lineA: 'M 325 270 L 485 140',
          lineB: 'M 325 220 L 485 90',
          dot: null,
        },
        {
          x: 545,
          title: 'Trùng nhau (Vô số)',
          lineA: 'M 565 275 L 725 120',
          lineB: 'M 565 275 L 725 120',
          dot: null,
        },
      ];
      return (
        panels
          .map(
            (p, idx) => `
        <rect x="${p.x}" y="80" width="200" height="230" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="2.5"/>
        <path d="${p.lineA}" stroke="${pal.primary}" stroke-width="4.5" fill="none"/>
        <path d="${p.lineB}" stroke="${pal.accent}" stroke-width="${idx === 2 ? '3' : '4.5'}" stroke-dasharray="${idx === 2 ? '8 6' : 'none'}" fill="none"/>
        ${p.dot ? `<circle cx="${p.dot[0]}" cy="${p.dot[1]}" r="8" fill="#059669"/>` : ''}
        <text x="${p.x + 100}" y="346" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${label(p.title)}</text>`,
          )
          .join('') +
        `<text x="400" y="420" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`
      );
    }

    case 'right-triangle-trig': {
      return `
        <polygon points="150,320 470,320 470,110" fill="${pal.primary}" fill-opacity="0.12" stroke="${pal.primary}" stroke-width="4.5"/>
        <rect x="442" y="292" width="28" height="28" fill="none" stroke="${pal.accent}" stroke-width="3.5"/>
        <path d="M 215 320 A 65 65 0 0 0 202 284" fill="none" stroke="#059669" stroke-width="4.5"/>
        <text x="228" y="298" font-size="20" font-weight="800" fill="#059669">${label('α')}</text>
        <text x="310" y="352" text-anchor="middle" font-size="20" font-weight="800" fill="${pal.primary}">${label('Cạnh kề')}</text>
        <text x="492" y="220" font-size="20" font-weight="800" fill="${pal.accent}">${label('Đối')}</text>
        <text x="270" y="195" font-size="20" font-weight="800" fill="#0f172a">${label('Huyền')}</text>
        <rect x="550" y="115" width="185" height="205" rx="14" fill="${pal.bg}" stroke="${pal.secondary}" stroke-width="2.5"/>
        <text x="642" y="160" text-anchor="middle" font-size="18" font-weight="800" fill="${pal.primary}">${label('sin α = Đối / Huyền')}</text>
        <text x="642" y="205" text-anchor="middle" font-size="18" font-weight="800" fill="${pal.primary}">${label('cos α = Kề / Huyền')}</text>
        <text x="642" y="250" text-anchor="middle" font-size="18" font-weight="800" fill="${pal.accent}">${label('tan α = Đối / Kề')}</text>
        <text x="642" y="295" text-anchor="middle" font-size="18" font-weight="800" fill="#059669">${label('cot α = Kề / Đối')}</text>
        <text x="400" y="425" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    case 'solids-cylinder-cone-sphere': {
      return `
        <ellipse cx="180" cy="140" rx="68" ry="22" fill="${pal.secondary}" fill-opacity="0.3" stroke="${pal.primary}" stroke-width="3.5"/>
        <path d="M 112 140 L 112 290 A 68 22 0 0 0 248 290 L 248 140" fill="${pal.primary}" fill-opacity="0.16" stroke="${pal.primary}" stroke-width="3.5"/>
        <text x="180" y="348" text-anchor="middle" font-size="19" font-weight="800" fill="${pal.primary}">${label('Hình trụ (πr²h)')}</text>

        <polygon points="400,115 325,290 475,290" fill="${pal.accent}" fill-opacity="0.18" stroke="${pal.accent}" stroke-width="3.5"/>
        <ellipse cx="400" cy="290" rx="75" ry="22" fill="${pal.accent}" fill-opacity="0.24" stroke="${pal.accent}" stroke-width="3.5"/>
        <text x="400" y="348" text-anchor="middle" font-size="19" font-weight="800" fill="#b45309">${label('Hình nón (⅓πr²h)')}</text>

        <circle cx="620" cy="215" r="82" fill="${pal.secondary}" fill-opacity="0.18" stroke="${pal.primary}" stroke-width="3.5"/>
        <ellipse cx="620" cy="215" rx="82" ry="26" fill="none" stroke="${pal.primary}" stroke-width="2.5" stroke-dasharray="6 5"/>
        <text x="620" y="348" text-anchor="middle" font-size="19" font-weight="800" fill="${pal.primary}">${label('Hình cầu (⁴⁄₃πR³)')}</text>
        <text x="400" y="425" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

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

    case 'half-plane-venn': {
      return `
        <circle cx="195" cy="220" r="88" fill="${pal.primary}" fill-opacity="0.2" stroke="${pal.primary}" stroke-width="3.5"/>
        <circle cx="285" cy="220" r="88" fill="${pal.accent}" fill-opacity="0.2" stroke="${pal.accent}" stroke-width="3.5"/>
        <text x="160" y="226" text-anchor="middle" font-size="22" font-weight="800" fill="${pal.primary}">${label('A')}</text>
        <text x="240" y="226" text-anchor="middle" font-size="18" font-weight="800" fill="#0f172a">${label('A∩B')}</text>
        <text x="320" y="226" text-anchor="middle" font-size="22" font-weight="800" fill="${pal.accent}">${label('B')}</text>
        <text x="240" y="346" text-anchor="middle" font-size="18" font-weight="800" fill="#1e293b">${label('Biểu đồ Ven')}</text>

        <rect x="445" y="100" width="270" height="230" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <polygon points="445,100 680,100 445,305" fill="${pal.secondary}" fill-opacity="0.28"/>
        <line x1="445" y1="305" x2="680" y2="100" stroke="${pal.primary}" stroke-width="4"/>
        <text x="530" y="168" font-size="17" font-weight="800" fill="${pal.primary}">${label('Miền nghiệm')}</text>
        <text x="580" y="346" text-anchor="middle" font-size="18" font-weight="800" fill="#1e293b">${label('ax + by ≤ c')}</text>
        <text x="400" y="425" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    case 'vector-parallelogram': {
      return `
        <polygon points="180,310 470,310 610,145 320,145" fill="${pal.primary}" fill-opacity="0.09" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="7 5"/>
        <line x1="180" y1="310" x2="470" y2="310" stroke="${pal.primary}" stroke-width="5"/>
        <polygon points="470,298 492,310 470,322" fill="${pal.primary}"/>
        <line x1="180" y1="310" x2="320" y2="145" stroke="${pal.secondary}" stroke-width="5"/>
        <polygon points="308,142 330,134 326,158" fill="${pal.secondary}"/>
        <line x1="180" y1="310" x2="610" y2="145" stroke="${pal.accent}" stroke-width="5"/>
        <polygon points="602,135 625,139 610,158" fill="${pal.accent}"/>
        <text x="330" y="344" font-size="22" font-weight="800" fill="${pal.primary}">${label('u⃗')}</text>
        <text x="225" y="218" font-size="22" font-weight="800" fill="${pal.secondary}">${label('v⃗')}</text>
        <text x="415" y="205" font-size="22" font-weight="800" fill="${pal.accent}">${label('u⃗ + v⃗')}</text>
        <text x="400" y="422" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    case 'pascal-triangle': {
      const rows = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]];
      const nodes = rows
        .map((row, r) =>
          row
            .map((val, c) => {
              const x = 400 + (c - (row.length - 1) / 2) * 86;
              const y = 92 + r * 66;
              return `<circle cx="${x}" cy="${y}" r="24" fill="${val > 1 ? pal.accent : pal.primary}" fill-opacity="${val > 1 ? '0.9' : '0.88'}"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="#ffffff">${label(String(val))}</text>`;
            })
            .join(''),
        )
        .join('');
      return `${nodes}<text x="400" y="438" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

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

    case 'exp-log-symmetry': {
      return `
        <line x1="150" y1="295" x2="650" y2="295" stroke="#64748b" stroke-width="2.5"/>
        <line x1="340" y1="70" x2="340" y2="395" stroke="#64748b" stroke-width="2.5"/>
        <line x1="210" y1="400" x2="565" y2="65" stroke="#94a3b8" stroke-width="3" stroke-dasharray="8 6"/>
        <path d="M 185 284 Q 340 278 465 88" fill="none" stroke="${pal.primary}" stroke-width="5"/>
        <path d="M 352 405 Q 375 245 585 170" fill="none" stroke="${pal.accent}" stroke-width="5"/>
        <text x="485" y="102" font-size="20" font-weight="800" fill="${pal.primary}">${label('y = aˣ')}</text>
        <text x="580" y="158" font-size="20" font-weight="800" fill="${pal.accent}">${label('y = logₐx')}</text>
        <text x="545" y="88" font-size="16" font-weight="700" fill="#64748b">${label('y = x')}</text>
        <text x="400" y="435" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    case 'secant-tangent': {
      return `
        <line x1="120" y1="335" x2="680" y2="335" stroke="#64748b" stroke-width="2.5"/>
        <line x1="165" y1="75" x2="165" y2="365" stroke="#64748b" stroke-width="2.5"/>
        <path d="M 190 315 Q 360 285 570 95" fill="none" stroke="${pal.primary}" stroke-width="5"/>
        <line x1="265" y1="322" x2="585" y2="125" stroke="${pal.secondary}" stroke-width="3.5" stroke-dasharray="7 5"/>
        <line x1="245" y1="292" x2="565" y2="175" stroke="${pal.accent}" stroke-width="4.5"/>
        <circle cx="380" cy="242" r="8" fill="${pal.accent}"/>
        <circle cx="510" cy="148" r="7" fill="${pal.secondary}"/>
        <text x="530" y="142" font-size="17" font-weight="800" fill="${pal.secondary}">${label('Cát tuyến')}</text>
        <text x="572" y="190" font-size="17" font-weight="800" fill="${pal.accent}">${label('Tiếp tuyến')}</text>
        <text x="400" y="425" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    case 'euler-graph': {
      const pts = [
        [200, 215, 'A'],
        [400, 110, 'B'],
        [400, 325, 'C'],
        [600, 215, 'D'],
      ] as const;
      return `
        <path d="M 200 215 Q 290 120 400 110" fill="none" stroke="${pal.primary}" stroke-width="4"/>
        <path d="M 200 215 Q 320 185 400 110" fill="none" stroke="${pal.secondary}" stroke-width="4"/>
        <line x1="200" y1="215" x2="400" y2="325" stroke="${pal.primary}" stroke-width="4"/>
        <line x1="400" y1="110" x2="400" y2="325" stroke="${pal.accent}" stroke-width="4"/>
        <line x1="400" y1="110" x2="600" y2="215" stroke="${pal.primary}" stroke-width="4"/>
        <line x1="400" y1="325" x2="600" y2="215" stroke="${pal.secondary}" stroke-width="4"/>
        ${pts.map(([x, y, name]) => `<circle cx="${x}" cy="${y}" r="24" fill="#ffffff" stroke="${pal.primary}" stroke-width="4"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="${pal.primary}">${label(name)}</text>`).join('')}
        <text x="400" y="425" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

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

    case 'solid-revolution': {
      return `
        <line x1="115" y1="225" x2="690" y2="225" stroke="#475569" stroke-width="3" stroke-dasharray="7 5"/>
        <path d="M 190 155 C 310 95, 450 285, 595 145 L 595 305 C 450 165, 310 355, 190 295 Z" fill="${pal.primary}" fill-opacity="0.16" stroke="${pal.primary}" stroke-width="3.5"/>
        <ellipse cx="365" cy="225" rx="22" ry="74" fill="${pal.accent}" fill-opacity="0.32" stroke="${pal.accent}" stroke-width="3"/>
        <ellipse cx="595" cy="225" rx="22" ry="80" fill="${pal.secondary}" fill-opacity="0.24" stroke="${pal.primary}" stroke-width="2.5"/>
        <text x="365" y="132" text-anchor="middle" font-size="18" font-weight="800" fill="${pal.accent}">${label('Mặt cắt S(x) = πf²(x)')}</text>
        <text x="400" y="418" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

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

    case 'compound-interest': {
      return `
        <line x1="120" y1="340" x2="680" y2="340" stroke="#475569" stroke-width="3"/>
        <line x1="120" y1="340" x2="120" y2="85" stroke="#475569" stroke-width="3"/>
        <line x1="120" y1="310" x2="645" y2="220" stroke="${pal.secondary}" stroke-width="4" stroke-dasharray="8 6"/>
        <path d="M 120 310 Q 410 290 645 95" fill="none" stroke="${pal.accent}" stroke-width="5"/>
        <circle cx="645" cy="95" r="8" fill="${pal.accent}"/>
        <text x="530" y="128" font-size="19" font-weight="800" fill="${pal.accent}">${label('Lãi kép P(1+r)ⁿ')}</text>
        <text x="530" y="255" font-size="19" font-weight="800" fill="${pal.secondary}">${label('Lãi đơn P(1+nr)')}</text>
        <text x="400" y="418" text-anchor="middle" font-size="21" font-weight="800" fill="#1e293b">${label(caption)}</text>`;
    }

    default:
      return `<text x="400" y="250" text-anchor="middle" font-size="28" font-weight="800" fill="${pal.primary}">${label(item.title)}</text>`;
  }
}
