import type { LearningQuestion, QuestionDifficulty } from '../service';
import {
  arithmeticGenerator,
  randomInt,
  shuffled,
  type GeneratorRng,
  type QuestionGenerator,
} from './types';

function build(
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

function buildText(
  id: string,
  skillId: string,
  difficulty: QuestionDifficulty,
  prompt: string,
  answer: string,
  wrongAnswers: string[],
  explanation: string,
  rng: GeneratorRng,
): LearningQuestion {
  const values = [...new Set([answer, ...wrongAnswers].filter(Boolean))];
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

function mixGenerators(
  id: string,
  first: QuestionGenerator,
  second: QuestionGenerator,
): QuestionGenerator {
  return {
    id,
    grade: 2,
    skillId: first.skillId,
    generate(difficulty, rng) {
      const source = rng() < 0.5 ? first : second;
      return {
        ...source.generate(difficulty, rng),
        id: `${id}-${Math.floor(rng() * 1_000_000)}`,
        skillId: source.skillId,
      };
    },
  };
}

function addWithin20(): QuestionGenerator {
  return {
    id: 'g2-add-20',
    grade: 2,
    skillId: 'grade2-add-sub-20',
    generate(difficulty, rng) {
      const max = difficulty === 'basic' ? 14 : difficulty === 'standard' ? 17 : 20;
      const a = randomInt(rng, 6, Math.min(9, max - 2));
      const minB = Math.max(2, 11 - a);
      const maxB = Math.max(minB, Math.min(9, max - a));
      const b = randomInt(rng, minB, maxB);
      return build(
        'g2-add-20',
        'grade2-add-sub-20',
        difficulty,
        `${a} + ${b} = ?`,
        a + b,
        [a + b + 1, a + b - 1, a + b + 2],
        `${a} + ${b} = ${a + b}.`,
        rng,
      );
    },
  };
}

function subWithin20(): QuestionGenerator {
  return {
    id: 'g2-sub-20',
    grade: 2,
    skillId: 'grade2-add-sub-20',
    generate(difficulty, rng) {
      const max = difficulty === 'basic' ? 14 : difficulty === 'standard' ? 17 : 20;
      const a = randomInt(rng, 11, max);
      const b = randomInt(rng, Math.max(2, a - 9), 9);
      return build(
        'g2-sub-20',
        'grade2-add-sub-20',
        difficulty,
        `${a} - ${b} = ?`,
        a - b,
        [a - b + 1, a - b - 1, a - b + 2],
        `${a} - ${b} = ${a - b}.`,
        rng,
      );
    },
  };
}

function addCarry100(): QuestionGenerator {
  return {
    id: 'g2-add-carry-100',
    grade: 2,
    skillId: 'grade2-add-sub-100',
    generate(difficulty, rng) {
      const maxTens = difficulty === 'basic' ? 3 : difficulty === 'standard' ? 6 : 8;
      const tens = randomInt(rng, 1, maxTens);
      const ones = randomInt(rng, 5, 9);
      const a = tens * 10 + ones;
      const b = randomInt(rng, 10 - ones, 9);
      return build(
        'g2-add-carry-100',
        'grade2-add-sub-100',
        difficulty,
        `${a} + ${b} = ?`,
        a + b,
        [a + b + 10, a + b - 10, a + b + 1],
        `${a} + ${b} = ${a + b}.`,
        rng,
      );
    },
  };
}

function subCarry100(): QuestionGenerator {
  return {
    id: 'g2-sub-carry-100',
    grade: 2,
    skillId: 'grade2-add-sub-100',
    generate(difficulty, rng) {
      const minTens = difficulty === 'basic' ? 3 : 4;
      const tens = randomInt(rng, minTens, 9);
      const ones = randomInt(rng, 0, 4);
      const a = tens * 10 + ones;
      const b = randomInt(rng, ones + 1, 9);
      return build(
        'g2-sub-carry-100',
        'grade2-add-sub-100',
        difficulty,
        `${a} - ${b} = ?`,
        a - b,
        [a - b + 10, a - b - 10, a - b + 1],
        `${a} - ${b} = ${a - b}.`,
        rng,
      );
    },
  };
}

function mulBy(factor: number): QuestionGenerator {
  return {
    id: `g2-mul-${factor}`,
    grade: 2,
    skillId: 'grade2-multiplication',
    generate(difficulty, rng) {
      const limit = difficulty === 'basic' ? 5 : difficulty === 'standard' ? 8 : 10;
      const a = randomInt(rng, 1, limit);
      return build(
        `g2-mul-${factor}`,
        'grade2-multiplication',
        difficulty,
        `${a} × ${factor} = ?`,
        a * factor,
        [a * factor + factor, a * factor - factor, a * factor + 1],
        `${a} × ${factor} = ${a * factor}.`,
        rng,
      );
    },
  };
}

function divBy(divisor: number): QuestionGenerator {
  return {
    id: `g2-div-${divisor}`,
    grade: 2,
    skillId: 'grade2-division',
    generate(difficulty, rng) {
      const limit = difficulty === 'basic' ? 5 : difficulty === 'standard' ? 8 : 10;
      const q = randomInt(rng, 2, limit);
      const a = divisor * q;
      return build(
        `g2-div-${divisor}`,
        'grade2-division',
        difficulty,
        `${a} : ${divisor} = ?`,
        q,
        [q + 1, q - 1, q + 2],
        `${a} : ${divisor} = ${q}.`,
        rng,
      );
    },
  };
}

function numbersTo1000(): QuestionGenerator {
  return {
    id: 'g2-numbers-1000',
    grade: 2,
    skillId: 'grade2-numbers-1000',
    generate(difficulty, rng) {
      const maxHundreds = difficulty === 'basic' ? 4 : difficulty === 'standard' ? 7 : 9;
      const hundreds = randomInt(rng, 1, maxHundreds);
      const tens = randomInt(rng, 0, 9);
      const units = randomInt(rng, 0, 9);
      const value = hundreds * 100 + tens * 10 + units;
      return build(
        'g2-numbers-1000',
        'grade2-numbers-1000',
        difficulty,
        `Số gồm ${hundreds} trăm, ${tens} chục và ${units} đơn vị là:`,
        value,
        [value + 10, value - 10, value + 100],
        `${hundreds} trăm, ${tens} chục, ${units} đơn vị viết là ${value}.`,
        rng,
      );
    },
  };
}

function addWithin1000(): QuestionGenerator {
  return {
    id: 'g2-add-1000',
    grade: 2,
    skillId: 'grade2-add-sub-1000',
    generate(difficulty, rng) {
      const min = difficulty === 'basic' ? 100 : 150;
      const a = randomInt(rng, min, 480);
      const b = randomInt(rng, min, Math.max(min, 980 - a));
      return build(
        'g2-add-1000',
        'grade2-add-sub-1000',
        difficulty,
        `${a} + ${b} = ?`,
        a + b,
        [a + b + 10, a + b - 10, a + b + 100],
        `${a} + ${b} = ${a + b}.`,
        rng,
      );
    },
  };
}

function subWithin1000(): QuestionGenerator {
  return {
    id: 'g2-sub-1000',
    grade: 2,
    skillId: 'grade2-add-sub-1000',
    generate(difficulty, rng) {
      const a = randomInt(rng, 320, 900);
      const b = randomInt(rng, 100, Math.max(100, a - 120));
      return build(
        'g2-sub-1000',
        'grade2-add-sub-1000',
        difficulty,
        `${a} - ${b} = ?`,
        a - b,
        [a - b + 10, a - b - 10, a - b + 100],
        `${a} - ${b} = ${a - b}.`,
        rng,
      );
    },
  };
}

function compareNumbers(id: string, skillId: string, min: number, max: number): QuestionGenerator {
  return {
    id,
    grade: 2,
    skillId,
    generate(difficulty, rng) {
      const a = randomInt(rng, min, max);
      const b = randomInt(rng, min, max);
      const answer = a > b ? '>' : a < b ? '<' : '=';
      const others =
        a === b ? ['>', '<', 'không so sánh được'] : ['=', a > b ? '<' : '>', 'không so sánh được'];
      return buildText(
        id,
        skillId,
        difficulty,
        `Điền dấu thích hợp: ${a} ... ${b}`,
        answer,
        others,
        `So sánh ${a} và ${b}: ${a} ${answer} ${b}.`,
        rng,
      );
    },
  };
}

function nextOrPrevious(): QuestionGenerator {
  return {
    id: 'g2-next-prev-100',
    grade: 2,
    skillId: 'grade2-numbers-100',
    generate(difficulty, rng) {
      const n = randomInt(rng, 11, 99);
      const isNext = rng() < 0.5;
      const answer = isNext ? n + 1 : n - 1;
      return build(
        'g2-next-prev-100',
        'grade2-numbers-100',
        difficulty,
        `Số ${isNext ? 'liền sau' : 'liền trước'} của ${n} là:`,
        answer,
        [isNext ? n - 1 : n + 1, n + 10, n],
        `Số ${isNext ? 'liền sau' : 'liền trước'} của ${n} là ${answer}.`,
        rng,
      );
    },
  };
}

function readThreeDigitNumber(): QuestionGenerator {
  return {
    id: 'g2-read-write-1000',
    grade: 2,
    skillId: 'grade2-numbers-1000',
    generate(difficulty, rng) {
      const hundreds = randomInt(rng, 1, 9);
      const tens = randomInt(rng, 0, 9);
      const units = randomInt(rng, 0, 9);
      const value = hundreds * 100 + tens * 10 + units;
      const total = `${hundreds * 100} + ${tens * 10} + ${units}`;
      return buildText(
        'g2-read-write-1000',
        'grade2-numbers-1000',
        difficulty,
        `Viết ${value} thành tổng các trăm, chục, đơn vị:`,
        total,
        [
          `${hundreds * 100} + ${tens * 10}`,
          `${hundreds * 100} + ${units}`,
          `${hundreds} + ${tens * 10} + ${units}`,
        ],
        `${value} = ${total}.`,
        rng,
      );
    },
  };
}

function addCarry1000(): QuestionGenerator {
  return {
    id: 'g2-add-carry-1000',
    grade: 2,
    skillId: 'grade2-add-sub-1000',
    generate(difficulty, rng) {
      const a = randomInt(rng, 120, 480);
      const b = randomInt(rng, 120, Math.max(120, 990 - a));
      return build(
        'g2-add-carry-1000',
        'grade2-add-sub-1000',
        difficulty,
        `${a} + ${b} = ?`,
        a + b,
        [a + b + 10, a + b - 10, a + b + 100],
        `${a} + ${b} = ${a + b}.`,
        rng,
      );
    },
  };
}

function subCarry1000(): QuestionGenerator {
  return {
    id: 'g2-sub-carry-1000',
    grade: 2,
    skillId: 'grade2-add-sub-1000',
    generate(difficulty, rng) {
      const a = randomInt(rng, 320, 900);
      const b = randomInt(rng, 100, Math.max(100, a - 50));
      return build(
        'g2-sub-carry-1000',
        'grade2-add-sub-1000',
        difficulty,
        `${a} - ${b} = ?`,
        a - b,
        [a - b + 10, a - b - 10, a - b + 100],
        `${a} - ${b} = ${a - b}.`,
        rng,
      );
    },
  };
}

function mulMixed(): QuestionGenerator {
  return {
    id: 'g2-mul-mixed',
    grade: 2,
    skillId: 'grade2-multiplication',
    generate(difficulty, rng) {
      const factor = rng() < 0.5 ? 2 : 5;
      const limit = difficulty === 'basic' ? 5 : difficulty === 'standard' ? 8 : 10;
      const a = randomInt(rng, 1, limit);
      return build(
        'g2-mul-mixed',
        'grade2-multiplication',
        difficulty,
        `${a} × ${factor} = ?`,
        a * factor,
        [a * factor + factor, a * factor - factor, a + factor],
        `${a} × ${factor} = ${a * factor}.`,
        rng,
      );
    },
  };
}

function divMixed(): QuestionGenerator {
  return {
    id: 'g2-div-mixed',
    grade: 2,
    skillId: 'grade2-division',
    generate(difficulty, rng) {
      const divisor = rng() < 0.5 ? 2 : 5;
      const limit = difficulty === 'basic' ? 5 : difficulty === 'standard' ? 8 : 10;
      const quotient = randomInt(rng, 2, limit);
      const value = divisor * quotient;
      return build(
        'g2-div-mixed',
        'grade2-division',
        difficulty,
        `${value} : ${divisor} = ?`,
        quotient,
        [quotient + 1, quotient - 1, quotient + 2],
        `${value} : ${divisor} = ${quotient}.`,
        rng,
      );
    },
  };
}

function lengthConversion(): QuestionGenerator {
  return {
    id: 'g2-length-convert',
    grade: 2,
    skillId: 'grade2-length-money',
    generate(difficulty, rng) {
      const n = randomInt(rng, 2, 9);
      const variant = randomInt(rng, 0, 2);
      const pairs = [
        {
          prompt: `${n} m bằng bao nhiêu đề-xi-mét?`,
          answer: `${n * 10} dm`,
          wrong: [`${n} dm`, `${n * 100} dm`, `${n * 10} cm`],
          explanation: `1 m = 10 dm nên ${n} m = ${n * 10} dm.`,
        },
        {
          prompt: `${n} dm bằng bao nhiêu xăng-ti-mét?`,
          answer: `${n * 10} cm`,
          wrong: [`${n} cm`, `${n * 100} cm`, `${n * 10} dm`],
          explanation: `1 dm = 10 cm nên ${n} dm = ${n * 10} cm.`,
        },
        {
          prompt: `${n} m bằng bao nhiêu xăng-ti-mét?`,
          answer: `${n * 100} cm`,
          wrong: [`${n * 10} cm`, `${n} cm`, `${n * 100} dm`],
          explanation: `1 m = 100 cm nên ${n} m = ${n * 100} cm.`,
        },
      ];
      const item = pairs[variant]!;
      return buildText(
        'g2-length-convert',
        'grade2-length-money',
        difficulty,
        item.prompt,
        item.answer,
        item.wrong,
        item.explanation,
        rng,
      );
    },
  };
}

function moneyTotal(): QuestionGenerator {
  return {
    id: 'g2-money',
    grade: 2,
    skillId: 'grade2-length-money',
    generate(difficulty, rng) {
      const format = (value: number) =>
        `${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} đồng`;
      const notes = [1000, 2000, 5000];
      const a = notes[randomInt(rng, 0, notes.length - 1)]!;
      const b = notes[randomInt(rng, 0, notes.length - 1)]!;
      const answer = format(a + b);
      return buildText(
        'g2-money',
        'grade2-length-money',
        difficulty,
        `${format(a)} + ${format(b)} = ?`,
        answer,
        [format(a + b + 1000), format(Math.abs(a - b)), format(Math.max(1000, a + b - 1000))],
        `${a} + ${b} = ${a + b} đồng.`,
        rng,
      );
    },
  };
}

function clockReading(): QuestionGenerator {
  return {
    id: 'g2-clock',
    grade: 2,
    skillId: 'grade2-time',
    generate(difficulty, rng) {
      if (rng() < 0.5) {
        const hour = randomInt(rng, 13, 23);
        const answer = `${hour - 12} giờ chiều`;
        return buildText(
          'g2-clock',
          'grade2-time',
          difficulty,
          `${hour} giờ còn gọi là mấy giờ?`,
          answer,
          [`${hour - 11} giờ chiều`, `${hour - 12} giờ sáng`, `${hour - 10} giờ tối`],
          `${hour} - 12 = ${hour - 12} nên ${hour} giờ là ${hour - 12} giờ chiều.`,
          rng,
        );
      }
      const number = randomInt(rng, 1, 11);
      return buildText(
        'g2-clock',
        'grade2-time',
        difficulty,
        `Kim dài chỉ số ${number} trên đồng hồ. Lúc đó là bao nhiêu phút?`,
        `${number * 5} phút`,
        [`${number * 10} phút`, `${number} phút`, `${number * 5 + 5} phút`],
        `Mỗi số trên đồng hồ ứng với 5 phút: ${number} × 5 = ${number * 5} phút.`,
        rng,
      );
    },
  };
}

export const grade2Generators: QuestionGenerator[] = [
  arithmeticGenerator('g2-add-100', 2, 'grade2-arithmetic', '+', 100),
  arithmeticGenerator('g2-sub-100', 2, 'grade2-arithmetic', '-', 100),
  addWithin20(),
  subWithin20(),
  addCarry100(),
  subCarry100(),
  mulBy(2),
  mulBy(5),
  divBy(2),
  divBy(5),
  numbersTo1000(),
  addWithin1000(),
  subWithin1000(),
  mixGenerators('g2-add-sub-20-mixed', addWithin20(), subWithin20()),
  mixGenerators('g2-add-sub-100-mixed', addCarry100(), subCarry100()),
  compareNumbers('g2-compare-100', 'grade2-compare-100', 10, 99),
  nextOrPrevious(),
  readThreeDigitNumber(),
  compareNumbers('g2-compare-1000', 'grade2-compare-1000', 100, 999),
  addCarry1000(),
  subCarry1000(),
  mulMixed(),
  divMixed(),
  lengthConversion(),
  moneyTotal(),
  clockReading(),
];
