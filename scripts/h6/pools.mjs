import { int, numSpec, pick, textSpec } from '../h4/helpers.mjs';
import {
  addWithin,
  angleType,
  averageOf,
  barChartRead,
  chartAverage,
  convertArea,
  convertMass,
  convertTime,
  convenientGrouping,
  digitValue,
  distributive,
  divBy10_100_1000,
  divTwoDigit,
  eventCount,
  expressionLetters,
  fracLatex,
  fracText,
  fractionAddDifferentDenominators,
  fractionAddSub,
  fractionCompare,
  fractionCommonDenominator,
  fractionConcept,
  fractionEquivalentMultiply,
  fractionMulDiv,
  fractionOfNumber,
  fractionSimplify,
  mulBy10_100_1000,
  mulTwoDigitLarge,
  naturalSequence,
  roundLarge,
  subWithin,
  sumDiff,
  threeStepProblem,
  unitRate,
} from './helpers.mjs';

const evenOdd = (rng) => {
  const n = int(rng, 21, 99999);
  const isEven = n % 2 === 0;
  return textSpec(
    `Số ${n.toLocaleString('vi-VN')} là số:`,
    isEven ? 'chẵn' : 'lẻ',
    [isEven ? 'lẻ' : 'chẵn', 'tròn chục', 'phân số'],
    `${n} ${isEven ? 'chia hết cho 2 nên là số chẵn' : 'chia cho 2 dư 1 nên là số lẻ'}.`,
  );
};

const divisible = (rng) => {
  const d = pick(rng, [2, 5, 10]);
  const q = int(rng, 11, 99);
  const value = d * q;
  return numSpec(
    `Số nào cho trước đều chia hết cho ${d}. Trong các số sau, số chia hết cho ${d} là:`,
    value,
    `${value} : ${d} = ${q}.`,
    [value + 1, value + 2, value - 1],
  );
};

const lineFact = (rng) => {
  const variants = [
    () =>
      textSpec(
        'Hai đường thẳng song song thì:',
        'không bao giờ gặp nhau',
        ['luôn cắt nhau', 'tạo góc vuông', 'chỉ gặp nhau một lần'],
        'Đường thẳng song song không cắt nhau.',
      ),
    () =>
      textSpec(
        'Hai đường thẳng vuông góc tạo thành:',
        'góc vuông',
        ['góc nhọn', 'góc tù', 'góc bẹt'],
        'Hai đường thẳng vuông góc tạo góc 90°.',
      ),
    () =>
      textSpec(
        'Hình bình hành có mấy cặp cạnh đối song song?',
        '2 cặp',
        ['1 cặp', '3 cặp', '4 cặp'],
        'Hình bình hành có hai cặp cạnh đối song song và bằng nhau.',
      ),
    () =>
      textSpec(
        'Hình thoi có mấy cạnh bằng nhau?',
        '4 cạnh',
        ['2 cạnh', '3 cạnh', '6 cạnh'],
        'Hình thoi có cả bốn cạnh bằng nhau.',
      ),
  ];
  return variants[int(rng, 0, variants.length - 1)]();
};

const dataSeries = (rng) => {
  const values = [
    int(rng, 5, 20),
    int(rng, 5, 20),
    int(rng, 5, 20),
    int(rng, 5, 20),
    int(rng, 5, 20),
  ];
  const total = values.reduce((sum, value) => sum + value, 0);
  return numSpec(
    `Dãy số liệu gồm các số ${values.join(', ')}. Tổng dãy số là:`,
    total,
    `${values.join(' + ')} = ${total}.`,
    [total + 1, Math.max(...values)],
  );
};

const fractionDivisionMeaning = (rng) => {
  const b = int(rng, 3, 9);
  const a = int(rng, b + 1, 12);
  return textSpec(
    `Chia ${a} cái bánh cho ${b} bạn đều nhau. Mỗi bạn được mấy phần chiếc bánh?`,
    fracLatex(a, b * 1) === fracLatex(a, b) ? fracText(a, b) : fracText(a, b),
    [fracText(b, a), fracText(1, b), fracText(a, b + 1)],
    `Lấy ${a} : ${b} = ${fracText(a, b)} chiếc bánh.`,
  );
};

/* Chủ đề 1 — Ôn tập và bổ sung */
export const chapter1 = [
  addWithin(10000, 99000),
  subWithin(99000),
  evenOdd,
  expressionLetters(),
  sumDiff(),
  threeStepProblem(),
  divisible,
  (_rng) =>
    numSpec('Số lớn nhất có năm chữ số là:', 99999, 'Năm chữ số đều là 9.', [99990, 100000]),
  (_rng) =>
    numSpec(
      'Số nhỏ nhất có năm chữ số là:',
      10000,
      'Chữ số đầu là 1, còn lại là 0.',
      [10001, 9999],
    ),
];

/* Chủ đề 2 — Góc và đơn vị đo góc */
export const chapter2 = [
  angleType(),
  angleType(),
  (_rng) =>
    textSpec(
      'Đơn vị đo góc là:',
      'độ (°)',
      ['xăng-ti-mét', 'ki-lô-gam', 'giây'],
      'Góc được đo bằng độ, kí hiệu °.',
    ),
  (_rng) =>
    textSpec(
      'Một đường thẳng tạo với tia một góc:',
      '180° (góc bẹt)',
      ['90° (góc vuông)', '45° (góc nhọn)', '0°'],
      'Góc bẹt có số đo 180°.',
    ),
  (rng) => {
    const angle = int(rng, 95, 175);
    return textSpec(
      `Góc ${angle}° lớn hơn góc vuông nên là:`,
      'góc tù',
      ['góc nhọn', 'góc vuông', 'góc bẹt'],
      'Góc lớn hơn 90° và nhỏ hơn 180° là góc tù.',
    );
  },
  (rng) => {
    const angle = int(rng, 15, 85);
    return textSpec(
      `Góc ${angle}° nhỏ hơn 90° nên là:`,
      'góc nhọn',
      ['góc tù', 'góc vuông', 'góc bẹt'],
      'Góc nhỏ hơn 90° là góc nhọn.',
    );
  },
];

/* Chủ đề 3 — Số có nhiều chữ số */
export const chapter3 = [
  digitValue(),
  roundLarge(100000, 100000, 999999),
  naturalSequence(),
  addWithin(100000, 999999),
  subWithin(999999),
  (_rng) =>
    numSpec(
      'Số liền sau của 1 000 000 là:',
      1000001,
      'Thêm 1 vào 1 000 000 được 1 000 001.',
      [999999, 1000010],
    ),
  (_rng) =>
    textSpec(
      'Lớp triệu gồm các hàng:',
      'triệu, chục triệu, trăm triệu',
      ['nghìn, chục nghìn, trăm nghìn', 'đơn vị, chục, trăm', 'chỉ có hàng triệu'],
      'Lớp triệu gồm triệu, chục triệu, trăm triệu.',
    ),
  (rng) => {
    const a = int(rng, 100000, 999999);
    let b = int(rng, 100000, 999999);
    if (a === b) b = a + 1;
    const answer = a > b ? 'lớn hơn' : 'bé hơn';
    return textSpec(
      `So sánh ${a.toLocaleString('vi-VN')} ... ${b.toLocaleString('vi-VN')}`,
      answer,
      ['bằng nhau', answer === 'lớn hơn' ? 'bé hơn' : 'lớn hơn', 'không so sánh được'],
      `So sánh từ hàng cao nhất: ${a.toLocaleString('vi-VN')} ${answer} ${b.toLocaleString('vi-VN')}.`,
    );
  },
];

/* Chủ đề 4 — Một số đơn vị đo đại lượng */
export const chapter4 = [
  convertMass,
  convertArea,
  convertTime,
  (_rng) =>
    textSpec(
      '1 tấn bằng bao nhiêu tạ?',
      '10 tạ',
      ['100 tạ', '1 000 tạ', '1 tạ'],
      '1 tấn = 10 tạ = 1 000 kg.',
    ),
  (_rng) =>
    textSpec(
      '1 m² bằng bao nhiêu dm²?',
      '100 dm²',
      ['10 dm²', '1 000 dm²', '1 dm²'],
      '1 m² = 100 dm².',
    ),
  (_rng) =>
    textSpec(
      '1 thế kỉ bằng bao nhiêu năm?',
      '100 năm',
      ['10 năm', '1 000 năm', '60 năm'],
      'Một thế kỉ có 100 năm.',
    ),
  (rng) => {
    const minutes = int(rng, 2, 9);
    return numSpec(
      `${minutes} phút bằng bao nhiêu giây?`,
      minutes * 60,
      `1 phút = 60 giây nên ${minutes} phút = ${minutes * 60} giây.`,
      [minutes * 60 + 60, minutes * 10],
    );
  },
  (rng) => {
    const tons = int(rng, 2, 5);
    const kg = int(rng, 10, 90) * 10;
    return numSpec(
      `${tons} tấn ${kg} kg bằng bao nhiêu ki-lô-gam?`,
      tons * 1000 + kg,
      `${tons} tấn = ${tons * 1000} kg; cộng ${kg} kg được ${tons * 1000 + kg} kg.`,
      [tons * 1000, tons * 100 + kg],
    );
  },
];

/* Chủ đề 5 — Phép cộng và phép trừ */
export const chapter5 = [
  addWithin(100000, 999999),
  subWithin(999999),
  convenientGrouping(),
  sumDiff(),
  (rng) => {
    const a = int(rng, 1001, 9999);
    const b = int(rng, 1001, 9999);
    const c = int(rng, 1001, 9999);
    return numSpec(
      `Tính: (${a} + ${b}) + ${c} = ?`,
      a + b + c,
      `Cộng hai lần: (${a} + ${b}) + ${c} = ${a + b + c}.`,
      [a + b + c + 100, a + c],
    );
  },
  (rng) => {
    const total = int(rng, 50000, 900000);
    const b = int(rng, 10000, total - 10000);
    return numSpec(
      `Tìm x: x + ${b.toLocaleString('vi-VN')} = ${total.toLocaleString('vi-VN')}`,
      total - b,
      `x = ${total.toLocaleString('vi-VN')} - ${b.toLocaleString('vi-VN')} = ${(total - b).toLocaleString('vi-VN')}.`,
      [total + b, total - b + 1],
    );
  },
];

/* Chủ đề 6 — Đường vuông góc, song song, bình hành, thoi */
export const chapter6 = [
  lineFact,
  lineFact,
  (_rng) =>
    textSpec(
      'Hình bình hành có các cạnh đối:',
      'bằng nhau',
      ['không bằng nhau', 'vuông góc', 'gặp nhau'],
      'Cạnh đối của hình bình hành bằng nhau và song song.',
    ),
  (_rng) =>
    textSpec(
      'Hình thoi có các cạnh:',
      '4 cạnh bằng nhau',
      ['2 cạnh bằng nhau', '3 cạnh bằng nhau', 'không cạnh nào bằng nhau'],
      'Cả bốn cạnh của hình thoi đều bằng nhau.',
    ),
  angleType(),
  (_rng) =>
    textSpec(
      'Đường thẳng a vuông góc với đường thẳng b thì góc tạo thành là:',
      '90°',
      ['45°', '180°', '30°'],
      'Vuông góc tạo góc 90°.',
    ),
  angleType(),
];

/* Chủ đề 7 — Ôn tập học kì 1 */
export const chapter7 = [
  ...chapter1,
  ...chapter2,
  ...chapter3,
  ...chapter4,
  ...chapter5,
  ...chapter6,
];

/* Chủ đề 8 — Phép nhân và phép chia */
export const chapter8 = [
  mulTwoDigitLarge(),
  divTwoDigit(),
  mulBy10_100_1000(),
  divBy10_100_1000(),
  distributive(),
  averageOf(),
  unitRate(),
  threeStepProblem(),
  (rng) => {
    const a = int(rng, 201, 9999);
    const b = int(rng, 2, 9);
    return numSpec(
      `${a.toLocaleString('vi-VN')} × ${b} = ?`,
      a * b,
      `Nhân ${a.toLocaleString('vi-VN')} với ${b} được ${(a * b).toLocaleString('vi-VN')}.`,
      [a * b + b, a * b - b],
    );
  },
  (rng) => {
    const a = int(rng, 500, 2000);
    const b = int(rng, 3, 9);
    return numSpec(
      `Một ô tô đi ${b} giờ, mỗi giờ ${a} km. Quãng đường là:`,
      a * b,
      `${a} × ${b} = ${a * b} km.`,
      [a + b, a * b + a],
    );
  },
];

/* Chủ đề 9 — Thống kê, xác suất */
export const chapter9 = [
  barChartRead(),
  chartAverage(),
  dataSeries,
  eventCount(),
  (rng) => {
    const avg = int(rng, 12, 30);
    const d1 = int(rng, -5, 5);
    const d2 = int(rng, -5, 5);
    const values = [avg + d1, avg + d2, avg - d1 - d2];
    const total = values.reduce((sum, value) => sum + value, 0);
    return numSpec(
      `Dãy số liệu: ${values.join(', ')}. Trung bình cộng của dãy là:`,
      avg,
      `Tổng = ${total}; trung bình cộng = ${total} : 3 = ${avg}.`,
      [total, avg + 3],
    );
  },
];

/* Chủ đề 10 — Phân số */
export const chapter10 = [
  fractionConcept(),
  fractionDivisionMeaning,
  fractionEquivalentMultiply(),
  fractionSimplify(),
  fractionCommonDenominator(),
  fractionCompare(),
  (_rng) =>
    textSpec(
      'Mẫu số của phân số không thể là:',
      '0',
      ['1', '2', '10'],
      'Chia cho 0 là không xác định nên mẫu số khác 0.',
    ),
  (rng) => {
    const d = int(rng, 3, 12);
    const n = int(rng, 1, d - 1);
    return textSpec(
      `Trong phân số ${fracText(n, d)}, tử số là:`,
      String(n),
      [String(d), String(n + d), '0'],
      `Tử số viết ở trên gạch ngang, bằng ${n}.`,
    );
  },
];

/* Chủ đề 11 — Phép cộng, phép trừ phân số */
export const chapter11 = [fractionAddSub(), fractionAddDifferentDenominators(), fractionAddSub()];

/* Chủ đề 12 — Phép nhân, phép chia phân số */
export const chapter12 = [
  fractionMulDiv(),
  fractionOfNumber(),
  (rng) => {
    const pairs = [
      [2, 3, 8],
      [3, 4, 12],
      [1, 5, 20],
      [2, 7, 14],
    ];
    const [n, d, total] = pick(rng, pairs);
    return numSpec(
      `Tìm ${fracText(n, d)} của ${total}:`,
      (total / d) * n,
      `${total} : ${d} = ${total / d}; nhân với ${n} được ${(total / d) * n}.`,
      [total / d, n * d],
    );
  },
  (_rng) =>
    textSpec(
      'Muốn chia cho một phân số, ta:',
      'nhân với phân số đảo ngược',
      ['nhân tử với tử', 'cộng mẫu số', 'chia tử cho tử'],
      'Phép chia phân số đổi thành nhân nghịch đảo.',
    ),
];

/* Chủ đề 13 — Ôn tập cuối năm */
export const chapter13 = [
  ...chapter3,
  ...chapter5,
  ...chapter8,
  ...chapter9,
  ...chapter10,
  ...chapter11,
  ...chapter12,
];

export const chapterPools = [
  chapter1,
  chapter2,
  chapter3,
  chapter4,
  chapter5,
  chapter6,
  chapter7,
  chapter8,
  chapter9,
  chapter10,
  chapter11,
  chapter12,
  chapter13,
];
