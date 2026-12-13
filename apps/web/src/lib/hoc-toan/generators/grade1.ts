import type { LearningQuestion, QuestionDifficulty } from '../service';
import {
  arithmeticGenerator,
  randomInt,
  shuffled,
  type GeneratorRng,
  type QuestionGenerator,
} from './types';

function makeNumeric(
  id: string,
  skillId: string,
  difficulty: QuestionDifficulty,
  prompt: string,
  answer: number,
  distractors: number[],
  explanation: string,
  rng: GeneratorRng,
): LearningQuestion {
  const values = [...new Set([answer, ...distractors.filter((n) => n >= 0)].map(String))];
  for (let pad = 1; values.length < 4 && pad < 50; pad += 1) {
    const candidate = String(answer + pad);
    if (!values.includes(candidate)) values.push(candidate);
  }
  const options = shuffled(values.slice(0, 4), rng);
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

function makeText(
  id: string,
  skillId: string,
  difficulty: QuestionDifficulty,
  prompt: string,
  answer: string,
  distractors: string[],
  explanation: string,
  rng: GeneratorRng,
): LearningQuestion {
  const values = [...new Set([answer, ...distractors].filter(Boolean))].slice(0, 4);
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

const COUNT_ITEMS = ['🍎', '⭐', '🌸', '🐥', '🎈', '✏️'] as const;
const WEEKDAYS = [
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
  'Chủ nhật',
] as const;

export const grade1Generators: QuestionGenerator[] = [
  {
    id: 'g1-count-10',
    grade: 1,
    skillId: 'grade1-numbers-10',
    generate(difficulty, rng) {
      const max = difficulty === 'basic' ? 5 : 10;
      const count = randomInt(rng, 1, max);
      const icon = COUNT_ITEMS[randomInt(rng, 0, COUNT_ITEMS.length - 1)]!;
      return makeNumeric(
        'g1-count-10',
        'grade1-numbers-10',
        difficulty,
        `Đếm xem có bao nhiêu hình: ${icon.repeat(count)}`,
        count,
        [Math.max(0, count - 1), Math.min(10, count + 1), Math.min(10, count + 2)],
        `Đếm lần lượt từ 1 đến ${count}: có tất cả ${count} hình.`,
        rng,
      );
    },
  },
  {
    id: 'g1-compare-10',
    grade: 1,
    skillId: 'grade1-numbers-10',
    generate(difficulty, rng) {
      const max = difficulty === 'basic' ? 5 : 10;
      const a = randomInt(rng, 0, max);
      const b = randomInt(rng, 0, max);
      const sign = a > b ? '>' : a < b ? '<' : '=';
      return makeText(
        'g1-compare-10',
        'grade1-numbers-10',
        difficulty,
        `Chọn dấu thích hợp: ${a} ... ${b}`,
        sign,
        ['>', '<', '='].filter((s) => s !== sign),
        `${a} ${sign} ${b}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-split-10',
    grade: 1,
    skillId: 'grade1-numbers-10',
    generate(difficulty, rng) {
      const total = randomInt(rng, difficulty === 'basic' ? 3 : 6, 10);
      const part1 = randomInt(rng, 1, total - 1);
      const part2 = total - part1;
      return makeNumeric(
        'g1-split-10',
        'grade1-numbers-10',
        difficulty,
        `Số ${total} gồm ${part1} và mấy?`,
        part2,
        [part2 + 1, Math.max(0, part2 - 1), total],
        `${total} gồm ${part1} và ${part2} vì ${part1} + ${part2} = ${total}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-order-10',
    grade: 1,
    skillId: 'grade1-numbers-10',
    generate(difficulty, rng) {
      const nums = new Set<number>();
      while (nums.size < 4) nums.add(randomInt(rng, 0, 10));
      const arr = [...nums];
      const askMax = rng() < 0.5;
      const answer = askMax ? Math.max(...arr) : Math.min(...arr);
      const distractors = arr.filter((n) => n !== answer);
      return makeNumeric(
        'g1-order-10',
        'grade1-numbers-10',
        difficulty,
        `Trong các số ${arr.join(', ')}, số nào ${askMax ? 'lớn nhất' : 'bé nhất'}?`,
        answer,
        distractors,
        `Sắp xếp từ bé đến lớn: ${[...arr].sort((x, y) => x - y).join(', ')}. Số ${askMax ? 'lớn nhất' : 'bé nhất'} là ${answer}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-shape-2d',
    grade: 1,
    skillId: 'grade1-geometry',
    generate(difficulty, rng) {
      const items = [
        {
          name: 'hình vuông',
          clue: '4 cạnh bằng nhau và 4 góc vuông',
          object: 'mặt đồng hồ treo tường hình vuông',
        },
        { name: 'hình tròn', clue: 'đường viền cong khép kín, lăn được', object: 'chiếc đĩa tròn' },
        {
          name: 'hình tam giác',
          clue: 'có đúng 3 cạnh và 3 đỉnh',
          object: 'biển báo giao thông tam giác',
        },
        {
          name: 'hình chữ nhật',
          clue: 'có 2 cạnh dài bằng nhau và 2 cạnh ngắn bằng nhau',
          object: 'trang vở học sinh',
        },
      ];
      const target = items[randomInt(rng, 0, items.length - 1)]!;
      const wrong = items.filter((item) => item.name !== target.name).map((item) => item.name);
      const prompt =
        difficulty === 'basic'
          ? `Đồ vật "${target.object}" có dạng hình gì?`
          : `Hình nào có đặc điểm: ${target.clue}?`;
      return makeText(
        'g1-shape-2d',
        'grade1-geometry',
        difficulty,
        prompt,
        target.name,
        wrong,
        `Đó là ${target.name}.`,
        rng,
      );
    },
  },
  arithmeticGenerator('g1-add-10', 1, 'grade1-arithmetic', '+', 10),
  arithmeticGenerator('g1-sub-10', 1, 'grade1-arithmetic', '-', 10),
  {
    id: 'g1-addsub-10-mixed',
    grade: 1,
    skillId: 'grade1-arithmetic',
    generate(difficulty, rng) {
      const a = randomInt(rng, 2, 7);
      const b = randomInt(rng, 1, 10 - a);
      const c = randomInt(rng, 1, a + b - 1);
      const answer = a + b - c;
      return makeNumeric(
        'g1-addsub-10-mixed',
        'grade1-arithmetic',
        difficulty,
        `Tính từ trái sang phải: ${a} + ${b} - ${c} = ?`,
        answer,
        [answer + 1, Math.max(0, answer - 1), answer + 2],
        `${a} + ${b} = ${a + b}, rồi ${a + b} - ${c} = ${answer}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-solid-3d',
    grade: 1,
    skillId: 'grade1-geometry',
    generate(difficulty, rng) {
      const items = [
        {
          object: 'viên xúc xắc',
          shape: 'Khối lập phương',
          wrong: ['Khối hộp chữ nhật', 'Hình tròn', 'Hình tam giác'],
        },
        {
          object: 'hộp sữa tươi chữ nhật',
          shape: 'Khối hộp chữ nhật',
          wrong: ['Khối lập phương', 'Hình vuông', 'Hình tròn'],
        },
        {
          object: 'hộp quà 6 mặt đều là hình vuông',
          shape: 'Khối lập phương',
          wrong: ['Khối hộp chữ nhật', 'Hình chữ nhật', 'Hình vuông'],
        },
        {
          object: 'quyển sách Toán 1',
          shape: 'Khối hộp chữ nhật',
          wrong: ['Khối lập phương', 'Hình tam giác', 'Hình tròn'],
        },
      ];
      const item = items[randomInt(rng, 0, items.length - 1)]!;
      return makeText(
        'g1-solid-3d',
        'grade1-geometry',
        difficulty,
        `${item.object.charAt(0).toUpperCase() + item.object.slice(1)} có dạng khối hình nào?`,
        item.shape,
        item.wrong,
        `${item.object} có dạng ${item.shape.toLocaleLowerCase('vi')}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-tens-ones',
    grade: 1,
    skillId: 'grade1-numbers-100',
    generate(difficulty, rng) {
      const tens = randomInt(rng, 1, 9);
      const ones = randomInt(rng, difficulty === 'basic' ? 0 : 1, 9);
      const value = tens * 10 + ones;
      return makeNumeric(
        'g1-tens-ones',
        'grade1-numbers-100',
        difficulty,
        `Số gồm ${tens} chục và ${ones} đơn vị là số nào?`,
        value,
        [ones * 10 + tens, value + 10, Math.max(10, value - 1)],
        `${tens} chục và ${ones} đơn vị ghép thành số ${value}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-read-write-100',
    grade: 1,
    skillId: 'grade1-numbers-100',
    generate(difficulty, rng) {
      const samples: Array<[number, string]> = [
        [15, 'mười lăm'],
        [21, 'hai mươi mốt'],
        [24, 'hai mươi tư'],
        [25, 'hai mươi lăm'],
        [31, 'ba mươi mốt'],
        [45, 'bốn mươi lăm'],
        [54, 'năm mươi tư'],
        [61, 'sáu mươi mốt'],
        [75, 'bảy mươi lăm'],
        [84, 'tám mươi tư'],
        [95, 'chín mươi lăm'],
      ];
      const [num, words] = samples[randomInt(rng, 0, samples.length - 1)]!;
      const tens = Math.floor(num / 10);
      const ones = num % 10;
      const wrong = [ones * 10 + tens, num + 10, Math.max(10, num - 10)].map(String);
      return makeText(
        'g1-read-write-100',
        'grade1-numbers-100',
        difficulty,
        `Số "${words}" được viết là:`,
        String(num),
        wrong,
        `"${words}" gồm ${tens} chục và ${ones} đơn vị nên viết là ${num}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-compare-100',
    grade: 1,
    skillId: 'grade1-numbers-100',
    generate(difficulty, rng) {
      const a = randomInt(rng, 10, 99);
      const b =
        difficulty === 'challenge'
          ? Math.floor(a / 10) * 10 + randomInt(rng, 0, 9)
          : randomInt(rng, 10, 99);
      const sign = a > b ? '>' : a < b ? '<' : '=';
      return makeText(
        'g1-compare-100',
        'grade1-numbers-100',
        difficulty,
        `So sánh hai số: ${a} ... ${b}`,
        sign,
        ['>', '<', '='].filter((s) => s !== sign),
        `So sánh hàng chục trước, rồi hàng đơn vị: ${a} ${sign} ${b}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-length-cm',
    grade: 1,
    skillId: 'grade1-measurement',
    generate(difficulty, rng) {
      const start = difficulty === 'challenge' ? randomInt(rng, 1, 4) : 0;
      const len = randomInt(rng, 3, 12);
      const end = start + len;
      const prompt =
        start === 0
          ? `Bút chì đặt từ vạch 0 cm đến vạch ${end} cm trên thước. Bút chì dài mấy xăng-ti-mét?`
          : `Cục tẩy đặt từ vạch ${start} cm đến vạch ${end} cm trên thước. Cục tẩy dài mấy cm?`;
      return makeNumeric(
        'g1-length-cm',
        'grade1-measurement',
        difficulty,
        prompt,
        len,
        [end, len + 1, Math.max(1, len - 1)],
        start === 0
          ? `Đầu kia ở vạch ${end} cm nên dài ${len} cm.`
          : `Độ dài là ${end} - ${start} = ${len} cm.`,
        rng,
      );
    },
  },
  {
    id: 'g1-add-no-carry-100',
    grade: 1,
    skillId: 'grade1-arithmetic-100',
    generate(difficulty, rng) {
      const t1 = randomInt(rng, 1, 6);
      const o1 = randomInt(rng, 1, 7);
      const t2 = difficulty === 'basic' ? 0 : randomInt(rng, 1, 9 - t1);
      const o2 = randomInt(rng, 1, 9 - o1);
      const a = t1 * 10 + o1;
      const b = t2 * 10 + o2;
      const ans = a + b;
      return makeNumeric(
        'g1-add-no-carry-100',
        'grade1-arithmetic-100',
        difficulty,
        `Tính nhẩm / đặt tính (không nhớ): ${a} + ${b} = ?`,
        ans,
        [ans + 10, ans - 10, ans + 1],
        `Cộng hàng đơn vị ${o1} + ${o2} = ${o1 + o2}, cộng hàng chục ${t1} + ${t2} = ${t1 + t2}. Kết quả: ${ans}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-sub-no-carry-100',
    grade: 1,
    skillId: 'grade1-arithmetic-100',
    generate(difficulty, rng) {
      const t1 = randomInt(rng, 2, 9);
      const o1 = randomInt(rng, 2, 9);
      const t2 = difficulty === 'basic' ? 0 : randomInt(rng, 1, t1 - 1);
      const o2 = randomInt(rng, 1, o1);
      const a = t1 * 10 + o1;
      const b = t2 * 10 + o2;
      const ans = a - b;
      return makeNumeric(
        'g1-sub-no-carry-100',
        'grade1-arithmetic-100',
        difficulty,
        `Tính nhẩm / đặt tính (không nhớ): ${a} - ${b} = ?`,
        ans,
        [ans + 10, Math.max(0, ans - 10), ans + 1],
        `Trừ hàng đơn vị ${o1} - ${o2} = ${o1 - o2}, trừ hàng chục ${t1} - ${t2} = ${t1 - t2}. Kết quả: ${ans}.`,
        rng,
      );
    },
  },
  {
    id: 'g1-word-100',
    grade: 1,
    skillId: 'grade1-arithmetic-100',
    generate(difficulty, rng) {
      const a = randomInt(rng, 12, 35);
      const b = randomInt(rng, 10, 24);
      if (rng() < 0.5) {
        const o1 = a % 10;
        const o2 = Math.min(9 - o1, b % 10);
        const fixedB = Math.floor(b / 10) * 10 + o2;
        const ans = a + fixedB;
        return makeNumeric(
          'g1-word-100',
          'grade1-arithmetic-100',
          difficulty,
          `Lan có ${a} nhãn vở, Mai có ${fixedB} nhãn vở. Cả hai bạn có tất cả bao nhiêu nhãn vở?`,
          ans,
          [ans + 10, Math.abs(a - fixedB), ans + 1],
          `Cả hai bạn có: ${a} + ${fixedB} = ${ans} (nhãn vở).`,
          rng,
        );
      }
      const o2 = randomInt(rng, 1, a % 10 || 1);
      const fixedB = randomInt(rng, 1, Math.floor(a / 10)) * 10 + o2;
      const subB = Math.min(a - 1, fixedB);
      const ans = a - subB;
      return makeNumeric(
        'g1-word-100',
        'grade1-arithmetic-100',
        difficulty,
        `Trong rổ có ${a} quả cam, mẹ lấy ra ${subB} quả cam. Trong rổ còn lại bao nhiêu quả cam?`,
        ans,
        [a + subB, ans + 1, ans + 10],
        `Số quả cam còn lại là: ${a} - ${subB} = ${ans} (quả).`,
        rng,
      );
    },
  },
  {
    id: 'g1-clock-exact',
    grade: 1,
    skillId: 'grade1-time',
    generate(difficulty, rng) {
      const hour = randomInt(rng, 1, 12);
      const answer = `${hour} giờ`;
      const wrong = [
        `${hour === 12 ? 1 : hour + 1} giờ`,
        `${hour === 1 ? 12 : hour - 1} giờ`,
        '12 giờ',
      ].filter((w) => w !== answer);
      if (wrong.length < 3) wrong.push(`${(hour + 2) % 12 || 12} giờ`);
      return makeText(
        'g1-clock-exact',
        'grade1-time',
        difficulty,
        `Trên đồng hồ, kim dài chỉ đúng số 12 và kim ngắn chỉ đúng số ${hour}. Lúc đó là mấy giờ?`,
        answer,
        wrong,
        `Khi kim dài chỉ số 12 và kim ngắn chỉ số ${hour}, đồng hồ chỉ đúng ${hour} giờ.`,
        rng,
      );
    },
  },
  {
    id: 'g1-weekday',
    grade: 1,
    skillId: 'grade1-time',
    generate(difficulty, rng) {
      const idx = randomInt(rng, 0, WEEKDAYS.length - 1);
      const today = WEEKDAYS[idx]!;
      const askTomorrow = difficulty !== 'challenge' ? true : rng() < 0.5;
      const targetIdx = askTomorrow ? (idx + 1) % 7 : (idx + 6) % 7;
      const answer = WEEKDAYS[targetIdx]!;
      const wrong = WEEKDAYS.filter((day) => day !== answer && day !== today).slice(0, 3);
      return makeText(
        'g1-weekday',
        'grade1-time',
        difficulty,
        `Hôm nay là ${today}. ${askTomorrow ? 'Ngày mai' : 'Hôm qua'} là thứ mấy?`,
        answer,
        wrong,
        `Thứ tự 7 ngày trong tuần: Thứ Hai → ... → Chủ nhật. ${askTomorrow ? 'Sau' : 'Trước'} ${today} là ${answer}.`,
        rng,
      );
    },
  },
];
