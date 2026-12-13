import type { LearningQuestion, QuestionDifficulty } from '../service';
import {
  arithmeticGenerator,
  randomInt,
  shuffled,
  type GeneratorRng,
  type QuestionGenerator,
} from './types';

const thousands = (value: number) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

function reduce(n: number, d: number): [number, number] {
  const g = gcd(n, d);
  return [n / g, d / g];
}

const frac = (n: number, d: number) => `${n}/${d}`;
const fracLatex = (n: number, d: number) => `$\\frac{${n}}{${d}}$`;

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

function fractionQ(
  id: string,
  skillId: string,
  difficulty: QuestionDifficulty,
  prompt: string,
  n: number,
  d: number,
  explanation: string,
  rng: GeneratorRng,
): LearningQuestion {
  const [rn, rd] = reduce(n, d);
  const candidates: Array<[number, number]> = [
    [rn + 1, rd],
    [rn, rd + 1],
    [rn + 1, rd + 1],
    [Math.max(1, rn - 1), rd],
    [rn, Math.max(1, rd - 1)],
    [rd, rn],
    [rn + 2, rd + 1],
  ];
  const wrong: string[] = [];
  for (const [wn, wd] of candidates) {
    if (wd <= 0 || wn < 0) continue;
    if (wn * rd === rn * wd) continue;
    const text = fracLatex(wn, wd);
    if (!wrong.includes(text)) wrong.push(text);
    if (wrong.length === 3) break;
  }
  return textQ(id, skillId, difficulty, prompt, fracLatex(rn, rd), wrong, explanation, rng);
}

function make(
  id: string,
  skillId: string,
  build: (difficulty: QuestionDifficulty, rng: GeneratorRng) => LearningQuestion,
): QuestionGenerator {
  return { id, grade: 4, skillId, generate: build };
}

export const grade4Generators: QuestionGenerator[] = [
  arithmeticGenerator('g4-add-million', 4, 'grade4-arithmetic', '+', 1000000),
  arithmeticGenerator('g4-sub-million', 4, 'grade4-arithmetic', '-', 1000000),
  arithmeticGenerator('g4-mul-2digit', 4, 'grade4-multiplication', '×', 99),
  make('g4-mul-2digit-real', 'grade4-multiplication', (difficulty, rng) => {
    const a = randomInt(rng, 101, difficulty === 'basic' ? 999 : 9999);
    const b = randomInt(rng, 11, 99);
    return numeric(
      'g4-mul-2digit-real',
      'grade4-multiplication',
      difficulty,
      `${thousands(a)} × ${b} = ?`,
      a * b,
      [a * b + b, a * b - b],
      `${thousands(a)} × ${b} = ${thousands(a * b)}.`,
      rng,
    );
  }),
  make('g4-div-2digit', 'grade4-division', (difficulty, rng) => {
    const divisor = randomInt(rng, 11, 99);
    const quotient = randomInt(rng, 12, difficulty === 'basic' ? 99 : 999);
    return numeric(
      'g4-div-2digit',
      'grade4-division',
      difficulty,
      `${thousands(divisor * quotient)} : ${divisor} = ?`,
      quotient,
      [quotient + 1, quotient - 1],
      `${divisor} × ${quotient} = ${thousands(divisor * quotient)}.`,
      rng,
    );
  }),
  make('g4-mul-10', 'grade4-multiplication', (difficulty, rng) => {
    const factor = [10, 100, 1000][randomInt(rng, 0, 2)]!;
    const a = randomInt(rng, 12, 999);
    return numeric(
      'g4-mul-10',
      'grade4-multiplication',
      difficulty,
      `${a} × ${factor} = ?`,
      a * factor,
      [a * factor + factor, a * factor + 1],
      `${a} × ${factor} = ${a * factor}.`,
      rng,
    );
  }),
  make('g4-div-10', 'grade4-division', (difficulty, rng) => {
    const factor = [10, 100, 1000][randomInt(rng, 0, 2)]!;
    const q = randomInt(rng, 12, 999);
    return numeric(
      'g4-div-10',
      'grade4-division',
      difficulty,
      `${thousands(q * factor)} : ${factor} = ?`,
      q,
      [q + 1, q + 10],
      `${thousands(q * factor)} : ${factor} = ${q}.`,
      rng,
    );
  }),
  make('g4-sum-diff', 'grade4-word-problems', (difficulty, rng) => {
    const small = randomInt(rng, 12, difficulty === 'basic' ? 300 : 900);
    const large = small + randomInt(rng, 2, 800);
    const total = large + small;
    const diff = large - small;
    return rng() < 0.5
      ? numeric(
          'g4-sum-diff',
          'grade4-word-problems',
          difficulty,
          `Tổng là ${thousands(total)}, hiệu là ${thousands(diff)}. Số lớn là:`,
          large,
          [small, total],
          `Số lớn = (${thousands(total)} + ${thousands(diff)}) : 2 = ${thousands(large)}.`,
          rng,
        )
      : numeric(
          'g4-sum-diff',
          'grade4-word-problems',
          difficulty,
          `Tổng là ${thousands(total)}, hiệu là ${thousands(diff)}. Số bé là:`,
          small,
          [large, total],
          `Số bé = (${thousands(total)} - ${thousands(diff)}) : 2 = ${thousands(small)}.`,
          rng,
        );
  }),
  make('g4-average', 'grade4-word-problems', (difficulty, rng) => {
    const count = randomInt(rng, 3, 5);
    const avg = randomInt(rng, 12, 90);
    const deviations: number[] = [];
    let sum = 0;
    for (let i = 0; i < count - 1; i += 1) {
      const d = randomInt(rng, -8, 8);
      deviations.push(d);
      sum += d;
    }
    deviations.push(-sum);
    const values = deviations.map((d) => avg + d);
    return numeric(
      'g4-average',
      'grade4-word-problems',
      difficulty,
      `Trung bình cộng của ${values.join(', ')} là:`,
      avg,
      [avg + 1, avg + count],
      `Tổng = ${values.reduce((s, v) => s + v, 0)}; chia cho ${count} được ${avg}.`,
      rng,
    );
  }),
  make('g4-expression-letter', 'grade4-expression', (difficulty, rng) => {
    const a = randomInt(rng, 3, 99);
    const b = randomInt(rng, 4, 90);
    const c = randomInt(rng, 2, 40);
    const mode = randomInt(rng, 0, 2);
    if (mode === 0)
      return numeric(
        'g4-expression-letter',
        'grade4-expression',
        difficulty,
        `Tính a + b - c với a = ${a}, b = ${b}, c = ${c}:`,
        a + b - c,
        [a + b - c + 1, a + b],
        `${a} + ${b} - ${c} = ${a + b - c}.`,
        rng,
      );
    if (mode === 1)
      return numeric(
        'g4-expression-letter',
        'grade4-expression',
        difficulty,
        `Tính (a + b) × 2 với a = ${a}, b = ${b}:`,
        (a + b) * 2,
        [(a + b) * 2 + 2, a * 2 + b],
        `(${a} + ${b}) × 2 = ${(a + b) * 2}.`,
        rng,
      );
    return numeric(
      'g4-expression-letter',
      'grade4-expression',
      difficulty,
      `Tính a × 3 + b với a = ${c}, b = ${b}:`,
      c * 3 + b,
      [c * 3 + b + 3, c + b],
      `${c} × 3 + ${b} = ${c * 3 + b}.`,
      rng,
    );
  }),
  make('g4-three-step', 'grade4-word-problems', (difficulty, rng) => {
    const groups = randomInt(rng, 3, 8);
    const each = randomInt(rng, 12, 30);
    const sold = randomInt(rng, 5, Math.floor((groups * each) / 2));
    return numeric(
      'g4-three-step',
      'grade4-word-problems',
      difficulty,
      `Có ${groups} thùng, mỗi thùng ${each} chai. Bán ${sold} chai. Còn lại:`,
      groups * each - sold,
      [groups * each, groups * each - sold + sold],
      `Bước 1: ${groups} × ${each} = ${groups * each}. Bước 2: trừ ${sold} được ${groups * each - sold}.`,
      rng,
    );
  }),
  make('g4-angle-type', 'grade4-geometry', (difficulty, rng) => {
    const choice = randomInt(rng, 0, 3);
    if (choice === 0)
      return textQ(
        'g4-angle-type',
        'grade4-geometry',
        difficulty,
        'Góc vuông có số đo:',
        '90°',
        ['45°', '180°', '120°'],
        'Góc vuông bằng 90°.',
        rng,
      );
    if (choice === 1)
      return textQ(
        'g4-angle-type',
        'grade4-geometry',
        difficulty,
        'Góc bẹt có số đo:',
        '180°',
        ['90°', '45°', '270°'],
        'Góc bẹt bằng 180°.',
        rng,
      );
    const angle = choice === 2 ? randomInt(rng, 10, 80) : randomInt(rng, 100, 170);
    const answer = choice === 2 ? 'góc nhọn' : 'góc tù';
    return textQ(
      'g4-angle-type',
      'grade4-geometry',
      difficulty,
      `Góc ${angle}° là:`,
      answer,
      ['góc nhọn', 'góc vuông', 'góc tù', 'góc bẹt'].filter((item) => item !== answer).slice(0, 3),
      `${angle}° tương ứng với ${answer}.`,
      rng,
    );
  }),
  make('g4-place-million', 'grade4-numbers', (difficulty, rng) => {
    const exp = randomInt(rng, 3, 8);
    const digits = Array.from({ length: exp + 1 }, () => randomInt(rng, 0, 9));
    if (digits[exp] === 0) digits[exp] = randomInt(rng, 1, 9);
    const value = digits.reduce((total, digit, index) => total + digit * 10 ** index, 0);
    const digit = digits[exp]!;
    return numeric(
      'g4-place-million',
      'grade4-numbers',
      difficulty,
      `Chữ số ${digit} trong ${thousands(value)} có giá trị:`,
      digit * 10 ** exp,
      [digit, digit * 10 ** Math.max(0, exp - 1)],
      `Giá trị là ${digit} × ${10 ** exp} = ${thousands(digit * 10 ** exp)}.`,
      rng,
    );
  }),
  make('g4-round-hundred-thousand', 'grade4-numbers', (difficulty, rng) => {
    const value = randomInt(rng, 100000, 999999);
    const answer = Math.round(value / 100000) * 100000;
    return numeric(
      'g4-round-hundred-thousand',
      'grade4-numbers',
      difficulty,
      `Làm tròn ${thousands(value)} đến hàng trăm nghìn:`,
      answer,
      [answer + 100000, answer - 100000],
      `Làm tròn được ${thousands(answer)}.`,
      rng,
    );
  }),
  make('g4-natural-sequence', 'grade4-numbers', (difficulty, rng) => {
    const start = randomInt(rng, 100, 900000);
    const step = [1, 10, 100, 1000][randomInt(rng, 0, 3)]!;
    const answer = start + 3 * step;
    return numeric(
      'g4-natural-sequence',
      'grade4-numbers',
      difficulty,
      `Dãy: ${thousands(start)}, ${thousands(start + step)}, ${thousands(start + 2 * step)}, ... Số tiếp theo là:`,
      answer,
      [answer + step, answer - step],
      `Quy luật cộng ${thousands(step)} nên số tiếp theo là ${thousands(answer)}.`,
      rng,
    );
  }),
  make('g4-even-odd', 'grade4-numbers', (difficulty, rng) => {
    const n = randomInt(rng, 21, 99999);
    const isEven = n % 2 === 0;
    return textQ(
      'g4-even-odd',
      'grade4-numbers',
      difficulty,
      `Số ${thousands(n)} là số:`,
      isEven ? 'chẵn' : 'lẻ',
      [isEven ? 'lẻ' : 'chẵn', 'tròn chục', 'phân số'],
      `${n} ${isEven ? 'chia hết cho 2' : 'chia cho 2 dư 1'}.`,
      rng,
    );
  }),
  make('g4-convert-mass', 'grade4-measurement', (difficulty, rng) => {
    const table: Array<[string, string, number]> = [
      ['tấn', 'ki-lô-gam', 1000],
      ['tạ', 'ki-lô-gam', 100],
      ['yến', 'ki-lô-gam', 10],
      ['ki-lô-gam', 'gam', 1000],
    ];
    const [from, to, factor] = table[randomInt(rng, 0, table.length - 1)]!;
    const n = randomInt(rng, 2, 9);
    return textQ(
      'g4-convert-mass',
      'grade4-measurement',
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
  make('g4-convert-area', 'grade4-measurement', (difficulty, rng) => {
    const table: Array<[string, string, number]> = [
      ['mét vuông', 'đề-xi-mét vuông', 100],
      ['đề-xi-mét vuông', 'xăng-ti-mét vuông', 100],
      ['mét vuông', 'xăng-ti-mét vuông', 10000],
    ];
    const [from, to, factor] = table[randomInt(rng, 0, table.length - 1)]!;
    const n = randomInt(rng, 2, factor === 10000 ? 5 : 9);
    return textQ(
      'g4-convert-area',
      'grade4-measurement',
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
  make('g4-convert-time', 'grade4-measurement', (difficulty, rng) => {
    const table: Array<[string, string, number]> = [
      ['phút', 'giây', 60],
      ['giờ', 'phút', 60],
      ['thế kỉ', 'năm', 100],
    ];
    const [from, to, factor] = table[randomInt(rng, 0, table.length - 1)]!;
    const n = randomInt(rng, 2, 9);
    return textQ(
      'g4-convert-time',
      'grade4-measurement',
      difficulty,
      `${n} ${from} bằng bao nhiêu ${to}?`,
      `${thousands(n * factor)} ${to}`,
      [
        `${n} ${to}`,
        `${thousands(n * factor + factor)} ${to}`,
        `${thousands(n * factor - factor)} ${to}`,
      ],
      `1 ${from} = ${factor} ${to}.`,
      rng,
    );
  }),
  make('g4-grouping', 'grade4-arithmetic', (difficulty, rng) => {
    const a = randomInt(rng, 125, 875);
    const b = 1000 - a;
    const c = randomInt(rng, 120, 900);
    return numeric(
      'g4-grouping',
      'grade4-arithmetic',
      difficulty,
      `Tính thuận tiện: ${a} + ${b} + ${c}`,
      1000 + c,
      [a + b, 1000 + c + 100],
      `Ghép ${a} + ${b} = 1000 rồi cộng ${c}.`,
      rng,
    );
  }),
  make('g4-distributive', 'grade4-multiplication', (difficulty, rng) => {
    const a = randomInt(rng, 12, 99);
    const b = randomInt(rng, 2, 9);
    const c = randomInt(rng, 2, 9);
    return numeric(
      'g4-distributive',
      'grade4-multiplication',
      difficulty,
      `Tính: ${a} × (${b} + ${c})`,
      a * (b + c),
      [a * b + c, (a + b) * c],
      `${a} × ${b} + ${a} × ${c} = ${a * (b + c)}.`,
      rng,
    );
  }),
  make('g4-unit-rate', 'grade4-word-problems', (difficulty, rng) => {
    const groups = randomInt(rng, 3, 9);
    const per = randomInt(rng, 12, 40);
    const total = groups * per;
    return rng() < 0.5
      ? numeric(
          'g4-unit-rate',
          'grade4-word-problems',
          difficulty,
          `${thousands(total)} quyển vào hộp, mỗi hộp ${per} quyển. Cần mấy hộp?`,
          groups,
          [groups + 1, total],
          `${thousands(total)} : ${per} = ${groups} hộp.`,
          rng,
        )
      : numeric(
          'g4-unit-rate',
          'grade4-word-problems',
          difficulty,
          `${groups} hộp, mỗi hộp ${per} quyển. Tất cả:`,
          total,
          [groups + per, total + per],
          `${groups} × ${per} = ${total}.`,
          rng,
        );
  }),
  make('g4-fraction-concept', 'grade4-fractions', (difficulty, rng) => {
    const d = randomInt(rng, 3, 12);
    const n = randomInt(rng, 1, d - 1);
    return fractionQ(
      'g4-fraction-concept',
      'grade4-fractions',
      difficulty,
      `Chia hình thành ${d} phần bằng nhau, tô ${n} phần. Phân số phần đã tô là:`,
      n,
      d,
      `Đã tô ${n} phần trong ${d} phần.`,
      rng,
    );
  }),
  make('g4-fraction-equivalent', 'grade4-fractions', (difficulty, rng) => {
    const b = randomInt(rng, 2, 9);
    const a = randomInt(rng, 1, b - 1);
    const k = randomInt(rng, 2, 5);
    return textQ(
      'g4-fraction-equivalent',
      'grade4-fractions',
      difficulty,
      `Phân số nào bằng ${fracLatex(a, b)}?`,
      fracLatex(a * k, b * k),
      [fracLatex(a * k, b), fracLatex(a, b + k), fracLatex(a + k, b + k)],
      `Nhân cả tử và mẫu với ${k}.`,
      rng,
    );
  }),
  make('g4-fraction-simplify', 'grade4-fractions', (difficulty, rng) => {
    const b = randomInt(rng, 2, 9);
    const a = randomInt(rng, 1, b - 1);
    const k = randomInt(rng, 2, 6);
    return fractionQ(
      'g4-fraction-simplify',
      'grade4-fractions',
      difficulty,
      `Rút gọn ${frac(a * k, b * k)}:`,
      a * k,
      b * k,
      `Chia cả tử và mẫu cho ${k} được ${frac(a, b)}.`,
      rng,
    );
  }),
  make('g4-fraction-compare', 'grade4-fractions', (difficulty, rng) => {
    const b = randomInt(rng, 3, 12);
    const d = randomInt(rng, 3, 12);
    const a = randomInt(rng, 1, b + 4);
    const c = randomInt(rng, 1, d + 4);
    if (a * d === c * b)
      return textQ(
        'g4-fraction-compare',
        'grade4-fractions',
        difficulty,
        `So sánh ${frac(a, b)} và ${frac(c, d)}:`,
        '=',
        ['<', '>', 'không so sánh được'],
        `Quy đồng thấy hai phân số bằng nhau.`,
        rng,
      );
    const answer = a * d > c * b ? '>' : '<';
    return textQ(
      'g4-fraction-compare',
      'grade4-fractions',
      difficulty,
      `Điền dấu: ${frac(a, b)} ... ${frac(c, d)}`,
      answer,
      ['=', answer === '>' ? '<' : '>', 'không so sánh được'],
      `Quy đồng mẫu rồi so sánh tử số.`,
      rng,
    );
  }),
  make('g4-fraction-addsub', 'grade4-fractions', (difficulty, rng) => {
    const d = randomInt(rng, 4, 12);
    const a = randomInt(rng, 1, d - 1);
    const b = randomInt(rng, 1, d - a);
    return rng() < 0.5
      ? fractionQ(
          'g4-fraction-addsub',
          'grade4-fractions',
          difficulty,
          `Tính ${frac(a, d)} + ${frac(b, d)} = ?`,
          a + b,
          d,
          `Cùng mẫu nên cộng tử số.`,
          rng,
        )
      : fractionQ(
          'g4-fraction-addsub',
          'grade4-fractions',
          difficulty,
          `Tính ${frac(a + b, d)} - ${frac(b, d)} = ?`,
          a,
          d,
          `Cùng mẫu nên trừ tử số.`,
          rng,
        );
  }),
  make('g4-fraction-add-diff', 'grade4-fractions', (difficulty, rng) => {
    const pairs: Array<[number, number, number, number]> = [
      [1, 2, 1, 3],
      [1, 3, 1, 4],
      [2, 3, 1, 6],
      [1, 4, 1, 2],
    ];
    const [a, b, c, d] = pairs[randomInt(rng, 0, pairs.length - 1)]!;
    return fractionQ(
      'g4-fraction-add-diff',
      'grade4-fractions',
      difficulty,
      `Tính ${frac(a, b)} + ${frac(c, d)} = ?`,
      a * d + c * b,
      b * d,
      `Quy đồng mẫu ${b * d} rồi cộng.`,
      rng,
    );
  }),
  make('g4-fraction-muldiv', 'grade4-fractions', (difficulty, rng) => {
    const b = randomInt(rng, 2, 9);
    const d = randomInt(rng, 2, 9);
    const a = randomInt(rng, 1, 6);
    const c = randomInt(rng, 1, 6);
    return rng() < 0.5
      ? fractionQ(
          'g4-fraction-muldiv',
          'grade4-fractions',
          difficulty,
          `Tính ${frac(a, b)} × ${frac(c, d)} = ?`,
          a * c,
          b * d,
          `Nhân tử với tử, mẫu với mẫu.`,
          rng,
        )
      : fractionQ(
          'g4-fraction-muldiv',
          'grade4-fractions',
          difficulty,
          `Tính ${frac(a, b)} : ${frac(c, d)} = ?`,
          a * d,
          b * c,
          `Nhân với phân số đảo ngược.`,
          rng,
        );
  }),
  make('g4-fraction-of-number', 'grade4-fractions', (difficulty, rng) => {
    const d = [2, 3, 4, 5, 6, 8, 10][randomInt(rng, 0, 6)]!;
    const n = randomInt(rng, 1, d - 1);
    const unit = randomInt(rng, 3, 30);
    const total = d * unit;
    return numeric(
      'g4-fraction-of-number',
      'grade4-fractions',
      difficulty,
      `Tìm ${frac(n, d)} của ${total}:`,
      n * unit,
      [unit * d - n, n * unit + unit],
      `${total} : ${d} × ${n} = ${n * unit}.`,
      rng,
    );
  }),
  make('g4-bar-chart', 'grade4-statistics', (difficulty, rng) => {
    const values = [
      randomInt(rng, 12, 30),
      randomInt(rng, 8, 25),
      randomInt(rng, 8, 25),
      randomInt(rng, 8, 25),
    ];
    const labels = ['Tổ 1', 'Tổ 2', 'Tổ 3', 'Tổ 4'];
    const mode = randomInt(rng, 0, 2);
    if (mode === 0) {
      const total = values.reduce((s, v) => s + v, 0);
      return numeric(
        'g4-bar-chart',
        'grade4-statistics',
        difficulty,
        `Biểu đồ cột: ${labels.map((label, i) => `${label} ${values[i]}`).join(', ')}. Tổng là:`,
        total,
        [total + 5, Math.max(...values)],
        `Cộng các cột được ${total}.`,
        rng,
      );
    }
    if (mode === 1) {
      const biggest = Math.max(...values);
      const label = labels[values.indexOf(biggest)]!;
      return textQ(
        'g4-bar-chart',
        'grade4-statistics',
        difficulty,
        `Biểu đồ cột: ${labels.map((l, i) => `${l} ${values[i]}`).join(', ')}. Tổ nào cao nhất?`,
        label,
        labels.filter((l) => l !== label).slice(0, 3),
        `${label} có ${biggest}, cao nhất.`,
        rng,
      );
    }
    const sorted = [...values].sort((x, y) => x - y);
    return numeric(
      'g4-bar-chart',
      'grade4-statistics',
      difficulty,
      `Biểu đồ cột ${values.join(', ')}. Cao nhất hơn thấp nhất bao nhiêu?`,
      (sorted[3] ?? 0) - (sorted[0] ?? 0),
      [(sorted[3] ?? 0) + (sorted[0] ?? 0), (sorted[3] ?? 0) - (sorted[0] ?? 0) + 1],
      `Lấy ${sorted[3]} - ${sorted[0]}.`,
      rng,
    );
  }),
  make('g4-probability', 'grade4-statistics', (difficulty, rng) => {
    if (rng() < 0.5) {
      const total = randomInt(rng, 12, 40);
      const red = randomInt(rng, 3, total - 3);
      return numeric(
        'g4-probability',
        'grade4-statistics',
        difficulty,
        `Thử ${total} lần, đỏ xuất hiện ${red} lần. Xanh xuất hiện mấy lần nếu chỉ có đỏ và xanh?`,
        total - red,
        [red, total],
        `${total} - ${red} = ${total - red}.`,
        rng,
      );
    }
    return textQ(
      'g4-probability',
      'grade4-statistics',
      difficulty,
      'Xúc xắc 1–6. Mặt 6 là sự kiện:',
      'có thể',
      ['chắc chắn', 'không thể', 'luôn luôn'],
      'Mặt 6 có thể xuất hiện.',
      rng,
    );
  }),
];
