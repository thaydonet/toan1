/* Tiện ích và khuôn câu hỏi dùng cho script nâng cấp Toán Lớp 3 (Sprint H5). */

export {
  deepClean,
  formatThousands,
  int,
  makeRng,
  numSpec,
  pick,
  readThreeDigit,
  shuffle,
  textSpec,
  toQuestion,
} from '../h4/helpers.mjs';

import { formatThousands, int, numSpec, pick, textSpec } from '../h4/helpers.mjs';

export function addWithin(min, max) {
  return (rng) => {
    const a = int(rng, min, Math.max(min, Math.floor(max / 2)));
    const b = int(rng, min, Math.max(min, max - a));
    return numSpec(`${a} + ${b} = ?`, a + b, `${a} + ${b} = ${a + b}.`, [a + b + 10, a + b + 1]);
  };
}

export function subWithin(max) {
  return (rng) => {
    const a = int(rng, Math.max(2, Math.floor(max / 3)), max);
    const b = int(rng, 1, a);
    return numSpec(`${a} - ${b} = ?`, a - b, `${a} - ${b} = ${a - b}.`, [a - b + 10, a - b + 1]);
  };
}

export function addMissingTerm(max) {
  return (rng) => {
    const b = int(rng, 2, Math.floor(max / 2));
    const total = int(rng, Math.floor(max / 2), max);
    const x = total - b;
    return numSpec(
      `Tìm x: x + ${b} = ${total}`,
      x,
      `Lấy tổng trừ số hạng đã biết: ${total} - ${b} = ${x}.`,
      [total + b, x + 1],
    );
  };
}

export function mulTable(factor) {
  return (rng) => {
    const a = int(rng, 2, 10);
    return numSpec(`${a} × ${factor} = ?`, a * factor, `${a} × ${factor} = ${a * factor}.`, [
      a * factor + factor,
      a + factor,
    ]);
  };
}

export function divTable(factor) {
  return (rng) => {
    const quotient = int(rng, 2, 10);
    const value = factor * quotient;
    return numSpec(
      `${value} : ${factor} = ?`,
      quotient,
      `Vì ${quotient} × ${factor} = ${value} nên ${value} : ${factor} = ${quotient}.`,
      [quotient + 1, quotient + 2],
    );
  };
}

export function mulTwoDigit() {
  return (rng) => {
    const a = int(rng, 11, 99);
    const b = int(rng, 2, 9);
    return numSpec(`${a} × ${b} = ?`, a * b, `Nhân ${a} với ${b}: ${a} × ${b} = ${a * b}.`, [
      a * b + b,
      a * b - b,
    ]);
  };
}

export function divRemainder() {
  return (rng) => {
    const divisor = int(rng, 3, 9);
    const quotient = int(rng, 2, 20);
    const remainder = int(rng, 1, divisor - 1);
    const dividend = divisor * quotient + remainder;
    const answer = `${quotient} dư ${remainder}`;
    return textSpec(
      `${dividend} : ${divisor} = ? (ghi thương và số dư)`,
      answer,
      [
        `${quotient + 1} dư ${remainder}`,
        `${quotient} dư ${remainder + 1}`,
        `${quotient - 1} dư ${remainder}`,
      ],
      `${dividend} = ${divisor} × ${quotient} + ${remainder}, số dư ${remainder} bé hơn số chia ${divisor}.`,
    );
  };
}

export function expressionValue() {
  return (rng) => {
    const a = int(rng, 2, 9);
    const b = int(rng, 2, 9);
    const c = int(rng, 2, 6);
    const answer = a + b * c;
    return numSpec(
      `Tính giá trị biểu thức: ${a} + ${b} × ${c}`,
      answer,
      `Nhân trước: ${b} × ${c} = ${b * c}, rồi ${a} + ${b * c} = ${answer}.`,
      [(a + b) * c, answer + 1],
    );
  };
}

export function convertUnit(from, to, factor, min = 2, max = 9) {
  return (rng) => {
    const n = int(rng, min, max);
    return textSpec(
      `${n} ${from} bằng bao nhiêu ${to}?`,
      `${n * factor} ${to}`,
      [`${n} ${to}`, `${n * factor + factor} ${to}`, `${Math.max(1, n * factor - factor)} ${to}`],
      `Mỗi ${from} bằng ${factor} ${to} nên ${n} ${from} = ${n * factor} ${to}.`,
    );
  };
}

export function compareTemperatures() {
  return (rng) => {
    const a = int(rng, -5, 35);
    const b = int(rng, -5, 35);
    if (a === b) return compareTemperatures()(rng);
    const higher = Math.max(a, b);
    const lower = Math.min(a, b);
    return numSpec(
      `Nhiệt độ ${higher} °C cao hơn ${lower} °C bao nhiêu độ?`,
      higher - lower,
      `Lấy ${higher} - (${lower}) = ${higher - lower} °C.`,
      [higher + lower, higher - lower + 1],
    );
  };
}

const ROMAN = [
  ['I', 1],
  ['II', 2],
  ['III', 3],
  ['IV', 4],
  ['V', 5],
  ['VI', 6],
  ['VII', 7],
  ['VIII', 8],
  ['IX', 9],
  ['X', 10],
  ['XI', 11],
  ['XII', 12],
  ['XIII', 13],
  ['XIV', 14],
  ['XV', 15],
  ['XVI', 16],
  ['XVII', 17],
  ['XVIII', 18],
  ['XIX', 19],
  ['XX', 20],
];

export function romanMatch() {
  return (rng) => {
    const index = int(rng, 0, ROMAN.length - 1);
    const [symbol, value] = ROMAN[index];
    const wrong = ROMAN.filter((_, i) => i !== index).map(([, number]) => number);
    return textSpec(
      `Chữ số La Mã ${symbol} có giá trị là:`,
      String(value),
      wrong.slice(0, 3).map(String),
      `${symbol} tương ứng với số ${value}.`,
    );
  };
}

export function roundTo(place, min, max) {
  return (rng) => {
    const n = int(rng, min, max);
    const answer = Math.round(n / place) * place;
    const unit =
      place >= 10000
        ? `${place / 1000} nghìn`
        : place >= 1000
          ? 'nghìn'
          : place >= 100
            ? 'trăm'
            : 'chục';
    return numSpec(
      `Làm tròn số ${formatThousands(n)} đến hàng ${unit}:`,
      answer,
      `Xem chữ số đứng ngay sau hàng cần làm tròn, ta được ${formatThousands(answer)}.`,
      [answer + place, answer - place],
    );
  };
}

export function compareLarge(min, max) {
  return (rng) => {
    const a = int(rng, min, max);
    let b = int(rng, min, max);
    if (a === b) b = a === max ? a - 1 : a + 1;
    const answer = a > b ? 'lớn hơn' : 'bé hơn';
    return textSpec(
      `So sánh ${formatThousands(a)} ... ${formatThousands(b)}`,
      answer,
      ['bằng nhau', a > b ? 'bé hơn' : 'lớn hơn', 'không so sánh được'],
      `So sánh từ hàng cao nhất: ${formatThousands(a)} ${answer} ${formatThousands(b)}.`,
    );
  };
}

export function perimeterArea() {
  return (rng) => {
    const length = int(rng, 4, 20);
    const width = int(rng, 2, Math.min(length - 1, 12));
    const area = rng() < 0.5;
    if (area) {
      return numSpec(
        `Hình chữ nhật dài ${length} cm, rộng ${width} cm. Diện tích là:`,
        length * width,
        `Diện tích = dài × rộng = ${length} × ${width} = ${length * width} cm².`,
        [(length + width) * 2, length * width + length],
      );
    }
    return numSpec(
      `Hình chữ nhật dài ${length} cm, rộng ${width} cm. Chu vi là:`,
      (length + width) * 2,
      `Chu vi = (dài + rộng) × 2 = (${length} + ${width}) × 2 = ${(length + width) * 2} cm.`,
      [length * width, (length + width) * 2 + 2],
    );
  };
}

export function missingSide() {
  return (rng) => {
    const side = int(rng, 3, 12);
    const perimeter = side * 4;
    return numSpec(
      `Hình vuông có chu vi ${perimeter} cm. Độ dài một cạnh là:`,
      side,
      `Chu vi hình vuông = cạnh × 4 nên cạnh = ${perimeter} : 4 = ${side} cm.`,
      [side * 2, side + 1],
    );
  };
}

export function circleDiameter() {
  return (rng) => {
    const radius = int(rng, 2, 15);
    return numSpec(
      `Hình tròn có bán kính ${radius} cm. Đường kính là:`,
      radius * 2,
      `Đường kính gấp 2 lần bán kính: ${radius} × 2 = ${radius * 2} cm.`,
      [radius, radius * 2 + 2],
    );
  };
}

export function midpoint() {
  return (rng) => {
    const length = int(rng, 2, 20) * 2;
    return numSpec(
      `Đoạn thẳng AB dài ${length} cm. Trung điểm cách đầu đoạn bao nhiêu xăng-ti-mét?`,
      length / 2,
      `Trung điểm chia đoạn thẳng thành hai phần bằng nhau: ${length} : 2 = ${length / 2} cm.`,
      [length, length / 2 + 1],
    );
  };
}

export function clockMinute() {
  return (rng) => {
    const hour = int(rng, 1, 11);
    const minute = int(rng, 1, 59);
    const next = hour + 1;
    const remaining = 60 - minute;
    return textSpec(
      `Đồng hồ chỉ ${hour} giờ ${minute} phút. Còn bao nhiêu phút nữa đến ${next} giờ?`,
      `${remaining} phút`,
      [`${minute} phút`, `${remaining + 10} phút`, `${60 - remaining} phút`],
      `Một giờ có 60 phút nên 60 - ${minute} = ${remaining} phút.`,
    );
  };
}

export function leapYear() {
  return (rng) => {
    const year = pick(rng, [2024, 2025, 2026, 2028, 2030]);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    return numSpec(
      `Năm ${year} có bao nhiêu ngày?`,
      leap ? 366 : 365,
      `${leap ? `${year} là năm nhuận nên có 366 ngày` : `${year} là năm thường nên có 365 ngày`}.`,
      [leap ? 365 : 366, 360],
    );
  };
}

export function moneyCalculate() {
  return (rng) => {
    const notes = [1000, 2000, 5000, 10000, 20000, 50000];
    const a = pick(rng, notes);
    const b = pick(rng, notes);
    const pay = pick(rng, [50000, 100000]);
    if (a + b > pay) {
      return textSpec(
        `Mua hai món đồ giá ${formatThousands(a)} đồng và ${formatThousands(b)} đồng. Có tất cả bao nhiêu tiền?`,
        `${formatThousands(a + b)} đồng`,
        [
          `${formatThousands(Math.abs(a - b))} đồng`,
          `${formatThousands(a + b + 1000)} đồng`,
          `${formatThousands(pay)} đồng`,
        ],
        `Cộng giá hai món: ${formatThousands(a)} + ${formatThousands(b)} = ${formatThousands(a + b)} đồng.`,
      );
    }
    return textSpec(
      `Mua đồ giá ${formatThousands(a + b)} đồng, đưa ${formatThousands(pay)} đồng. Trả lại bao nhiêu?`,
      `${formatThousands(pay - a - b)} đồng`,
      [
        `${formatThousands(pay - a)} đồng`,
        `${formatThousands(a + b)} đồng`,
        `${formatThousands(pay - a - b + 1000)} đồng`,
      ],
      `Tiền trả lại: ${formatThousands(pay)} - ${formatThousands(a + b)} = ${formatThousands(pay - a - b)} đồng.`,
    );
  };
}

export function statisticsRead() {
  return (rng) => {
    const a = int(rng, 3, 12);
    const b = int(rng, 2, a - 1);
    const mode = rng() < 0.5;
    if (mode) {
      return numSpec(
        `Bảng số liệu: xoài ${a} quả, táo ${b} quả. Xoài nhiều hơn táo bao nhiêu quả?`,
        a - b,
        `Lấy ${a} - ${b} = ${a - b} quả.`,
        [a + b, a - b + 1],
      );
    }
    return numSpec(
      `Bảng số liệu: xoài ${a} quả, táo ${b} quả. Có tất cả bao nhiêu quả?`,
      a + b,
      `Cộng ${a} + ${b} = ${a + b} quả.`,
      [a - b, a + b + 1],
    );
  };
}

export function eventChance(rng) {
  const variants = [
    () =>
      textSpec(
        'Tung đồng xu, mặt sấp hoặc mặt ngửa xuất hiện là sự kiện:',
        'có thể',
        ['chắc chắn sấp', 'không thể', 'chắc chắn ngửa'],
        'Mặt nào cũng có thể xuất hiện.',
      ),
    () =>
      textSpec(
        'Túi chỉ có bóng đỏ. Lấy ra một quả bóng xanh là sự kiện:',
        'không thể',
        ['chắc chắn', 'có thể', 'luôn luôn'],
        'Túi không có bóng xanh nên sự kiện không thể xảy ra.',
      ),
    () =>
      textSpec(
        'Xúc xắc có các mặt 1 đến 6. Lấy ra mặt 7 là sự kiện:',
        'không thể',
        ['chắc chắn', 'có thể', 'luôn luôn'],
        'Xúc xắc không có mặt 7.',
      ),
  ];
  const index = Math.floor(rng() * variants.length);
  return variants[index]();
}
