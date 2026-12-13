import type { LearningQuestion, QuestionDifficulty } from '../service';
import {
  arithmeticGenerator,
  randomInt,
  shuffled,
  type GeneratorRng,
  type QuestionGenerator,
} from './types';

const thousands = (value: number) =>
  String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const fmtDec = (value: number) => {
  const text = Number(value.toFixed(6)).toString().replace('.', ',');
  const parts = text.split(',');
  const whole = parts[0] ?? '0';
  const frac = parts[1] ?? '';
  const wholeFmt = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return frac ? `${wholeFmt},${frac}` : wholeFmt;
};

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

function numeric(
  id: string,
  skillId: string,
  difficulty: QuestionDifficulty,
  prompt: string,
  answer: number,
  distractors: number[],
  explanation: string,
  rng: GeneratorRng,
): LearningQuestion {
  const values = [...new Set([String(answer), ...distractors.map(String)])];
  for (let pad = 1; values.length < 4 && pad < 100; pad += 1) {
    const candidate = String(answer + pad * 7 + 1);
    if (!values.includes(candidate)) values.push(candidate);
  }
  const options = shuffled(values, rng);
  return {
    id: `${id}-${Math.floor(rng() * 1_000_000)}`,
    skillId,
    prompt,
    options,
    correct: options.indexOf(String(answer)),
    explanation,
    questionType: 'mcq',
    difficulty,
    role: 'both',
  };
}

function decQ(
  id: string,
  skillId: string,
  difficulty: QuestionDifficulty,
  prompt: string,
  answer: number,
  distractors: number[],
  explanation: string,
  rng: GeneratorRng,
): LearningQuestion {
  const values = [...new Set([fmtDec(answer), ...distractors.map(fmtDec)])];
  for (let pad = 1; values.length < 4 && pad < 100; pad += 1) {
    const candidate = fmtDec(answer + pad * 0.37 + 0.1);
    if (!values.includes(candidate)) values.push(candidate);
  }
  const options = shuffled(values, rng);
  return {
    id: `${id}-${Math.floor(rng() * 1_000_000)}`,
    skillId,
    prompt,
    options,
    correct: options.indexOf(fmtDec(answer)),
    explanation,
    questionType: 'mcq',
    difficulty,
    role: 'both',
  };
}

function textQ(
  id: string,
  skillId: string,
  difficulty: QuestionDifficulty,
  prompt: string,
  answer: string,
  distractors: string[],
  explanation: string,
  rng: GeneratorRng,
): LearningQuestion {
  const values = [...new Set([answer, ...distractors].filter(Boolean))];
  const options = shuffled(values, rng);
  return {
    id: `${id}-${Math.floor(rng() * 1_000_000)}`,
    skillId,
    prompt,
    options,
    correct: options.indexOf(answer),
    explanation,
    questionType: 'mcq',
    difficulty,
    role: 'both',
  };
}

function fracQ(
  id: string,
  skillId: string,
  difficulty: QuestionDifficulty,
  prompt: string,
  n: number,
  d: number,
  explanation: string,
  rng: GeneratorRng,
): LearningQuestion {
  const g = gcd(n, d);
  const rn = n / g;
  const rd = d / g;
  const wrong: string[] = [];
  for (const [wn, wd] of [
    [rn + 1, rd],
    [rn, rd + 1],
    [rn + 1, rd + 1],
    [rd, rn],
  ] as Array<[number, number]>) {
    if (wn * rd === rn * wd) continue;
    const text = `$\\frac{${wn}}{${wd}}$`;
    if (!wrong.includes(text)) wrong.push(text);
    if (wrong.length === 3) break;
  }
  return textQ(id, skillId, difficulty, prompt, `$\\frac{${rn}}{${rd}}$`, wrong, explanation, rng);
}

function make(
  id: string,
  skillId: string,
  build: (difficulty: QuestionDifficulty, rng: GeneratorRng) => LearningQuestion,
): QuestionGenerator {
  return { id, grade: 5, skillId, generate: build };
}

const fmtDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} phút`;
  if (m === 0) return `${h} giờ`;
  return `${h} giờ ${m} phút`;
};

export const grade5Generators: QuestionGenerator[] = [
  arithmeticGenerator('g5-add-decimal', 5, 'grade5-arithmetic', '+', 1000),
  arithmeticGenerator('g5-mul-decimal', 5, 'grade5-multiplication', '×', 99),
  make('g5-natural-addsub', 'grade5-arithmetic', (difficulty, rng) => {
    const a = randomInt(rng, 10001, 999999);
    const b = randomInt(rng, 10001, 999999);
    return rng() < 0.5
      ? numeric(
          'g5-natural-addsub',
          'grade5-arithmetic',
          difficulty,
          `${thousands(a)} + ${thousands(b)} = ?`,
          a + b,
          [a + b + 1000, a + b - 1000],
          `${thousands(a)} + ${thousands(b)} = ${thousands(a + b)}.`,
          rng,
        )
      : numeric(
          'g5-natural-addsub',
          'grade5-arithmetic',
          difficulty,
          `${thousands(Math.max(a, b))} - ${thousands(Math.min(a, b))} = ?`,
          Math.abs(a - b),
          [Math.abs(a - b) + 1000, a + b],
          `${thousands(Math.abs(a - b))}.`,
          rng,
        );
  }),
  make('g5-decimal-add', 'grade5-decimal', (difficulty, rng) => {
    const a = randomInt(rng, 12, 999) / 100;
    const b = randomInt(rng, 12, 999) / 100;
    return decQ(
      'g5-decimal-add',
      'grade5-decimal',
      difficulty,
      `${fmtDec(a)} + ${fmtDec(b)} = ?`,
      a + b,
      [a + b + 1, a + b + 0.1],
      `${fmtDec(a)} + ${fmtDec(b)} = ${fmtDec(a + b)}.`,
      rng,
    );
  }),
  make('g5-decimal-sub', 'grade5-decimal', (difficulty, rng) => {
    const a = randomInt(rng, 200, 999) / 100;
    const b = randomInt(rng, 12, Math.floor(a * 100) - 12) / 100;
    return decQ(
      'g5-decimal-sub',
      'grade5-decimal',
      difficulty,
      `${fmtDec(a)} - ${fmtDec(b)} = ?`,
      a - b,
      [a - b + 1, a - b + 0.1],
      `${fmtDec(a)} - ${fmtDec(b)} = ${fmtDec(a - b)}.`,
      rng,
    );
  }),
  make('g5-decimal-mul', 'grade5-decimal', (difficulty, rng) => {
    const a = randomInt(rng, 12, 999) / 100;
    const b = randomInt(rng, 2, 9);
    return decQ(
      'g5-decimal-mul',
      'grade5-decimal',
      difficulty,
      `${fmtDec(a)} × ${b} = ?`,
      a * b,
      [a * b + a, a * b - a],
      `${fmtDec(a)} × ${b} = ${fmtDec(a * b)}.`,
      rng,
    );
  }),
  make('g5-decimal-div', 'grade5-decimal', (difficulty, rng) => {
    const b = randomInt(rng, 2, 9);
    const q = randomInt(rng, 15, 300) / 100;
    return decQ(
      'g5-decimal-div',
      'grade5-decimal',
      difficulty,
      `${fmtDec(q * b)} : ${b} = ?`,
      q,
      [q + 0.1, q + 1],
      `${fmtDec(q * b)} : ${b} = ${fmtDec(q)}.`,
      rng,
    );
  }),
  make('g5-decimal-shift', 'grade5-decimal', (difficulty, rng) => {
    const factor = [10, 100, 1000][randomInt(rng, 0, 2)]!;
    const a = randomInt(rng, 12, 999) / 100;
    return rng() < 0.5
      ? decQ(
          'g5-decimal-shift',
          'grade5-decimal',
          difficulty,
          `${fmtDec(a)} × ${factor} = ?`,
          a * factor,
          [a * factor + a, a * factor + 1],
          `Dịch dấu phẩy sang phải: ${fmtDec(a * factor)}.`,
          rng,
        )
      : decQ(
          'g5-decimal-shift',
          'grade5-decimal',
          difficulty,
          `${fmtDec(a * factor)} : ${factor} = ?`,
          a,
          [a + 0.1, a + 1],
          `Dịch dấu phẩy sang trái: ${fmtDec(a)}.`,
          rng,
        );
  }),
  make('g5-decimal-compare', 'grade5-decimal', (difficulty, rng) => {
    const a = randomInt(rng, 101, 9999) / 100;
    let b = randomInt(rng, 101, 9999) / 100;
    if (a === b) b += 0.13;
    const answer = a > b ? 'lớn hơn' : 'bé hơn';
    return textQ(
      'g5-decimal-compare',
      'grade5-decimal',
      difficulty,
      `So sánh: ${fmtDec(a)} ... ${fmtDec(b)}`,
      answer,
      ['bằng nhau', answer === 'lớn hơn' ? 'bé hơn' : 'lớn hơn', 'không so sánh được'],
      `${fmtDec(a)} ${answer} ${fmtDec(b)}.`,
      rng,
    );
  }),
  make('g5-decimal-round', 'grade5-decimal', (difficulty, rng) => {
    const n = randomInt(rng, 101, 9999) / 100;
    const answer = Math.round(n * 10) / 10;
    return decQ(
      'g5-decimal-round',
      'grade5-decimal',
      difficulty,
      `Làm tròn ${fmtDec(n)} đến hàng phần mười:`,
      answer,
      [answer + 0.1, answer - 0.1],
      `Làm tròn được ${fmtDec(answer)}.`,
      rng,
    );
  }),
  make('g5-decimal-measure', 'grade5-measurement', (difficulty, rng) => {
    const cm = randomInt(rng, 110, 990);
    const dmWhole = Math.floor(cm / 10);
    const _rem = cm % 10;
    const answerValue = cm / 10;
    return decQ(
      'g5-decimal-measure',
      'grade5-measurement',
      difficulty,
      `${cm} cm bằng bao nhiêu đề-xi-mét?`,
      answerValue,
      [dmWhole, answerValue + 1],
      `${cm} cm = ${fmtDec(answerValue)} dm.`,
      rng,
    );
  }),
  make('g5-fraction-decimal', 'grade5-fractions', (difficulty, rng) => {
    const denominator = [10, 100, 1000][randomInt(rng, 0, 2)]!;
    const numerator = randomInt(rng, 1, denominator - 1);
    const answer = numerator / denominator;
    return decQ(
      'g5-fraction-decimal',
      'grade5-fractions',
      difficulty,
      `Viết ${numerator}/${denominator} dưới dạng số thập phân:`,
      answer,
      [answer + 0.1, answer + 1],
      `${numerator}/${denominator} = ${fmtDec(answer)}.`,
      rng,
    );
  }),
  make('g5-mixed-number', 'grade5-fractions', (difficulty, rng) => {
    const d = [2, 3, 4, 5][randomInt(rng, 0, 3)]!;
    const whole = randomInt(rng, 1, 9);
    const n = randomInt(rng, 1, d - 1);
    return textQ(
      'g5-mixed-number',
      'grade5-fractions',
      difficulty,
      `Hỗn số ${whole} ${n}/${d} bằng phân số:`,
      `$\\frac{${whole * d + n}}{${d}}$`,
      [
        `$\\frac{${whole * d}}{${d}}$`,
        `$\\frac{${whole + n}}{${d}}$`,
        `$\\frac{${n}}{${whole * d}}$`,
      ],
      `${whole} ${n}/${d} = ${whole * d + n}/${d}.`,
      rng,
    );
  }),
  make('g5-fraction-addsub', 'grade5-fractions', (difficulty, rng) => {
    const d = randomInt(rng, 4, 12);
    const a = randomInt(rng, 1, d - 1);
    const b = randomInt(rng, 1, d - a);
    return rng() < 0.5
      ? fracQ(
          'g5-fraction-addsub',
          'grade5-fractions',
          difficulty,
          `Tính ${a}/${d} + ${b}/${d} = ?`,
          a + b,
          d,
          `Cùng mẫu nên cộng tử số.`,
          rng,
        )
      : fracQ(
          'g5-fraction-addsub',
          'grade5-fractions',
          difficulty,
          `Tính ${a + b}/${d} - ${b}/${d} = ?`,
          a,
          d,
          `Cùng mẫu nên trừ tử số.`,
          rng,
        );
  }),
  make('g5-area-unit', 'grade5-measurement', (difficulty, rng) => {
    const table: Array<[string, string, number]> = [
      ['ki-lô-mét vuông', 'héc-ta', 100],
      ['héc-ta', 'mét vuông', 10000],
      ['mét vuông', 'đề-xi-mét vuông', 100],
    ];
    const [from, to, factor] = table[randomInt(rng, 0, table.length - 1)]!;
    const n = randomInt(rng, 2, factor === 10000 ? 5 : 9);
    return textQ(
      'g5-area-unit',
      'grade5-measurement',
      difficulty,
      `${n} ${from} bằng bao nhiêu ${to}?`,
      `${thousands(n * factor)} ${to}`,
      [
        `${n} ${to}`,
        `${thousands(n * factor + factor)} ${to}`,
        `${thousands(Math.max(factor, n * factor - factor))} ${to}`,
      ],
      `1 ${from} = ${thousands(factor)} ${to}.`,
      rng,
    );
  }),
  make('g5-convert-area', 'grade5-measurement', (difficulty, rng) => {
    const table: Array<[string, string, number]> = [
      ['mét vuông', 'đề-xi-mét vuông', 100],
      ['đề-xi-mét vuông', 'xăng-ti-mét vuông', 100],
      ['mét vuông', 'xăng-ti-mét vuông', 10000],
    ];
    const [from, to, factor] = table[randomInt(rng, 0, table.length - 1)]!;
    const n = randomInt(rng, 2, factor === 10000 ? 5 : 9);
    return textQ(
      'g5-convert-area',
      'grade5-measurement',
      difficulty,
      `${n} ${from} bằng bao nhiêu ${to}?`,
      `${thousands(n * factor)} ${to}`,
      [
        `${n} ${to}`,
        `${thousands(n * factor + factor)} ${to}`,
        `${thousands(Math.max(factor, n * factor - factor))} ${to}`,
      ],
      `1 ${from} = ${thousands(factor)} ${to}.`,
      rng,
    );
  }),
  make('g5-triangle-area', 'grade5-geometry', (difficulty, rng) => {
    const base = randomInt(rng, 4, 30);
    const height = randomInt(rng, 2, 20) * 2;
    return decQ(
      'g5-triangle-area',
      'grade5-geometry',
      difficulty,
      `Tam giác đáy ${base} cm, cao ${height} cm. Diện tích:`,
      (base * height) / 2,
      [base * height, (base * height) / 2 + base],
      `Đáy × cao : 2 = ${(base * height) / 2} cm².`,
      rng,
    );
  }),
  make('g5-trapezoid-area', 'grade5-geometry', (difficulty, rng) => {
    const a = randomInt(rng, 4, 24);
    const b = randomInt(rng, 4, 24);
    const h = randomInt(rng, 2, 16) * 2;
    return decQ(
      'g5-trapezoid-area',
      'grade5-geometry',
      difficulty,
      `Thang đáy ${a} cm và ${b} cm, cao ${h} cm. Diện tích:`,
      ((a + b) * h) / 2,
      [(a + b) * h, ((a + b) * h) / 2 + a],
      `(${a} + ${b}) × ${h} : 2 = ${((a + b) * h) / 2} cm².`,
      rng,
    );
  }),
  make('g5-circle-measure', 'grade5-geometry', (difficulty, rng) => {
    const r = randomInt(rng, 2, 12);
    return rng() < 0.5
      ? decQ(
          'g5-circle-measure',
          'grade5-geometry',
          difficulty,
          `Tròn bán kính ${r} cm. Chu vi (π = 3,14):`,
          2 * 3.14 * r,
          [3.14 * r * r, 2 * 3.14 * r + 1],
          `Chu vi = 2 × 3,14 × ${r} = ${fmtDec(2 * 3.14 * r)} cm.`,
          rng,
        )
      : decQ(
          'g5-circle-measure',
          'grade5-geometry',
          difficulty,
          `Tròn bán kính ${r} cm. Diện tích (π = 3,14):`,
          3.14 * r * r,
          [2 * 3.14 * r, 3.14 * r * r + 1],
          `Diện tích = 3,14 × ${r} × ${r} = ${fmtDec(3.14 * r * r)} cm².`,
          rng,
        );
  }),
  make('g5-percent-of', 'grade5-percent', (difficulty, rng) => {
    const p = [5, 10, 20, 25, 50][randomInt(rng, 0, 4)]!;
    const result = randomInt(rng, 2, 40);
    const total = (result * 100) / p;
    return numeric(
      'g5-percent-of',
      'grade5-percent',
      difficulty,
      `Tìm ${p}% của ${thousands(total)}:`,
      result,
      [result + p, total - result],
      `${thousands(total)} × ${p} : 100 = ${result}.`,
      rng,
    );
  }),
  make('g5-percent-ratio', 'grade5-percent', (difficulty, rng) => {
    const p = [10, 20, 25, 40, 50, 60, 75, 80][randomInt(rng, 0, 7)]!;
    const step = 10 / gcd(p, 10);
    const unit = randomInt(rng, 1, Math.max(1, Math.floor(20 / step))) * step;
    const part = (p * unit) / 10;
    const total = unit * 10;
    return numeric(
      'g5-percent-ratio',
      'grade5-percent',
      difficulty,
      `${part} trong ${total} học sinh thích Toán. Tỉ số phần trăm là:`,
      p,
      [p + 10, p - 5 > 0 ? p - 5 : p + 5],
      `${part} : ${total} × 100 = ${p}%.`,
      rng,
    );
  }),
  make('g5-ratio-sum', 'grade5-ratio', (difficulty, rng) => {
    const a = randomInt(rng, 2, 6);
    let b = randomInt(rng, 2, 6);
    if (b === a) b = a + 1;
    const unit = randomInt(rng, 5, 40);
    const total = (a + b) * unit;
    return rng() < 0.5
      ? numeric(
          'g5-ratio-sum',
          'grade5-ratio',
          difficulty,
          `Tỉ số ${a} : ${b}, tổng ${thousands(total)}. Số thứ nhất:`,
          a * unit,
          [b * unit, total],
          `Mỗi phần ${unit}.`,
          rng,
        )
      : numeric(
          'g5-ratio-sum',
          'grade5-ratio',
          difficulty,
          `Tỉ số ${a} : ${b}, tổng ${thousands(total)}. Số thứ hai:`,
          b * unit,
          [a * unit, total],
          `Mỗi phần ${unit}.`,
          rng,
        );
  }),
  make('g5-ratio-diff', 'grade5-ratio', (difficulty, rng) => {
    const a = randomInt(rng, 3, 8);
    const b = randomInt(rng, 1, a - 1);
    const unit = randomInt(rng, 5, 40);
    return numeric(
      'g5-ratio-diff',
      'grade5-ratio',
      difficulty,
      `Tỉ số ${a} : ${b}, hiệu ${thousands((a - b) * unit)}. Số lớn:`,
      a * unit,
      [b * unit, (a - b) * unit],
      `Mỗi phần ${unit}.`,
      rng,
    );
  }),
  make('g5-map-scale', 'grade5-ratio', (difficulty, rng) => {
    const mapCm = randomInt(rng, 2, 20);
    const per = [1, 2, 5][randomInt(rng, 0, 2)]!;
    const answer = mapCm * per;
    return numeric(
      'g5-map-scale',
      'grade5-ratio',
      difficulty,
      `Tỉ lệ 1 : 100 000, bản đồ cách ${mapCm} cm. Độ dài thật (km) là:`,
      answer,
      [mapCm, answer + per],
      `${mapCm} × 100 000 cm = ${answer} km.`,
      rng,
    );
  }),
  make('g5-volume-unit', 'grade5-volume', (difficulty, rng) => {
    const table: Array<[string, string, number]> = [
      ['đề-xi-mét khối', 'xăng-ti-mét khối', 1000],
      ['mét khối', 'đề-xi-mét khối', 1000],
    ];
    const [from, to, factor] = table[randomInt(rng, 0, table.length - 1)]!;
    const n = randomInt(rng, 2, 9);
    return textQ(
      'g5-volume-unit',
      'grade5-volume',
      difficulty,
      `${n} ${from} bằng bao nhiêu ${to}?`,
      `${thousands(n * factor)} ${to}`,
      [
        `${thousands(n)} ${to}`,
        `${thousands(n * factor + factor)} ${to}`,
        `${thousands(n * factor - factor)} ${to}`,
      ],
      `1 ${from} = ${thousands(factor)} ${to}.`,
      rng,
    );
  }),
  make('g5-count-cubes', 'grade5-volume', (difficulty, rng) => {
    const a = randomInt(rng, 2, 6);
    const b = randomInt(rng, 2, 5);
    const c = randomInt(rng, 2, 4);
    return numeric(
      'g5-count-cubes',
      'grade5-volume',
      difficulty,
      `Khối hộp ${a} × ${b} × ${c} khối lập phương 1 cm³. Thể tích:`,
      a * b * c,
      [a * b, a + b + c],
      `${a} × ${b} × ${c} = ${a * b * c} cm³.`,
      rng,
    );
  }),
  make('g5-cuboid-measure', 'grade5-volume', (difficulty, rng) => {
    const a = randomInt(rng, 3, 12);
    const b = randomInt(rng, 3, 12);
    const c = randomInt(rng, 3, 12);
    const mode = randomInt(rng, 0, 2);
    if (mode === 0)
      return numeric(
        'g5-cuboid-measure',
        'grade5-volume',
        difficulty,
        `Hộp ${a} × ${b} × ${c} cm. Thể tích:`,
        a * b * c,
        [2 * (a * b + b * c + c * a), a * b * c + a],
        `${a} × ${b} × ${c} = ${a * b * c} cm³.`,
        rng,
      );
    if (mode === 1)
      return numeric(
        'g5-cuboid-measure',
        'grade5-volume',
        difficulty,
        `Hộp ${a} × ${b} × ${c} cm. Toàn phần:`,
        2 * (a * b + b * c + c * a),
        [a * b * c, 2 * (a * b + b * c)],
        `2 × (${a}×${b} + ${b}×${c} + ${c}×${a}).`,
        rng,
      );
    return numeric(
      'g5-cuboid-measure',
      'grade5-volume',
      difficulty,
      `Hộp ${a} × ${b} × ${c} cm. Xung quanh:`,
      2 * c * (a + b),
      [2 * (a * b + b * c + c * a), a * b * c],
      `2 × ${c} × (${a} + ${b}).`,
      rng,
    );
  }),
  make('g5-cube-measure', 'grade5-volume', (difficulty, rng) => {
    const a = randomInt(rng, 3, 15);
    return rng() < 0.5
      ? numeric(
          'g5-cube-measure',
          'grade5-volume',
          difficulty,
          `Lập phương cạnh ${a} cm. Thể tích:`,
          a * a * a,
          [a * a * 6, a * a * a + a],
          `${a}³ = ${a * a * a} cm³.`,
          rng,
        )
      : numeric(
          'g5-cube-measure',
          'grade5-volume',
          difficulty,
          `Lập phương cạnh ${a} cm. Toàn phần:`,
          a * a * 6,
          [a * a * a, a * 24],
          `6 × ${a} × ${a} = ${a * a * 6} cm².`,
          rng,
        );
  }),
  make('g5-time-addsub', 'grade5-time', (difficulty, rng) => {
    const a = randomInt(rng, 35, 300);
    const b = randomInt(rng, 15, 180);
    return rng() < 0.5
      ? textQ(
          'g5-time-addsub',
          'grade5-time',
          difficulty,
          `Tính: ${fmtDuration(a)} + ${fmtDuration(b)} = ?`,
          fmtDuration(a + b),
          [fmtDuration(Math.abs(a - b)), fmtDuration(a + b + 15), fmtDuration(a + b - 30)],
          `${a} + ${b} = ${a + b} phút.`,
          rng,
        )
      : textQ(
          'g5-time-addsub',
          'grade5-time',
          difficulty,
          `Tính: ${fmtDuration(Math.max(a, b + 20))} - ${fmtDuration(b)} = ?`,
          fmtDuration(Math.max(a, b + 20) - b),
          [
            fmtDuration(Math.max(a, b + 20) + b),
            fmtDuration(Math.max(a, b + 20) - b + 15),
            fmtDuration(Math.max(10, Math.max(a, b + 20) - b - 10)),
          ],
          `Trừ theo phút rồi đổi sang giờ.`,
          rng,
        );
  }),
  make('g5-time-muldiv', 'grade5-time', (difficulty, rng) => {
    const minutes = randomInt(rng, 20, 90) * 2;
    const factor = [2, 3, 4][randomInt(rng, 0, 2)]!;
    return rng() < 0.5
      ? textQ(
          'g5-time-muldiv',
          'grade5-time',
          difficulty,
          `Tính: ${fmtDuration(minutes)} × ${factor} = ?`,
          fmtDuration(minutes * factor),
          [
            fmtDuration(minutes * factor + 30),
            fmtDuration(minutes + factor),
            fmtDuration(minutes * factor - 20),
          ],
          `${minutes} × ${factor} = ${minutes * factor} phút.`,
          rng,
        )
      : textQ(
          'g5-time-muldiv',
          'grade5-time',
          difficulty,
          `Tính: ${fmtDuration(minutes * factor)} : ${factor} = ?`,
          fmtDuration(minutes),
          [
            fmtDuration(minutes + 10),
            fmtDuration(minutes * factor),
            fmtDuration(Math.max(10, minutes - 10)),
          ],
          `${minutes * factor} : ${factor} = ${minutes} phút.`,
          rng,
        );
  }),
  make('g5-speed', 'grade5-motion', (difficulty, rng) => {
    const v = randomInt(rng, 30, 120);
    const t = randomInt(rng, 2, 9);
    const s = v * t;
    const mode = randomInt(rng, 0, 2);
    if (mode === 0)
      return numeric(
        'g5-speed',
        'grade5-motion',
        difficulty,
        `Vận tốc ${v} km/giờ trong ${t} giờ. Quãng đường:`,
        s,
        [v + t, s + v],
        `${v} × ${t} = ${s} km.`,
        rng,
      );
    if (mode === 1)
      return numeric(
        'g5-speed',
        'grade5-motion',
        difficulty,
        `Đi ${s} km trong ${t} giờ. Vận tốc:`,
        v,
        [v + 5, s],
        `${s} : ${t} = ${v} km/giờ.`,
        rng,
      );
    return numeric(
      'g5-speed',
      'grade5-motion',
      difficulty,
      `Vận tốc ${v} km/giờ, quãng đường ${s} km. Thời gian:`,
      t,
      [t + 1, s],
      `${s} : ${v} = ${t} giờ.`,
      rng,
    );
  }),
  make('g5-meeting', 'grade5-motion', (difficulty, rng) => {
    const v1 = randomInt(rng, 30, 80);
    const v2 = randomInt(rng, 20, 70);
    const t = randomInt(rng, 2, 6);
    const distance = (v1 + v2) * t;
    return numeric(
      'g5-meeting',
      'grade5-motion',
      difficulty,
      `Hai xe ngược chiều ${v1} và ${v2} km/giờ, cách ${thousands(distance)} km. Gặp nhau sau:`,
      t,
      [t + 1, distance],
      `${thousands(distance)} : (${v1} + ${v2}) = ${t} giờ.`,
      rng,
    );
  }),
  make('g5-pie-read', 'grade5-statistics', (difficulty, rng) => {
    const total = [40, 50, 60, 100][randomInt(rng, 0, 3)]!;
    const p = [10, 20, 25, 30, 40, 50][randomInt(rng, 0, 5)]!;
    const count = (total * p) / 100;
    return numeric(
      'g5-pie-read',
      'grade5-statistics',
      difficulty,
      `Quạt tròn: Toán ${p}% trong ${total} bạn. Số bạn thích Toán:`,
      count,
      [p, total - count],
      `${total} × ${p} : 100 = ${count}.`,
      rng,
    );
  }),
  make('g5-probability-ratio', 'grade5-statistics', (difficulty, rng) => {
    const total = randomInt(rng, 20, 60);
    const event = randomInt(rng, 3, total - 3);
    return textQ(
      'g5-probability-ratio',
      'grade5-statistics',
      difficulty,
      `Thử ${total} lần, sự kiện xảy ra ${event} lần. Tỉ số lần xảy ra với tổng số lần thử là:`,
      `${event}/${total}`,
      [`${total - event}/${total}`, `${event}/${total - event}`, `${total}/${event}`],
      `Tỉ số là ${event}/${total}.`,
      rng,
    );
  }),
];
