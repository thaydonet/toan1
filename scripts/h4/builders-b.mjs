import { int, numSpec, pick, textSpec } from './helpers.mjs';

/* Chủ đề 4 — Phép cộng, phép trừ có nhớ trong phạm vi 100 */
export const chapter4 = [
  (rng) => {
    const tens = int(rng, 1, 7);
    const ones = int(rng, 5, 9);
    const a = tens * 10 + ones;
    const b = int(rng, 10 - ones, 9);
    return numSpec(
      `${a} + ${b} = ?`,
      a + b,
      `Hàng đơn vị: ${ones} + ${b} = ${ones + b}, viết ${(a + b) % 10} nhớ 1 chục. Kết quả là ${a + b}.`,
      [a + b + 10, a + b - 10],
    );
  },
  (rng) => {
    const aTens = int(rng, 1, 4);
    const aOnes = int(rng, 5, 9);
    const bTens = int(rng, 1, 4);
    const bOnes = int(rng, 10 - aOnes, 9);
    const a = aTens * 10 + aOnes;
    const b = bTens * 10 + bOnes;
    return numSpec(
      `${a} + ${b} = ?`,
      a + b,
      `Đặt tính rồi cộng từ phải sang trái: ${a} + ${b} = ${a + b}.`,
      [a + b + 10, a + b - 10],
    );
  },
  (rng) => {
    const tens = int(rng, 2, 9);
    const ones = int(rng, 0, 4);
    const a = tens * 10 + ones;
    const b = int(rng, ones + 1, 9);
    return numSpec(
      `${a} - ${b} = ?`,
      a - b,
      `Hàng đơn vị: ${ones} không trừ được ${b}, mượn 1 chục được ${10 + ones}; ${10 + ones} - ${b} = ${10 + ones - b}. Kết quả là ${a - b}.`,
      [a - b + 10, a - b - 10],
    );
  },
  (rng) => {
    const aTens = int(rng, 3, 9);
    const aOnes = int(rng, 0, 4);
    const bTens = int(rng, 1, aTens - 1);
    const bOnes = int(rng, aOnes + 1, 9);
    const a = aTens * 10 + aOnes;
    const b = bTens * 10 + bOnes;
    return numSpec(
      `${a} - ${b} = ?`,
      a - b,
      `Mượn 1 chục ở hàng chục rồi trừ từ phải sang trái: ${a} - ${b} = ${a - b}.`,
      [a - b + 10, a - b - 10],
    );
  },
  (rng) => {
    const tens = int(rng, 1, 8);
    const ones = int(rng, 5, 9);
    const a = tens * 10 + ones;
    const b = int(rng, 10 - ones, 9);
    return textSpec(
      `Khi tính ${a} + ${b}, ở hàng đơn vị ta viết chữ số ${(a + b) % 10} và nhớ mấy chục sang hàng chục?`,
      '1 chục',
      ['0 chục', '2 chục', '3 chục'],
      `${ones} + ${b} = ${ones + b}, viết ${(a + b) % 10} nhớ 1 chục.`,
    );
  },
  (rng) => {
    const tens = int(rng, 2, 9);
    const ones = int(rng, 0, 4);
    const a = tens * 10 + ones;
    const b = int(rng, ones + 1, 9);
    return numSpec(
      `${a} - ${b}: mượn 1 chục, ta có ${10 + ones} - ${b} = ?`,
      10 + ones - b,
      `Mượn 1 chục được ${10 + ones}; ${10 + ones} - ${b} = ${10 + ones - b}.`,
      [ones < b ? b - ones : ones - b, 10 + ones],
    );
  },
  (rng) => {
    const b = int(rng, 4, 9);
    const total = int(rng, 21, 60);
    const x = total - b;
    return numSpec(
      `Tìm x: x + ${b} = ${total}`,
      x,
      `Muốn tìm số hạng chưa biết, lấy tổng trừ số hạng đã biết: ${total} - ${b} = ${x}.`,
      [total + b, x + 1],
    );
  },
  (rng) => {
    const a = int(rng, 40, 90);
    const d = int(rng, 5, 30);
    const x = a - d;
    return numSpec(
      `Tìm x: ${a} - x = ${d}`,
      x,
      `Muốn tìm số trừ, lấy số bị trừ trừ hiệu: ${a} - ${d} = ${x}.`,
      [a + d, x + 1],
    );
  },
  (rng) => {
    const tens = int(rng, 1, 6);
    const ones = int(rng, 5, 9);
    const a = tens * 10 + ones;
    const b = int(rng, 10 - ones, 9);
    return numSpec(
      `Có ${a} cái bút, mua thêm ${b} cái. Có tất cả bao nhiêu cái bút?`,
      a + b,
      `Mua thêm thì làm phép cộng: ${a} + ${b} = ${a + b} cái bút.`,
      [a - b, a + b + 1],
    );
  },
  (rng) => {
    const tens = int(rng, 1, 7);
    const ones = int(rng, 5, 9);
    const a = tens * 10 + ones;
    const b = int(rng, 10 - ones, 9);
    return textSpec(
      `Kết quả ${a} + ${b} = ${a + b} là:`,
      'Đúng',
      ['Sai', 'Không tính được', 'Thiếu dữ kiện'],
      `Kiểm tra lại: ${a} + ${b} = ${a + b} nên kết quả đúng.`,
    );
  },
];

/* Chủ đề 5 — Hình phẳng: điểm, đoạn thẳng, đường gấp khúc, hình tứ giác */
export const chapter5 = [
  (_rng) =>
    textSpec(
      'Hình tứ giác có mấy cạnh?',
      '4 cạnh',
      ['3 cạnh', '5 cạnh', '6 cạnh'],
      'Hình tứ giác có 4 cạnh và 4 đỉnh.',
    ),
  (_rng) =>
    textSpec(
      'Hình tam giác có mấy đỉnh?',
      '3 đỉnh',
      ['2 đỉnh', '4 đỉnh', '5 đỉnh'],
      'Hình tam giác có 3 đỉnh và 3 cạnh.',
    ),
  (rng) => {
    const a = int(rng, 2, 6);
    const b = int(rng, 2, 6);
    const c = int(rng, 2, 6);
    return textSpec(
      `Đường gấp khúc gồm ba đoạn thẳng dài ${a} cm, ${b} cm, ${c} cm. Độ dài đường gấp khúc là:`,
      `${a + b + c} cm`,
      [`${a + b} cm`, `${a + b + c + 1} cm`, `${a * b * c} cm`],
      `Độ dài đường gấp khúc bằng tổng các đoạn: ${a} + ${b} + ${c} = ${a + b + c} cm.`,
    );
  },
  (rng) => {
    const a = int(rng, 3, 9);
    const b = int(rng, 3, 9);
    return textSpec(
      `Đoạn thẳng AB dài ${a} cm, đoạn thẳng BC dài ${b} cm. Đường gấp khúc ABC dài:`,
      `${a + b} cm`,
      [`${a - b < 0 ? b - a : a - b} cm`, `${a + b + 1} cm`, `${a + b + 10} cm`],
      `Cộng độ dài hai đoạn: ${a} + ${b} = ${a + b} cm.`,
    );
  },
  (_rng) =>
    textSpec(
      'Ba điểm cùng nằm trên một đường thẳng được gọi là:',
      'ba điểm thẳng hàng',
      ['ba điểm cong', 'ba điểm tròn', 'ba điểm vuông'],
      'Ba điểm cùng nằm trên một đường thẳng là ba điểm thẳng hàng.',
    ),
  (_rng) =>
    textSpec(
      'Đường thẳng được kéo dài về mấy phía?',
      'hai phía',
      ['một phía', 'ba phía', 'bốn phía'],
      'Đường thẳng được kéo dài mãi về hai phía.',
    ),
  (_rng) =>
    textSpec(
      'Một điểm thường được đặt tên bằng:',
      'chữ cái in hoa',
      ['chữ cái in thường', 'chữ số', 'hình tròn'],
      'Điểm được đặt tên bằng chữ cái in hoa như A, B, C.',
    ),
  (_rng) =>
    textSpec(
      'Hình nào dưới đây có 4 cạnh?',
      'Hình tứ giác',
      ['Hình tam giác', 'Hình tròn', 'Đường gấp khúc'],
      'Hình tứ giác là hình có 4 cạnh.',
    ),
  (rng) => {
    const a = int(rng, 3, 8);
    const b = int(rng, 3, 8);
    return textSpec(
      `Đoạn thẳng AB dài ${a} cm, đoạn thẳng CD dài ${b} cm. Cả hai đoạn thẳng dài:`,
      `${a + b} cm`,
      [`${a + b + 1} cm`, `${a + b + 2} cm`, `${a + b + 10} cm`],
      `Tổng độ dài hai đoạn: ${a} + ${b} = ${a + b} cm.`,
    );
  },
];

/* Chủ đề 6 — Ngày, giờ, phút, tháng */
export const chapter6 = [
  (_rng) =>
    textSpec(
      '1 giờ bằng bao nhiêu phút?',
      '60 phút',
      ['24 phút', '30 phút', '100 phút'],
      'Một giờ có 60 phút.',
    ),
  (_rng) =>
    textSpec(
      '1 ngày có bao nhiêu giờ?',
      '24 giờ',
      ['12 giờ', '20 giờ', '60 giờ'],
      'Một ngày có 24 giờ.',
    ),
  (_rng) =>
    textSpec(
      'Một tuần có mấy ngày?',
      '7 ngày',
      ['5 ngày', '6 ngày', '8 ngày'],
      'Một tuần có 7 ngày.',
    ),
  (_rng) =>
    textSpec(
      'Một năm có mấy tháng?',
      '12 tháng',
      ['10 tháng', '11 tháng', '24 tháng'],
      'Một năm có 12 tháng.',
    ),
  (rng) => {
    const month = pick(rng, [1, 3, 5, 7, 8, 10, 12]);
    return textSpec(
      `Tháng ${month} có bao nhiêu ngày?`,
      '31 ngày',
      ['28 ngày', '30 ngày', '29 ngày'],
      `Tháng ${month} là tháng có 31 ngày.`,
    );
  },
  (rng) => {
    const month = pick(rng, [4, 6, 9, 11]);
    return textSpec(
      `Tháng ${month} có bao nhiêu ngày?`,
      '30 ngày',
      ['28 ngày', '31 ngày', '29 ngày'],
      `Tháng ${month} là tháng có 30 ngày.`,
    );
  },
  (_rng) =>
    textSpec(
      'Tháng nào có 28 ngày (hoặc 29 ngày vào năm nhuận)?',
      'Tháng 2',
      ['Tháng 1', 'Tháng 4', 'Tháng 12'],
      'Tháng 2 có 28 ngày, năm nhuận có 29 ngày.',
    ),
  (rng) => {
    const hour = int(rng, 13, 23);
    return textSpec(
      `${hour} giờ còn gọi là mấy giờ?`,
      `${hour - 12} giờ chiều`,
      [`${hour - 11} giờ chiều`, `${hour - 12} giờ sáng`, `${hour - 10} giờ tối`],
      `${hour} - 12 = ${hour - 12}, nên ${hour} giờ là ${hour - 12} giờ chiều.`,
    );
  },
  (_rng) =>
    textSpec(
      '6 giờ 30 phút còn gọi là:',
      '6 giờ rưỡi',
      ['6 giờ 15 phút', '7 giờ', '5 giờ 30 phút'],
      '30 phút còn gọi là rưỡi, nên 6 giờ 30 phút là 6 giờ rưỡi.',
    ),
  (rng) => {
    const number = int(rng, 1, 11);
    return textSpec(
      `Kim dài chỉ số ${number} trên đồng hồ. Lúc đó là bao nhiêu phút?`,
      `${number * 5} phút`,
      [`${number * 10} phút`, `${number} phút`, `${number * 5 + 5} phút`],
      `Mỗi số trên đồng hồ ứng với 5 phút: ${number} × 5 = ${number * 5} phút.`,
    );
  },
  (rng) => {
    const days = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
    const index = int(rng, 0, 5);
    return textSpec(
      `Sau ${days[index]} là:`,
      days[index + 1],
      days.filter((day) => day !== days[index + 1]).slice(0, 3),
      `Thứ tự các ngày trong tuần: ${days.join(', ')}.`,
    );
  },
  (_rng) =>
    textSpec(
      'Trước thứ Hai là ngày nào?',
      'Chủ nhật',
      ['Thứ Ba', 'Thứ Bảy', 'Thứ Sáu'],
      'Chủ nhật là ngày đứng trước thứ Hai trong tuần.',
    ),
];
