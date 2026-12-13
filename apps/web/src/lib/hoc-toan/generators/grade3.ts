import type { LearningQuestion, QuestionDifficulty } from '../service';
import {
  arithmeticGenerator,
  randomInt,
  shuffled,
  type GeneratorRng,
  type QuestionGenerator,
} from './types';

const thousands = (value: number) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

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

function textQuestion(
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

function table(factor: number, operation: '×' | ':'): QuestionGenerator {
  const id = `g3-${operation === '×' ? 'mul' : 'div'}-${factor}`;
  const skillId = operation === '×' ? 'grade3-multiplication' : 'grade3-division';
  return {
    id,
    grade: 3,
    skillId,
    generate(difficulty, rng) {
      const limit = difficulty === 'basic' ? 5 : difficulty === 'standard' ? 8 : 10;
      const value = randomInt(rng, 2, limit);
      const answer = operation === '×' ? value * factor : value;
      const a = operation === '×' ? value : value * factor;
      const wrong =
        operation === '×'
          ? [answer + factor, answer - factor, answer + 1]
          : [answer + 1, answer + 2, answer - 1];
      return numeric(
        id,
        skillId,
        difficulty,
        `${a} ${operation} ${factor} = ?`,
        answer,
        wrong,
        `${a} ${operation} ${factor} = ${answer}.`,
        rng,
      );
    },
  };
}

function multiplication(id: string, min: number, max: number): QuestionGenerator {
  return {
    id,
    grade: 3,
    skillId: 'grade3-multiplication',
    generate(difficulty, rng) {
      const limit = difficulty === 'basic' ? Math.floor((min + max) / 2) : max;
      const a = randomInt(rng, min, limit);
      const b = randomInt(rng, 2, 9);
      return numeric(
        id,
        'grade3-multiplication',
        difficulty,
        `${a} × ${b} = ?`,
        a * b,
        [a * b + b, a * b - b, a * b + 1],
        `${a} × ${b} = ${a * b}.`,
        rng,
      );
    },
  };
}

function division(id: string, min: number, max: number): QuestionGenerator {
  return {
    id,
    grade: 3,
    skillId: 'grade3-division',
    generate(difficulty, rng) {
      const divisor = randomInt(rng, 2, 9);
      const limit = difficulty === 'basic' ? Math.floor((min + max) / 2) : max;
      const quotient = randomInt(rng, min, limit);
      const value = divisor * quotient;
      return numeric(
        id,
        'grade3-division',
        difficulty,
        `${thousands(value)} : ${divisor} = ?`,
        quotient,
        [quotient + 1, quotient - 1, quotient + 2],
        `${thousands(value)} : ${divisor} = ${quotient}.`,
        rng,
      );
    },
  };
}

function numbersWithDigits(
  id: string,
  digits: number,
  min: number,
  max: number,
): QuestionGenerator {
  return {
    id,
    grade: 3,
    skillId: 'grade3-numbers',
    generate(difficulty, rng) {
      const value = randomInt(rng, min, max);
      const digitParts = String(value).padStart(digits, '0').split('').map(Number);
      const nonZeroTerms = digitParts
        .map((digit, index) => ({ digit, place: 10 ** (digitParts.length - 1 - index) }))
        .filter((item) => item.digit > 0);
      const answer = nonZeroTerms
        .map((item) => `${item.digit} × ${thousands(item.place)}`)
        .join(' + ');
      const shiftedWrong = nonZeroTerms
        .map((item) => `${item.digit} × ${thousands(item.place * 10)}`)
        .join(' + ');
      const swappedWrong =
        nonZeroTerms.length > 1
          ? nonZeroTerms
              .map((item, idx) =>
                idx === 0
                  ? `${nonZeroTerms[1]!.digit} × ${thousands(item.place)}`
                  : idx === 1
                    ? `${nonZeroTerms[0]!.digit} × ${thousands(item.place)}`
                    : `${item.digit} × ${thousands(item.place)}`,
              )
              .join(' + ')
          : `${digitParts[0]} × ${thousands(10 ** Math.max(0, digitParts.length - 2))}`;
      const droppedWrong =
        nonZeroTerms.length > 1
          ? nonZeroTerms
              .slice(0, -1)
              .map((item) => `${item.digit} × ${thousands(item.place)}`)
              .join(' + ')
          : `${value + 10}`;
      const wrong = [
        shiftedWrong,
        swappedWrong !== answer ? swappedWrong : `${value + 10}`,
        droppedWrong !== answer ? droppedWrong : `${value + 100}`,
      ];
      return textQuestion(
        id,
        'grade3-numbers',
        difficulty,
        `Viết ${thousands(value)} thành tổng theo các hàng:`,
        answer,
        wrong,
        `${thousands(value)} = ${answer}.`,
        rng,
      );
    },
  };
}

function rounding(id: string, place: number, min: number, max: number): QuestionGenerator {
  return {
    id,
    grade: 3,
    skillId: 'grade3-rounding',
    generate(difficulty, rng) {
      const value = randomInt(rng, min, max);
      const answer = Math.round(value / place) * place;
      const unit =
        place >= 10000 ? 'chục nghìn' : place >= 1000 ? 'nghìn' : place >= 100 ? 'trăm' : 'chục';
      return numeric(
        id,
        'grade3-rounding',
        difficulty,
        `Làm tròn ${thousands(value)} đến hàng ${unit}:`,
        answer,
        [answer + place, answer - place, answer + place * 2],
        `Làm tròn ${thousands(value)} đến hàng ${unit} được ${thousands(answer)}.`,
        rng,
      );
    },
  };
}

const romanValues = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const romanText = [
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

function romanGenerator(): QuestionGenerator {
  return {
    id: 'g3-roman',
    grade: 3,
    skillId: 'grade3-roman',
    generate(difficulty, rng) {
      const index = randomInt(rng, 0, romanValues.length - 1);
      const others = romanValues.filter((_, i) => i !== index);
      return textQuestion(
        'g3-roman',
        'grade3-roman',
        difficulty,
        `Chữ số La Mã ${romanText[index]} có giá trị là:`,
        String(romanValues[index]),
        others.slice(0, 3).map(String),
        `${romanText[index]} = ${romanValues[index]}.`,
        rng,
      );
    },
  };
}

export const grade3Generators: QuestionGenerator[] = [
  arithmeticGenerator('g3-add-1000', 3, 'grade3-arithmetic', '+', 1000),
  arithmeticGenerator('g3-sub-1000', 3, 'grade3-arithmetic', '-', 1000),
  arithmeticGenerator('g3-add-10000', 3, 'grade3-arithmetic', '+', 10000),
  arithmeticGenerator('g3-sub-10000', 3, 'grade3-arithmetic', '-', 10000),
  arithmeticGenerator('g3-add-100000', 3, 'grade3-arithmetic', '+', 100000),
  arithmeticGenerator('g3-sub-100000', 3, 'grade3-arithmetic', '-', 100000),
  ...[3, 4, 6, 7, 8, 9].flatMap((factor) => [table(factor, '×'), table(factor, ':')]),
  multiplication('g3-mul-2digit', 11, 99),
  multiplication('g3-mul-1000', 101, 999),
  multiplication('g3-mul-10000', 1001, 9999),
  multiplication('g3-mul-100000', 10001, 99999),
  division('g3-div-1000', 21, 99),
  division('g3-div-10000', 101, 999),
  division('g3-div-100000', 1001, 9999),
  {
    id: 'g3-div-remainder',
    grade: 3,
    skillId: 'grade3-division',
    generate(difficulty, rng) {
      const divisor = randomInt(rng, 3, 9);
      const quotient = randomInt(rng, 2, 20);
      const remainder = randomInt(rng, 1, divisor - 1);
      const value = divisor * quotient + remainder;
      return textQuestion(
        'g3-div-remainder',
        'grade3-division',
        difficulty,
        `${value} : ${divisor} = ? (thương và số dư)`,
        `${quotient} dư ${remainder}`,
        [
          `${quotient + 1} dư ${remainder}`,
          `${quotient} dư ${remainder + 1}`,
          `${quotient - 1} dư ${remainder}`,
        ],
        `${value} = ${divisor} × ${quotient} + ${remainder}, số dư nhỏ hơn số chia.`,
        rng,
      );
    },
  },
  {
    id: 'g3-expression',
    grade: 3,
    skillId: 'grade3-expression',
    generate(difficulty, rng) {
      const a = randomInt(rng, 2, 9);
      const b = randomInt(rng, 2, 9);
      const c = randomInt(rng, 2, 6);
      return numeric(
        'g3-expression',
        'grade3-expression',
        difficulty,
        `Tính: ${a} + ${b} × ${c}`,
        a + b * c,
        [(a + b) * c, a + b * c + 1],
        `Nhân trước: ${b} × ${c} = ${b * c}, rồi ${a} + ${b * c} = ${a + b * c}.`,
        rng,
      );
    },
  },
  {
    id: 'g3-missing-side',
    grade: 3,
    skillId: 'grade3-geometry',
    generate(difficulty, rng) {
      const side = randomInt(rng, 3, 20);
      return numeric(
        'g3-missing-side',
        'grade3-geometry',
        difficulty,
        `Hình vuông có chu vi ${side * 4} cm. Một cạnh dài:`,
        side,
        [side * 2, side + 1],
        `Cạnh = chu vi : 4 = ${side * 4} : 4 = ${side} cm.`,
        rng,
      );
    },
  },
  {
    id: 'g3-convert-unit',
    grade: 3,
    skillId: 'grade3-measurement',
    generate(difficulty, rng) {
      const options = [
        { from: 'cm', to: 'mm', factor: 10 },
        { from: 'm', to: 'cm', factor: 100 },
        { from: 'kg', to: 'g', factor: 1000 },
        { from: 'l', to: 'ml', factor: 1000 },
      ];
      const item = options[randomInt(rng, 0, options.length - 1)]!;
      const n = randomInt(rng, 2, 9);
      return textQuestion(
        'g3-convert-unit',
        'grade3-measurement',
        difficulty,
        `${n} ${item.from} bằng bao nhiêu ${item.to}?`,
        `${n * item.factor} ${item.to}`,
        [
          `${n} ${item.to}`,
          `${n * item.factor + item.factor} ${item.to}`,
          `${Math.max(1, n * item.factor - item.factor)} ${item.to}`,
        ],
        `1 ${item.from} = ${item.factor} ${item.to} nên ${n} ${item.from} = ${n * item.factor} ${item.to}.`,
        rng,
      );
    },
  },
  {
    id: 'g3-temperature',
    grade: 3,
    skillId: 'grade3-measurement',
    generate(difficulty, rng) {
      const high = randomInt(rng, 5, 39);
      const low = randomInt(rng, -5, high - 1);
      return numeric(
        'g3-temperature',
        'grade3-measurement',
        difficulty,
        `Nhiệt độ ${high} °C cao hơn ${low} °C bao nhiêu độ?`,
        high - low,
        [high + Math.abs(low), high - low + 1],
        `${high} - (${low}) = ${high - low} °C.`,
        rng,
      );
    },
  },
  numbersWithDigits('g3-numbers-10000', 4, 1000, 9999),
  numbersWithDigits('g3-numbers-100000', 5, 10000, 99999),
  rounding('g3-round-10000', 100, 1000, 9999),
  rounding('g3-round-100000', 10000, 10000, 99999),
  romanGenerator(),
  {
    id: 'g3-perimeter-area',
    grade: 3,
    skillId: 'grade3-geometry',
    generate(difficulty, rng) {
      const length = randomInt(rng, 4, 20);
      const width = randomInt(rng, 2, Math.min(length - 1, 12));
      if (rng() < 0.5) {
        return numeric(
          'g3-perimeter-area',
          'grade3-geometry',
          difficulty,
          `Hình chữ nhật dài ${length} cm, rộng ${width} cm. Diện tích:`,
          length * width,
          [(length + width) * 2, length * width + 1],
          `Diện tích = ${length} × ${width} = ${length * width} cm².`,
          rng,
        );
      }
      return numeric(
        'g3-perimeter-area',
        'grade3-geometry',
        difficulty,
        `Hình chữ nhật dài ${length} cm, rộng ${width} cm. Chu vi:`,
        (length + width) * 2,
        [length * width, (length + width) * 2 + 2],
        `Chu vi = (${length} + ${width}) × 2 = ${(length + width) * 2} cm.`,
        rng,
      );
    },
  },
  {
    id: 'g3-clock',
    grade: 3,
    skillId: 'grade3-time',
    generate(difficulty, rng) {
      const hour = randomInt(rng, 1, 11);
      const minute = randomInt(rng, 1, 59);
      return textQuestion(
        'g3-clock',
        'grade3-time',
        difficulty,
        `${hour} giờ ${minute} phút. Còn mấy phút đến ${hour + 1} giờ?`,
        `${60 - minute} phút`,
        [`${minute} phút`, `${61 - minute} phút`, `${minute + 1} phút`],
        `60 - ${minute} = ${60 - minute} phút.`,
        rng,
      );
    },
  },
  {
    id: 'g3-calendar',
    grade: 3,
    skillId: 'grade3-time',
    generate(difficulty, rng) {
      const year = randomInt(rng, 2020, 2030);
      const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
      return numeric(
        'g3-calendar',
        'grade3-time',
        difficulty,
        `Năm ${year} có bao nhiêu ngày?`,
        leap ? 366 : 365,
        [leap ? 365 : 366, 360],
        leap ? `${year} là năm nhuận nên có 366 ngày.` : `${year} là năm thường nên có 365 ngày.`,
        rng,
      );
    },
  },
  {
    id: 'g3-money',
    grade: 3,
    skillId: 'grade3-money',
    generate(difficulty, rng) {
      const notes = [1000, 2000, 5000, 10000, 20000, 50000];
      const a = notes[randomInt(rng, 0, notes.length - 1)]!;
      const b = notes[randomInt(rng, 0, notes.length - 1)]!;
      return textQuestion(
        'g3-money',
        'grade3-money',
        difficulty,
        `${thousands(a)} đồng + ${thousands(b)} đồng = ?`,
        `${thousands(a + b)} đồng`,
        [
          `${thousands(a)} đồng`,
          `${thousands(a + b + 1000)} đồng`,
          `${thousands(Math.abs(a - b))} đồng`,
        ],
        `${thousands(a)} + ${thousands(b)} = ${thousands(a + b)} đồng.`,
        rng,
      );
    },
  },
  {
    id: 'g3-statistics',
    grade: 3,
    skillId: 'grade3-statistics',
    generate(difficulty, rng) {
      const a = randomInt(rng, 3, 12);
      const b = randomInt(rng, 2, a - 1);
      if (rng() < 0.5) {
        return numeric(
          'g3-statistics',
          'grade3-statistics',
          difficulty,
          `Bảng số liệu: xoài ${a} quả, táo ${b} quả. Xoài nhiều hơn mấy quả?`,
          a - b,
          [a + b, a - b + 1],
          `${a} - ${b} = ${a - b} quả.`,
          rng,
        );
      }
      return numeric(
        'g3-statistics',
        'grade3-statistics',
        difficulty,
        `Bảng số liệu: xoài ${a} quả, táo ${b} quả. Tổng số quả là:`,
        a + b,
        [a - b, a + b + 1],
        `${a} + ${b} = ${a + b} quả.`,
        rng,
      );
    },
  },
  {
    id: 'g3-probability',
    grade: 3,
    skillId: 'grade3-statistics',
    generate(difficulty, rng) {
      const variants = [
        () =>
          textQuestion(
            'g3-probability',
            'grade3-statistics',
            difficulty,
            'Tung đồng xu, mặt sấp hoặc mặt ngửa xuất hiện là sự kiện:',
            'có thể',
            ['chắc chắn sấp', 'không thể', 'chắc chắn ngửa'],
            'Mặt nào cũng có thể xuất hiện.',
            rng,
          ),
        () =>
          textQuestion(
            'g3-probability',
            'grade3-statistics',
            difficulty,
            'Xúc xắc có các mặt 1 đến 6. Ra mặt 7 là sự kiện:',
            'không thể',
            ['chắc chắn', 'có thể', 'luôn luôn'],
            'Không có mặt 7 trên xúc xắc.',
            rng,
          ),
      ];
      return variants[randomInt(rng, 0, variants.length - 1)]!();
    },
  },
];
