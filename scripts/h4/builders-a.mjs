import { int, numSpec, textSpec } from './helpers.mjs';

/* Chủ đề 1 — Ôn tập và bổ sung (số đến 100, tia số, thành phần phép tính) */
export const chapter1 = [
  (rng) => {
    const tens = int(rng, 1, 9);
    const ones = int(rng, 1, 9);
    const n = tens * 10 + ones;
    const swapped = ones * 10 + tens;
    return numSpec(
      `Số gồm ${tens} chục và ${ones} đơn vị là:`,
      n,
      `${tens} chục và ${ones} đơn vị viết là ${n}.`,
      [swapped, n + 10],
    );
  },
  (rng) => {
    const n = int(rng, 10, 99);
    return numSpec(`Số liền trước của ${n} là:`, n - 1, `Số liền trước của ${n} là ${n - 1}.`, [
      n + 1,
      n - 2,
    ]);
  },
  (rng) => {
    const n = int(rng, 10, 98);
    return numSpec(`Số liền sau của ${n} là:`, n + 1, `Số liền sau của ${n} là ${n + 1}.`, [
      n - 1,
      n + 2,
    ]);
  },
  (rng) => {
    const set = new Set();
    while (set.size < 4) set.add(int(rng, 10, 99));
    const nums = [...set];
    const answer = Math.max(...nums);
    return numSpec(
      `Số lớn nhất trong các số ${nums.join(', ')} là:`,
      answer,
      `So sánh hàng chục trước, số ${answer} có hàng chục lớn nhất.`,
      nums.filter((n) => n !== answer),
    );
  },
  (rng) => {
    const set = new Set();
    while (set.size < 4) set.add(int(rng, 10, 99));
    const nums = [...set];
    const answer = Math.min(...nums);
    return numSpec(
      `Số bé nhất trong các số ${nums.join(', ')} là:`,
      answer,
      `So sánh hàng chục trước, số ${answer} có hàng chục bé nhất.`,
      nums.filter((n) => n !== answer),
    );
  },
  (rng) => {
    const tens = int(rng, 1, 7);
    const ones = int(rng, 1, 8);
    const a = tens * 10 + ones;
    const b = int(rng, 1, Math.min(9 - ones, 99 - a));
    return numSpec(
      `${a} + ${b} = ?`,
      a + b,
      `Cộng hàng đơn vị: ${ones} + ${b} = ${ones + b}, viết ${(a + b) % 10}. Hàng chục giữ nguyên ${Math.floor(a / 10)}. Kết quả là ${a + b}.`,
      [a + b + 10, a + b - 10],
    );
  },
  (rng) => {
    const ones = int(rng, 2, 9);
    const tens = int(rng, 2, 9);
    const a = tens * 10 + ones;
    const bTens = int(rng, 0, tens - 1);
    const bOnes = int(rng, 1, ones);
    const b = bTens * 10 + bOnes;
    return numSpec(
      `${a} - ${b} = ?`,
      a - b,
      `Trừ hàng đơn vị: ${ones} - ${bOnes} = ${ones - bOnes}, sau đó trừ hàng chục. Kết quả là ${a - b}.`,
      [a - b + 10, a - b - 1],
    );
  },
  (rng) => {
    const a = int(rng, 12, 45);
    const b = int(rng, 6, 30);
    return textSpec(
      `Trong phép cộng ${a} + ${b} = ${a + b}, ${a} và ${b} được gọi là:`,
      'Số hạng',
      ['Tổng', 'Hiệu', 'Số trừ'],
      `${a} và ${b} là các số hạng; ${a + b} là tổng.`,
    );
  },
  (rng) => {
    const b = int(rng, 6, 30);
    const d = int(rng, 6, 40);
    const a = b + d;
    return textSpec(
      `Trong phép trừ ${a} - ${b} = ${d}, ${a} được gọi là:`,
      'Số bị trừ',
      ['Số trừ', 'Hiệu', 'Tổng'],
      `${a} là số bị trừ, ${b} là số trừ, ${d} là hiệu.`,
    );
  },
  (rng) => {
    const b = int(rng, 6, 30);
    const d = int(rng, 6, 40);
    const a = b + d;
    return textSpec(
      `Trong phép trừ ${a} - ${b} = ${d}, ${d} được gọi là:`,
      'Hiệu',
      ['Tổng', 'Số bị trừ', 'Số trừ'],
      `${a} là số bị trừ, ${b} là số trừ, ${d} là hiệu.`,
    );
  },
  (rng) => {
    const b = int(rng, 8, 30);
    const diff = int(rng, 3, 15);
    const a = b + diff;
    return numSpec(
      `An có ${a} viên bi, Bình có ${b} viên bi. An hơn Bình bao nhiêu viên bi?`,
      diff,
      `Lấy số lớn trừ số bé: ${a} - ${b} = ${diff} viên bi.`,
      [a + b, b - 1],
    );
  },
];

/* Chủ đề 2 — Phép cộng, phép trừ trong phạm vi 20 (làm tròn 10) */
export const chapter2 = [
  (rng) => {
    const a = int(rng, 6, 9);
    const b = int(rng, 11 - a, 9);
    return numSpec(
      `${a} + ${b} = ?`,
      a + b,
      `${a} + ${b}: tách ${b} = ${10 - a} + ${b - (10 - a)}, lấy ${a} + ${10 - a} = 10, rồi 10 + ${b - (10 - a)} = ${a + b}.`,
      [a + b + 1, a + b - 1],
    );
  },
  (rng) => {
    const a = int(rng, 11, 18);
    const b = int(rng, a - 9, 9);
    return numSpec(
      `${a} - ${b} = ?`,
      a - b,
      `${a} - ${b}: tách ${b} = ${a - 10} + ${b - (a - 10)}, lấy ${a} - ${a - 10} = 10, rồi 10 - ${b - (a - 10)} = ${a - b}.`,
      [a - b + 1, a - b + 10],
    );
  },
  (rng) => {
    const a = int(rng, 6, 9);
    const b = int(rng, 11 - a, 9);
    const part = 10 - a;
    return numSpec(
      `Điền số thích hợp: ${a} + ${b} = ${a} + ${part} + ?`,
      b - part,
      `${a} + ${b} = ${a} + ${part} + ${b - part}; vì ${a} + ${part} = 10 nên còn ${b - part}.`,
      [b, part],
    );
  },
  (rng) => {
    const a = int(rng, 11, 18);
    const b = int(rng, a - 9, 9);
    const part = a - 10;
    return numSpec(
      `Điền số thích hợp: ${a} - ${b} = ${a} - ${part} - ?`,
      b - part,
      `${a} - ${b} = ${a} - ${part} - ${b - part}; vì ${a} - ${part} = 10 nên còn 10 - ${b - part} = ${a - b}.`,
      [b, part],
    );
  },
  (rng) => {
    const a = int(rng, 6, 9);
    const b = int(rng, 11 - a, 9);
    return numSpec(
      `Có ${a} quả bóng bay, được thêm ${b} quả nữa. Có tất cả bao nhiêu quả bóng bay?`,
      a + b,
      `Thêm vào thì làm phép cộng: ${a} + ${b} = ${a + b}.`,
      [a + b + 1, a - b < 0 ? a + b + 2 : a - b],
    );
  },
  (rng) => {
    const a = int(rng, 12, 18);
    const b = int(rng, a - 9, 9);
    return numSpec(
      `Có ${a} cái kẹo, cho bạn ${b} cái. Còn lại bao nhiêu cái kẹo?`,
      a - b,
      `Bớt đi thì làm phép trừ: ${a} - ${b} = ${a - b}.`,
      [a + b, a - b + 1],
    );
  },
  (rng) => {
    const a = int(rng, 6, 12);
    const extra = int(rng, 1, 7);
    return numSpec(
      `Lan có ${a} nhãn vở. Hà có nhiều hơn Lan ${extra} nhãn vở. Hà có bao nhiêu nhãn vở?`,
      a + extra,
      `Nhiều hơn thì lấy số bé cộng phần nhiều hơn: ${a} + ${extra} = ${a + extra}.`,
      [a - extra, a + extra + 1],
    );
  },
  (rng) => {
    const a = int(rng, 11, 18);
    const extra = int(rng, 1, Math.min(7, a - 2));
    return numSpec(
      `Hà có ${a} viên bi. Lan có ít hơn Hà ${extra} viên bi. Lan có bao nhiêu viên bi?`,
      a - extra,
      `Ít hơn thì lấy số lớn trừ phần ít hơn: ${a} - ${extra} = ${a - extra}.`,
      [a + extra, a - extra + 1],
    );
  },
  (rng) => {
    const total = int(rng, 11, 18);
    const a = int(rng, 4, 9);
    if (total - a <= 0) return chapter2[0](rng);
    return numSpec(
      `Điền số thích hợp: ${a} + ? = ${total}`,
      total - a,
      `Lấy tổng trừ số hạng đã biết: ${total} - ${a} = ${total - a}.`,
      [total + a, total - a + 1],
    );
  },
];

/* Chủ đề 3 — Khối lượng (kg) và dung tích (l) */
export const chapter3 = [
  (rng) => {
    const a = int(rng, 1, 9);
    const b = int(rng, 1, 9);
    return textSpec(
      `${a} kg + ${b} kg = ?`,
      `${a + b} kg`,
      [`${a + b + 1} kg`, `${a + b - 1} kg`, `${a + b + 10} kg`],
      `Cộng hai số đo cùng đơn vị: ${a} + ${b} = ${a + b}, viết thêm kg.`,
    );
  },
  (rng) => {
    const a = int(rng, 3, 9);
    const b = int(rng, 1, a - 1);
    return textSpec(
      `${a} kg - ${b} kg = ?`,
      `${a - b} kg`,
      [`${a - b + 1} kg`, `${a + b} kg`, `${a - b - 1} kg`],
      `Trừ hai số đo cùng đơn vị: ${a} - ${b} = ${a - b}, viết thêm kg.`,
    );
  },
  (rng) => {
    const a = int(rng, 1, 8);
    const b = int(rng, 1, 9);
    return textSpec(
      `${a} l + ${b} l = ?`,
      `${a + b} l`,
      [`${a + b + 1} l`, `${a + b - 1} l`, `${a + b + 10} l`],
      `Cộng hai số đo dung tích: ${a} + ${b} = ${a + b}, viết thêm l.`,
    );
  },
  (rng) => {
    const a = int(rng, 3, 9);
    const b = int(rng, 1, a - 1);
    return textSpec(
      `${a} l - ${b} l = ?`,
      `${a - b} l`,
      [`${a - b + 1} l`, `${a + b} l`, `${a - b - 1} l`],
      `Trừ hai số đo dung tích: ${a} - ${b} = ${a - b}, viết thêm l.`,
    );
  },
  (rng) => {
    const a = int(rng, 2, 9);
    let b = int(rng, 2, 9);
    if (b === a) b = (b % 9) + 1;
    return textSpec(
      `${a} kg ... ${b} kg`,
      a > b ? 'nặng hơn' : 'nhẹ hơn',
      ['bằng nhau', 'không so sánh được', a > b ? 'nhẹ hơn' : 'nặng hơn'],
      `So sánh ${a} và ${b}: ${a > b ? `${a} lớn hơn ${b} nên ${a} kg nặng hơn` : `${a} bé hơn ${b} nên ${a} kg nhẹ hơn`}.`,
    );
  },
  (rng) => {
    const a = int(rng, 2, 9);
    let b = int(rng, 2, 9);
    if (b === a) b = (b % 9) + 1;
    return textSpec(
      `${a} l ... ${b} l`,
      a > b ? 'nhiều hơn' : 'ít hơn',
      ['bằng nhau', 'không so sánh được', a > b ? 'ít hơn' : 'nhiều hơn'],
      `So sánh ${a} và ${b}: ${a > b ? `${a} l nhiều hơn ${b} l` : `${a} l ít hơn ${b} l`}.`,
    );
  },
  (rng) => {
    const a = int(rng, 4, 9);
    const b = int(rng, 1, a - 1);
    return textSpec(
      `Bao gạo nặng ${a} kg. Bớt ra ${b} kg. Còn lại bao nhiêu ki-lô-gam?`,
      `${a - b} kg`,
      [`${a + b} kg`, `${a - b + 1} kg`, `${b} kg`],
      `Còn lại: ${a} - ${b} = ${a - b} kg.`,
    );
  },
  (rng) => {
    const a = int(rng, 2, 8);
    const b = int(rng, 1, 9 - a);
    return textSpec(
      `Can có ${a} l nước, đổ thêm ${b} l. Có tất cả bao nhiêu lít?`,
      `${a + b} l`,
      [`${a + b - 1} l`, `${a + b + 1} l`, `${b} l`],
      `Đổ thêm: ${a} + ${b} = ${a + b} l.`,
    );
  },
  (_rng) =>
    textSpec(
      'Đơn vị nào dùng để đo lượng nước trong chai?',
      'lít',
      ['ki-lô-gam', 'xăng-ti-mét', 'giờ'],
      'Lượng chất lỏng được đo bằng lít (l).',
    ),
  (_rng) =>
    textSpec(
      'Đơn vị nào dùng để đo khối lượng của một bao gạo?',
      'ki-lô-gam',
      ['lít', 'mét', 'phút'],
      'Khối lượng được đo bằng ki-lô-gam (kg).',
    ),
];
