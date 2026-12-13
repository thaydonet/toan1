/* Tiện ích và khuôn câu hỏi dùng cho script nâng cấp Toán Lớp 4 (Sprint H6). */

export {
  deepClean,
  formatThousands,
  int,
  makeRng,
  numSpec,
  pick,
  shuffle,
  textSpec,
  toQuestion,
} from '../h4/helpers.mjs';

import { formatThousands, int, numSpec, pick, textSpec } from '../h4/helpers.mjs';

export function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

export function reduceFrac(n, d) {
  const g = gcd(n, d);
  return [n / g, d / g];
}

export const fracText = (n, d) => `${n}/${d}`;
export const fracLatex = (n, d) => `$\\frac{${n}}{${d}}$`;

export function sameFracValue(n1, d1, n2, d2) {
  return n1 * d2 === n2 * d1;
}

export function fractionSpec(prompt, n, d, explanation, extraCandidates = []) {
  const [rn, rd] = reduceFrac(n, d);
  const candidates = [
    ...extraCandidates,
    [rn + 1, rd],
    [rn, rd + 1],
    [rn + 1, rd + 1],
    [Math.max(1, rn - 1), rd],
    [rn, Math.max(1, rd - 1)],
    [rd, rn],
    [rn + 2, rd + 1],
  ];
  const wrong = [];
  for (const [wn, wd] of candidates) {
    if (wd <= 0 || wn < 0) continue;
    if (sameFracValue(wn, wd, rn, rd)) continue;
    const text = fracLatex(wn, wd);
    if (!wrong.includes(text)) wrong.push(text);
    if (wrong.length === 3) break;
  }
  return textSpec(prompt, fracLatex(rn, rd), wrong, explanation);
}

export function addWithin(min, max) {
  return (rng) => {
    const a = int(rng, min, Math.max(min, Math.floor(max / 2)));
    const b = int(rng, min, Math.max(min, max - a));
    return numSpec(
      `${formatThousands(a)} + ${formatThousands(b)} = ?`,
      a + b,
      `${formatThousands(a)} + ${formatThousands(b)} = ${formatThousands(a + b)}.`,
      [a + b + 1000, a + b + 1],
    );
  };
}

export function subWithin(max) {
  return (rng) => {
    const a = int(rng, Math.max(2, Math.floor(max / 3)), max);
    const b = int(rng, 1, a);
    return numSpec(
      `${formatThousands(a)} - ${formatThousands(b)} = ?`,
      a - b,
      `${formatThousands(a)} - ${formatThousands(b)} = ${formatThousands(a - b)}.`,
      [a - b + 1000, a - b + 1],
    );
  };
}

export function sumDiff() {
  return (rng) => {
    const small = int(rng, 12, 900);
    const large = small + int(rng, 2, 800);
    const total = large + small;
    const diff = large - small;
    if (rng() < 0.5) {
      return numSpec(
        `Hai số có tổng ${formatThousands(total)} và hiệu ${formatThousands(diff)}. Số lớn là:`,
        large,
        `Số lớn = (tổng + hiệu) : 2 = (${formatThousands(total)} + ${formatThousands(diff)}) : 2 = ${formatThousands(large)}.`,
        [small, total],
      );
    }
    return numSpec(
      `Hai số có tổng ${formatThousands(total)} và hiệu ${formatThousands(diff)}. Số bé là:`,
      small,
      `Số bé = (tổng - hiệu) : 2 = (${formatThousands(total)} - ${formatThousands(diff)}) : 2 = ${formatThousands(small)}.`,
      [large, total],
    );
  };
}

export function averageOf() {
  return (rng) => {
    const count = int(rng, 3, 5);
    const avg = int(rng, 12, 90);
    const deviations = [];
    let sumPrev = 0;
    for (let i = 0; i < count - 1; i += 1) {
      const d = int(rng, -8, 8);
      deviations.push(d);
      sumPrev += d;
    }
    deviations.push(-sumPrev);
    const values = deviations.map((d) => avg + d);
    if (values.some((v) => v <= 0)) return averageOf()(rng);
    return numSpec(
      `Tìm số trung bình cộng của các số ${values.join(', ')}:`,
      avg,
      `Tổng các số là ${values.reduce((s, v) => s + v, 0)}; trung bình cộng = tổng : ${count} = ${avg}.`,
      [avg + 1, avg + count],
    );
  };
}

export function expressionLetters() {
  return (rng) => {
    const a = int(rng, 3, 99);
    const b = int(rng, 4, 90);
    const c = int(rng, 2, 40);
    const value = a + b - c;
    const variants = [
      {
        prompt: `Tính giá trị biểu thức a + b - c với a = ${a}, b = ${b}, c = ${c}:`,
        answer: value,
        explanation: `${a} + ${b} - ${c} = ${value}.`,
      },
      {
        prompt: `Tính giá trị biểu thức (a + b) × 2 với a = ${a}, b = ${b}:`,
        answer: (a + b) * 2,
        explanation: `(${a} + ${b}) × 2 = ${(a + b) * 2}.`,
      },
      {
        prompt: `Tính giá trị biểu thức a × 3 + b với a = ${c}, b = ${b}:`,
        answer: c * 3 + b,
        explanation: `${c} × 3 + ${b} = ${c * 3 + b}.`,
      },
    ];
    const item = variants[int(rng, 0, variants.length - 1)];
    return numSpec(item.prompt, item.answer, item.explanation, [item.answer + 1, item.answer + 10]);
  };
}

export function threeStepProblem() {
  return (rng) => {
    const groups = int(rng, 3, 8);
    const each = int(rng, 12, 30);
    const sold = int(rng, 5, Math.floor((groups * each) / 2));
    const answer = groups * each - sold;
    return numSpec(
      `Một cửa hàng có ${groups} thùng, mỗi thùng ${each} chai nước. Đã bán ${sold} chai. Còn lại bao nhiêu chai?`,
      answer,
      `Bước 1: ${groups} × ${each} = ${groups * each} chai. Bước 2: ${groups * each} - ${sold} = ${answer} chai.`,
      [groups * each, answer + sold],
    );
  };
}

export function angleType() {
  return (rng) => {
    const ranges = [
      { min: 10, max: 80, label: 'góc nhọn' },
      { min: 100, max: 170, label: 'góc tù' },
    ];
    if (rng() < 0.25) {
      const angle = pick(rng, [90, 180]);
      const label = angle === 90 ? 'góc vuông' : 'góc bẹt';
      return textSpec(
        `Góc có số đo ${angle}° là:`,
        label,
        ['góc nhọn', 'góc tù', 'góc vuông', 'góc bẹt'].filter((item) => item !== label).slice(0, 3),
        `${angle}° tương ứng với ${label}.`,
      );
    }
    const range = pick(rng, ranges);
    const angle = int(rng, range.min, range.max);
    return textSpec(
      `Góc có số đo ${angle}° là:`,
      range.label,
      ['góc nhọn', 'góc vuông', 'góc tù', 'góc bẹt']
        .filter((item) => item !== range.label)
        .slice(0, 3),
      `Số đo ${angle}° ${angle < 90 ? 'nhỏ hơn' : 'lớn hơn'} 90° nên là ${range.label}.`,
    );
  };
}

const PLACE_NAMES = [
  'đơn vị',
  'chục',
  'trăm',
  'nghìn',
  'chục nghìn',
  'trăm nghìn',
  'triệu',
  'chục triệu',
  'trăm triệu',
];

export function digitValue() {
  return (rng) => {
    const exp = int(rng, 3, 8);
    const digits = Array.from({ length: exp + 1 }, () => int(rng, 0, 9));
    if (digits[exp] === 0) digits[exp] = int(rng, 1, 9);
    const value = digits.reduce((total, digit, index) => total + digit * 10 ** index, 0);
    const digit = digits[exp];
    return numSpec(
      `Trong số ${formatThousands(value)}, chữ số ${digit} ở hàng ${PLACE_NAMES[exp]} có giá trị là:`,
      digit * 10 ** exp,
      `Chữ số ${digit} ở hàng ${PLACE_NAMES[exp]} có giá trị ${digit} × ${10 ** exp} = ${formatThousands(digit * 10 ** exp)}.`,
      [digit, digit * 10 ** Math.max(0, exp - 1)],
    );
  };
}

export function roundLarge(place, min, max) {
  return (rng) => {
    const n = int(rng, min, max);
    const answer = Math.round(n / place) * place;
    const unit =
      place >= 100000
        ? 'trăm nghìn'
        : place >= 10000
          ? 'chục nghìn'
          : place >= 1000
            ? 'nghìn'
            : 'trăm';
    return numSpec(
      `Làm tròn số ${formatThousands(n)} đến hàng ${unit}:`,
      answer,
      `Xem chữ số ngay sau hàng ${unit}, làm tròn được ${formatThousands(answer)}.`,
      [answer + place, answer - place],
    );
  };
}

export function naturalSequence() {
  return (rng) => {
    const start = int(rng, 100, 900000);
    const step = pick(rng, [1, 10, 100, 1000]);
    const terms = [0, 1, 2, 3].map((i) => start + i * step);
    return numSpec(
      `Dãy số tự nhiên: ${terms.slice(0, 3).map(formatThousands).join(', ')}, ... Số tiếp theo là:`,
      terms[3],
      `Mỗi số sau hơn số trước ${formatThousands(step)} đơn vị nên số tiếp theo là ${formatThousands(terms[3])}.`,
      [terms[3] + step, terms[3] - step],
    );
  };
}

const MASS = [
  ['tấn', 'ki-lô-gam', 1000],
  ['tạ', 'ki-lô-gam', 100],
  ['yến', 'ki-lô-gam', 10],
  ['ki-lô-gam', 'gam', 1000],
];
const AREA = [
  ['mét vuông', 'đề-xi-mét vuông', 100],
  ['đề-xi-mét vuông', 'xăng-ti-mét vuông', 100],
  ['mét vuông', 'xăng-ti-mét vuông', 10000],
];
const TIME = [
  ['phút', 'giây', 60],
  ['giờ', 'phút', 60],
  ['thế kỉ', 'năm', 100],
];

function convertFrom(table, minN = 2, maxN = 9) {
  return (rng) => {
    const [from, to, factor] = pick(rng, table);
    const n = int(
      rng,
      minN,
      Math.min(maxN, from === 'mét vuông' && to === 'xăng-ti-mét vuông' ? 5 : maxN),
    );
    return textSpec(
      `${n} ${from} bằng bao nhiêu ${to}?`,
      `${formatThousands(n * factor)} ${to}`,
      [
        `${formatThousands(n)} ${to}`,
        `${formatThousands(n * factor + factor)} ${to}`,
        `${formatThousands(Math.max(factor, n * factor - factor))} ${to}`,
      ],
      `1 ${from} = ${formatThousands(factor)} ${to} nên ${n} ${from} = ${formatThousands(n * factor)} ${to}.`,
    );
  };
}

export const convertMass = (rng) => convertFrom(MASS)(rng);
export const convertArea = (rng) => convertFrom(AREA)(rng);
export const convertTime = (rng) => convertFrom(TIME)(rng);

export function mulBy10_100_1000() {
  return (rng) => {
    const factor = pick(rng, [10, 100, 1000]);
    const a = int(rng, 12, 999);
    return numSpec(
      `${formatThousands(a)} × ${factor} = ?`,
      a * factor,
      `Nhân với ${factor} được ${formatThousands(a * factor)}.`,
      [a * factor + factor, a * factor + 1],
    );
  };
}

export function divBy10_100_1000() {
  return (rng) => {
    const factor = pick(rng, [10, 100, 1000]);
    const q = int(rng, 12, 999);
    const a = q * factor;
    return numSpec(
      `${formatThousands(a)} : ${factor} = ?`,
      q,
      `Vì ${formatThousands(q)} × ${factor} = ${formatThousands(a)} nên ${formatThousands(a)} : ${factor} = ${q}.`,
      [q + 1, q + 10],
    );
  };
}

export function mulTwoDigitLarge() {
  return (rng) => {
    const a = int(rng, 101, 9999);
    const b = int(rng, 11, 99);
    return numSpec(
      `${formatThousands(a)} × ${b} = ?`,
      a * b,
      `Đặt tính nhân: ${formatThousands(a)} × ${b} = ${formatThousands(a * b)}.`,
      [a * b + b, a * b - b],
    );
  };
}

export function divTwoDigit() {
  return (rng) => {
    const divisor = int(rng, 11, 99);
    const quotient = int(rng, 12, 999);
    const value = divisor * quotient;
    return numSpec(
      `${formatThousands(value)} : ${divisor} = ?`,
      quotient,
      `Ước lượng và kiểm tra: ${divisor} × ${quotient} = ${formatThousands(value)} nên thương là ${quotient}.`,
      [quotient + 1, quotient - 1],
    );
  };
}

export function distributive() {
  return (rng) => {
    const a = int(rng, 12, 99);
    const b = int(rng, 2, 9);
    const c = int(rng, 2, 9);
    return numSpec(
      `Tính: ${a} × (${b} + ${c})`,
      a * (b + c),
      `Theo tính chất phân phối: ${a} × ${b} + ${a} × ${c} = ${a * b} + ${a * c} = ${a * (b + c)}.`,
      [a * b + c, (a + b) * c],
    );
  };
}

export function unitRate() {
  return (rng) => {
    const groups = int(rng, 3, 9);
    const per = int(rng, 12, 40);
    const total = groups * per;
    const askGroups = rng() < 0.5;
    if (askGroups) {
      return numSpec(
        `${formatThousands(total)} quyển sách xếp đều vào các hộp, mỗi hộp ${per} quyển. Cần bao nhiêu hộp?`,
        groups,
        `Lấy ${formatThousands(total)} : ${per} = ${groups} hộp.`,
        [groups + 1, total],
      );
    }
    return numSpec(
      `Có ${groups} hộp sách, mỗi hộp ${per} quyển. Có tất cả bao nhiêu quyển?`,
      total,
      `${groups} × ${per} = ${total} quyển.`,
      [groups + per, total + per],
    );
  };
}

export function convenientGrouping() {
  return (rng) => {
    const a = int(rng, 125, 875);
    const b = 1000 - a;
    const c = int(rng, 120, 900);
    const answer = 1000 + c;
    return numSpec(
      `Tính bằng cách thuận tiện: ${a} + ${b} + ${c} = ?`,
      answer,
      `Ghép ${a} + ${b} = 1000, rồi 1000 + ${c} = ${answer}.`,
      [a + b, answer + 100],
    );
  };
}

export function fractionOfNumber() {
  return (rng) => {
    const denominator = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
    const numerator = int(rng, 1, denominator - 1);
    const unit = int(rng, 3, 30);
    const total = denominator * unit;
    return numSpec(
      `Tìm ${fracText(numerator, denominator)} của ${total}:`,
      numerator * unit,
      `${fracText(numerator, denominator)} của ${total} = ${total} : ${denominator} × ${numerator} = ${numerator * unit}.`,
      [unit * denominator - numerator, numerator * unit + unit],
    );
  };
}

export function fractionConcept() {
  return (rng) => {
    const denominator = int(rng, 3, 12);
    const numerator = int(rng, 1, denominator - 1);
    return fractionSpec(
      `Chia một hình thành ${denominator} phần bằng nhau, tô màu ${numerator} phần. Phân số chỉ phần đã tô là:`,
      numerator,
      denominator,
      `Đã tô ${numerator} phần trong tổng số ${denominator} phần bằng nhau.`,
      [
        [denominator, numerator],
        [numerator + 1, denominator],
      ],
    );
  };
}

export function fractionEquivalentMultiply() {
  return (rng) => {
    const b = int(rng, 2, 9);
    const a = int(rng, 1, b - 1);
    const k = int(rng, 2, 5);
    if (rng() < 0.5) {
      return textSpec(
        `Phân số nào bằng ${fracLatex(a, b)}?`,
        fracLatex(a * k, b * k),
        [fracLatex(a * k, b), fracLatex(a, b + k), fracLatex(a + k, b + k)],
        `Nhân cả tử và mẫu với ${k}: ${fracLatex(a, b)} = ${fracLatex(a * k, b * k)}.`,
      );
    }
    return numSpec(
      `Quy đồng: ${fracText(a, b)} = ?/${b * k}. Tử số là:`,
      a * k,
      `Nhân tử và mẫu với ${k}: ${fracText(a, b)} = ${fracText(a * k, b * k)}.`,
      [a * k + 1, a],
    );
  };
}

export function fractionSimplify() {
  return (rng) => {
    const b = int(rng, 2, 9);
    const a = int(rng, 1, b - 1);
    const k = int(rng, 2, 6);
    return fractionSpec(
      `Rút gọn phân số ${fracText(a * k, b * k)}:`,
      a * k,
      b * k,
      `Cùng chia tử và mẫu cho ${k}: ${fracText(a * k, b * k)} = ${fracText(a, b)}.`,
      [
        [a * k, b],
        [a, b * k],
        [a + 1, b],
      ],
    );
  };
}

export function fractionCommonDenominator() {
  return (rng) => {
    const pairs = [
      [2, 3],
      [3, 4],
      [2, 5],
      [4, 6],
      [3, 5],
      [4, 5],
    ];
    const [b, d] = pick(rng, pairs);
    const lcm = (b * d) / gcd(b, d);
    return numSpec(
      `Mẫu số chung nhỏ nhất của ${fracText(1, b)} và ${fracText(1, d)} là:`,
      lcm,
      `Bội chung nhỏ nhất của ${b} và ${d} là ${lcm}.`,
      [b * d, lcm + 1],
    );
  };
}

export function fractionCompare() {
  return (rng) => {
    const b = int(rng, 3, 12);
    const d = int(rng, 3, 12);
    const a = int(rng, 1, b + 4);
    const c = int(rng, 1, d + 4);
    if (sameFracValue(a, b, c, d)) return fractionCompare()(rng);
    const answer = a * d > c * b ? '>' : '<';
    return textSpec(
      `Điền dấu thích hợp: ${fracText(a, b)} ... ${fracText(c, d)}`,
      answer,
      ['=', answer === '>' ? '<' : '>', 'không so sánh được'],
      `Quy đồng rồi so sánh tử số: ${fracText(a, b)} ${answer} ${fracText(c, d)}.`,
    );
  };
}

export function fractionAddSub() {
  return (rng) => {
    const d = int(rng, 4, 12);
    const a = int(rng, 1, d - 1);
    const b = int(rng, 1, d - a);
    if (rng() < 0.5) {
      return fractionSpec(
        `Tính: ${fracText(a, d)} + ${fracText(b, d)} = ?`,
        a + b,
        d,
        `Cùng mẫu số nên cộng tử số: (${a} + ${b})/${d} = ${fracText(a + b, d)}.`,
        [
          [a + b + 1, d],
          [a, d],
          [a + b, d + 1],
        ],
      );
    }
    return fractionSpec(
      `Tính: ${fracText(a + b, d)} - ${fracText(b, d)} = ?`,
      a,
      d,
      `Cùng mẫu số nên trừ tử số: (${a + b} - ${b})/${d} = ${fracText(a, d)}.`,
      [
        [a + 1, d],
        [b, d],
        [a, d + 1],
      ],
    );
  };
}

export function fractionAddDifferentDenominators() {
  return (rng) => {
    const pairs = [
      [1, 2, 1, 3],
      [1, 3, 1, 4],
      [2, 3, 1, 6],
      [1, 4, 1, 2],
      [3, 4, 1, 4],
    ];
    const [a, b, c, d] = pick(rng, pairs);
    const num = a * d + c * b;
    const den = b * d;
    return fractionSpec(
      `Tính: ${fracText(a, b)} + ${fracText(c, d)} = ?`,
      num,
      den,
      `Quy đồng mẫu: ${fracText(a * d, den)} + ${fracText(c * b, den)} = ${fracText(num, den)}.`,
      [
        [num + 1, den],
        [a + c, b + d],
        [num, den + 1],
      ],
    );
  };
}

export function fractionMulDiv() {
  return (rng) => {
    const b = int(rng, 2, 9);
    const d = int(rng, 2, 9);
    const a = int(rng, 1, 6);
    const c = int(rng, 1, 6);
    if (rng() < 0.5) {
      return fractionSpec(
        `Tính: ${fracText(a, b)} × ${fracText(c, d)} = ?`,
        a * c,
        b * d,
        `Nhân tử với tử, mẫu với mẫu: ${fracText(a * c, b * d)}.`,
        [
          [a * c + 1, b * d],
          [a + c, b + d],
          [a * c, b * d + 1],
        ],
      );
    }
    return fractionSpec(
      `Tính: ${fracText(a, b)} : ${fracText(c, d)} = ?`,
      a * d,
      b * c,
      `Chia phân số: nhân với phân số đảo ngược: ${fracText(a * d, b * c)}.`,
      [
        [a * c, b * d],
        [a * d + 1, b * c],
        [a, b],
      ],
    );
  };
}

export function barChartRead() {
  return (rng) => {
    const values = [int(rng, 12, 30), int(rng, 8, 25), int(rng, 8, 25), int(rng, 8, 25)];
    const labels = ['Tổ 1', 'Tổ 2', 'Tổ 3', 'Tổ 4'];
    const mode = int(rng, 0, 2);
    if (mode === 0) {
      const total = values.reduce((sum, value) => sum + value, 0);
      return numSpec(
        `Biểu đồ cột số sách của 4 tổ: ${labels.map((label, i) => `${label} ${values[i]}`).join(', ')}. Cả lớp đọc bao nhiêu quyển?`,
        total,
        `Cộng số liệu: ${values.join(' + ')} = ${total}.`,
        [total + 5, Math.max(...values)],
      );
    }
    if (mode === 1) {
      const biggest = Math.max(...values);
      const index = values.indexOf(biggest);
      return textSpec(
        `Biểu đồ cột: ${labels.map((label, i) => `${label} ${values[i]}`).join(', ')}. Tổ nào đọc nhiều nhất?`,
        labels[index],
        labels.filter((label) => label !== labels[index]).slice(0, 3),
        `${labels[index]} cao nhất với ${biggest} quyển.`,
      );
    }
    const sorted = [...values].sort((x, y) => x - y);
    return numSpec(
      `Biểu đồ cột số sách: ${values.join(', ')}. Tổ đọc nhiều nhất hơn tổ đọc ít nhất bao nhiêu quyển?`,
      sorted[sorted.length - 1] - sorted[0],
      `Lấy ${sorted[sorted.length - 1]} - ${sorted[0]} = ${sorted[sorted.length - 1] - sorted[0]} quyển.`,
      [sorted[sorted.length - 1] + sorted[0], sorted[sorted.length - 1] - sorted[0] + 1],
    );
  };
}

export function chartAverage() {
  return (rng) => {
    const avg = int(rng, 10, 30);
    const offsets = [int(rng, -4, 4), int(rng, -3, 3)];
    offsets.push(-(offsets[0] + offsets[1]));
    const values = [avg + offsets[0], avg + offsets[1], avg + offsets[2], avg];
    return numSpec(
      `Số sách của 4 tổ lần lượt là ${values.join(', ')}. Trung bình mỗi tổ đọc mấy quyển?`,
      avg,
      `Tổng = ${values.reduce((s, v) => s + v, 0)}; trung bình cộng = tổng : 4 = ${avg} quyển.`,
      [avg + 1, values.reduce((s, v) => s + v, 0)],
    );
  };
}

export function eventCount() {
  const builders = [
    (rng) => {
      const total = int(rng, 12, 40);
      const red = int(rng, 3, total - 3);
      return numSpec(
        `Thử ${total} lần, bóng đỏ xuất hiện ${red} lần. Bóng xanh xuất hiện mấy lần nếu mỗi lần chỉ ra đỏ hoặc xanh?`,
        total - red,
        `${total} - ${red} = ${total - red} lần.`,
        [red, total],
      );
    },
    (_rng) =>
      textSpec(
        'Xúc xắc có các mặt 1 đến 6. Ra mặt 6 là sự kiện:',
        'có thể',
        ['chắc chắn', 'không thể', 'luôn luôn'],
        'Mặt 6 có thể xuất hiện nhưng không chắc chắn.',
      ),
  ];
  return (rng) => builders[int(rng, 0, builders.length - 1)](rng);
}
