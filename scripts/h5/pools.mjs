import { formatThousands, int, numSpec, pick, textSpec } from '../h4/helpers.mjs';
import {
  addMissingTerm,
  addWithin,
  circleDiameter,
  clockMinute,
  compareLarge,
  compareTemperatures,
  convertUnit,
  divRemainder,
  divTable,
  eventChance,
  expressionValue,
  leapYear,
  midpoint,
  missingSide,
  moneyCalculate,
  mulTable,
  mulTwoDigit,
  perimeterArea,
  romanMatch,
  roundTo,
  statisticsRead,
  subWithin,
} from './helpers.mjs';

/* ---------- Tiện ích câu hỏi bổ sung ---------- */

const placeValue = (digits) => (rng) => {
  const parts = digits.map(
    (label) => `${label}: ${int(rng, label === 'nghìn' || label === 'chục nghìn' ? 1 : 0, 9)}`,
  );
  const value = digits.reduce((total, label, index) => {
    const digit = Number(parts[index].split(': ')[1]);
    const places = ['chục nghìn', 'nghìn', 'trăm', 'chục', 'đơn vị'];
    return total + digit * 10 ** (places.length - 1 - places.indexOf(label));
  }, 0);
  return numSpec(
    `Số gồm ${parts.join(', ')} là:`,
    value,
    `Viết các chữ số theo đúng hàng ta được ${formatThousands(value)}.`,
    [value + 10, value + 100],
  );
};

const readNumber = (min, max) => (rng) => {
  const n = int(rng, min, max);
  const wrong = [n + 10, n - 10, n + 1].filter((value) => value >= min && value <= max);
  return textSpec(
    `Số ${formatThousands(n)} đọc là:`,
    readVietnamese(n),
    wrong.map(readVietnamese),
    `${formatThousands(n)} đọc là "${readVietnamese(n)}".`,
  );
};

function readVietnamese(n) {
  const text = formatThousands(n).split(' ');
  const groups = ['', 'nghìn', 'triệu'];
  const words = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const readThree = (value) => {
    const h = Math.floor(value / 100);
    const t = Math.floor((value % 100) / 10);
    const u = value % 10;
    let out = h ? `${words[h]} trăm` : '';
    if (t === 0 && u && h) out += ' linh';
    if (t === 1) out += ' mười';
    else if (t > 1) out += ` ${words[t]} mươi`;
    if (u === 1 && t > 1) out += ' mốt';
    else if (u === 5 && t > 1) out += ' lăm';
    else if (u) out += ` ${words[u]}`;
    return out.trim();
  };
  return text
    .map((group, index) => {
      const value = Number(group);
      if (!value) return '';
      const suffix = groups[text.length - 1 - index];
      return `${readThree(value)} ${suffix}`.trim();
    })
    .filter(Boolean)
    .join(' ');
}

const angleFact = (rng) => {
  const angle = pick(rng, [30, 45, 60, 90, 120, 180]);
  const answer =
    angle === 90 ? 'góc vuông' : angle < 90 ? 'góc nhọn' : angle < 180 ? 'góc tù' : 'góc bẹt';
  return textSpec(
    `Góc có số đo ${angle}° là:`,
    answer,
    ['góc vuông', 'góc nhọn', 'góc tù', 'góc bẹt'].filter((item) => item !== answer).slice(0, 3),
    `${angle}° tương ứng với ${answer}.`,
  );
};

const shapeFact = [
  (_rng) =>
    textSpec(
      'Hình chữ nhật có mấy cạnh?',
      '4 cạnh',
      ['3 cạnh', '5 cạnh', '6 cạnh'],
      'Hình chữ nhật có 4 cạnh và 4 góc vuông.',
    ),
  (_rng) =>
    textSpec(
      'Hình vuông có mấy cạnh bằng nhau?',
      '4 cạnh',
      ['2 cạnh', '3 cạnh', '5 cạnh'],
      'Hình vuông có 4 cạnh bằng nhau.',
    ),
  (_rng) =>
    textSpec(
      'Hình tứ giác có mấy đỉnh?',
      '4 đỉnh',
      ['3 đỉnh', '5 đỉnh', '6 đỉnh'],
      'Hình tứ giác có 4 cạnh và 4 đỉnh.',
    ),
];

const solidFact = [
  (_rng) =>
    textSpec(
      'Khối lập phương có mấy mặt?',
      '6 mặt',
      ['4 mặt', '5 mặt', '8 mặt'],
      'Khối lập phương có 6 mặt vuông.',
    ),
  (_rng) =>
    textSpec(
      'Khối hộp chữ nhật có mấy đỉnh?',
      '8 đỉnh',
      ['6 đỉnh', '4 đỉnh', '12 đỉnh'],
      'Khối hộp chữ nhật có 8 đỉnh, 12 cạnh, 6 mặt.',
    ),
  (_rng) =>
    textSpec(
      'Khối lập phương có mấy cạnh?',
      '12 cạnh',
      ['8 cạnh', '6 cạnh', '10 cạnh'],
      'Khối lập phương có 12 cạnh.',
    ),
];

const multipleCompare = (rng) => {
  const base = int(rng, 3, 12);
  const times = int(rng, 2, 5);
  return numSpec(
    `Số ${base * times} gấp số ${base} mấy lần?`,
    times,
    `Lấy ${base * times} : ${base} = ${times} lần.`,
    [times + 1, base],
  );
};

const decreaseTimes = (rng) => {
  const base = int(rng, 3, 12);
  const times = int(rng, 2, 5);
  return numSpec(
    `Giảm số ${base * times} đi ${times} lần thì được:`,
    base,
    `Lấy ${base * times} : ${times} = ${base}.`,
    [base * times, base + 1],
  );
};

const twoStep = (rng) => {
  const groups = int(rng, 2, 6);
  const each = int(rng, 3, 9);
  const extra = int(rng, 2, 8);
  return numSpec(
    `Có ${groups} hộp, mỗi hộp ${each} cái bút, thêm ${extra} cái nữa. Có tất cả bao nhiêu cái?`,
    groups * each + extra,
    `Bước 1: ${groups} × ${each} = ${groups * each}. Bước 2: ${groups * each} + ${extra} = ${groups * each + extra}.`,
    [groups * each, groups + each + extra],
  );
};

const mulThreeDigit = (rng) => {
  const a = int(rng, 101, 999);
  const b = int(rng, 2, 9);
  return numSpec(`${a} × ${b} = ?`, a * b, `Nhân ${a} với ${b}: ${a} × ${b} = ${a * b}.`, [
    a * b + b,
    a * b - b,
  ]);
};

const divThreeDigit = (rng) => {
  const divisor = int(rng, 2, 9);
  const quotient = int(rng, 21, 99);
  const value = divisor * quotient;
  return numSpec(
    `${value} : ${divisor} = ?`,
    quotient,
    `Vì ${quotient} × ${divisor} = ${value} nên ${value} : ${divisor} = ${quotient}.`,
    [quotient + 1, quotient - 1],
  );
};

const missingFactor = (rng) => {
  const b = int(rng, 3, 9);
  const q = int(rng, 11, 99);
  const value = b * q;
  return numSpec(
    `Tìm x: x × ${b} = ${value}`,
    q,
    `Lấy tích chia thừa số đã biết: ${value} : ${b} = ${q}.`,
    [q + 1, q * 2],
  );
};

const monthDays = (rng) => {
  const month = pick(rng, [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 2]);
  const days = month === 2 ? '28 hoặc 29' : [4, 6, 9, 11].includes(month) ? '30' : '31';
  return textSpec(
    `Tháng ${month} có bao nhiêu ngày?`,
    `${days} ngày`,
    ['28 ngày', '30 ngày', '31 ngày'].filter((item) => item !== `${days} ngày`).slice(0, 3),
    `Tháng ${month} có ${days} ngày.`,
  );
};

const elapsedTime = (rng) => {
  const start = int(rng, 6, 18);
  const duration = int(rng, 1, 4);
  return textSpec(
    `Lúc ${start} giờ em bắt đầu học, học trong ${duration} giờ. Em học xong lúc mấy giờ?`,
    `${start + duration} giờ`,
    [`${start + duration + 1} giờ`, `${start - duration} giờ`, `${start} giờ`],
    `Cộng thời gian học vào giờ bắt đầu: ${start} + ${duration} = ${start + duration} giờ.`,
  );
};

const mulFiveDigit = (rng) => {
  const a = int(rng, 10001, 99999);
  const b = int(rng, 2, 9);
  return numSpec(`${a} × ${b} = ?`, a * b, `${a} × ${b} = ${a * b}.`, [a * b + b, a * b - b]);
};

const divFiveDigit = (rng) => {
  const divisor = int(rng, 2, 9);
  const quotient = int(rng, 1001, 9999);
  const value = divisor * quotient;
  return numSpec(`${value} : ${divisor} = ?`, quotient, `${value} : ${divisor} = ${quotient}.`, [
    quotient + 1,
    quotient - 1,
  ]);
};

const tallyRead = (rng) => {
  const marks = int(rng, 6, 20);
  return numSpec(
    `Bảng kiểm đếm có ${Math.floor(marks / 5)} nhóm 5 vạch và ${marks % 5} vạch lẻ. Có bao nhiêu vạch?`,
    marks,
    `${Math.floor(marks / 5)} × 5 + ${marks % 5} = ${marks} vạch.`,
    [marks + 5, marks - 1],
  );
};

const areaUnit = (rng) => {
  const cells = int(rng, 6, 30);
  return textSpec(
    `Hình được phủ bởi ${cells} ô vuông cạnh 1 cm. Diện tích hình là:`,
    `${cells} cm²`,
    [`${cells} cm`, `${cells + 1} cm²`, `${cells * 2} cm²`],
    `Mỗi ô vuông có diện tích 1 cm² nên diện tích hình là ${cells} cm².`,
  );
};

const perimeterSquare = (rng) => {
  const side = int(rng, 3, 20);
  return numSpec(
    `Hình vuông có cạnh ${side} cm. Chu vi là:`,
    side * 4,
    `Chu vi hình vuông = cạnh × 4 = ${side} × 4 = ${side * 4} cm.`,
    [side * side, side * 4 + 4],
  );
};

const estimateResult = (rng) => {
  const a = int(rng, 11000, 89000);
  const b = int(rng, 1000, 9000);
  return numSpec(
    `${formatThousands(a)} + ${formatThousands(b)} = ?`,
    a + b,
    `Cộng ${formatThousands(a)} với ${formatThousands(b)} được ${formatThousands(a + b)}.`,
    [a + b + 1000, a + b - 1000],
  );
};

/* ---------- 16 nhóm câu hỏi theo chủ đề ---------- */

const ch1 = [
  (rng) => placeValue(['trăm', 'chục', 'đơn vị'])(rng),
  addWithin(100, 900),
  subWithin(900),
  addMissingTerm(700),
  mulTable(2),
  divTable(2),
  mulTable(5),
  divTable(5),
  (rng) => readNumber(100, 999)(rng),
  multipleCompare,
];

const ch2 = [
  mulTable(3),
  mulTable(4),
  mulTable(6),
  mulTable(7),
  mulTable(8),
  mulTable(9),
  divTable(3),
  divTable(4),
  divTable(6),
  divTable(7),
  divTable(8),
  divTable(9),
  multipleCompare,
  (_rng) =>
    textSpec(
      'Trong phép nhân 6 × 7 = 42, số 42 gọi là:',
      'tích',
      ['thừa số', 'tổng', 'thương'],
      'Kết quả phép nhân gọi là tích.',
    ),
];

const ch3 = [
  midpoint(),
  circleDiameter(),
  angleFact,
  ...shapeFact,
  ...solidFact,
  (_rng) =>
    textSpec(
      'Đường tròn có tâm O, bán kính 4 cm. Đường kính dài:',
      '8 cm',
      ['4 cm', '2 cm', '16 cm'],
      'Đường kính = 2 × bán kính = 8 cm.',
    ),
  (_rng) =>
    textSpec(
      'Ê-ke dùng để kiểm tra:',
      'góc vuông',
      ['góc nhọn', 'độ dài', 'khối lượng'],
      'Ê-ke có góc vuông 90° để kiểm tra góc vuông.',
    ),
];

const ch4 = [
  mulTwoDigit(),
  divRemainder(),
  expressionValue(),
  addWithin(21, 99),
  subWithin(99),
  multipleCompare,
  decreaseTimes,
  twoStep,
  divTable(3),
  divTable(5),
];

const ch5 = [
  convertUnit('cm', 'mm', 10),
  convertUnit('m', 'cm', 100),
  convertUnit('kg', 'g', 1000),
  convertUnit('l', 'ml', 1000),
  compareTemperatures(),
  (_rng) =>
    textSpec(
      '1 cm bằng bao nhiêu mi-li-mét?',
      '10 mm',
      ['100 mm', '1 mm', '1 000 mm'],
      '1 cm = 10 mm.',
    ),
  (_rng) =>
    textSpec(
      '1 ki-lô-gam bằng bao nhiêu gam?',
      '1 000 g',
      ['100 g', '10 g', '10 000 g'],
      '1 kg = 1 000 g.',
    ),
  (_rng) =>
    textSpec(
      'Nhiệt kế chỉ 25 °C. Đọc là:',
      '25 độ C',
      ['25 phút', '25 cm', '25 gam'],
      'Đơn vị nhiệt độ là độ C.',
    ),
];

const ch6 = [
  mulThreeDigit,
  divThreeDigit,
  expressionValue(),
  missingFactor,
  mulTwoDigit(),
  divRemainder(),
  multipleCompare,
  (_rng) =>
    textSpec(
      '0 nhân với bất kì số nào cũng bằng:',
      '0',
      ['số đó', '1', '10'],
      '0 × a = 0 với mọi a.',
    ),
  (_rng) => numSpec('12 × 0 = ?', 0, '12 × 0 = 0.', [12, 1]),
  (_rng) => numSpec('0 : 7 = ?', 0, '0 chia cho số khác 0 được 0.', [7, 1]),
];

const ch7 = [...ch1, ...ch2, ...ch3, ...ch4, ...ch5];

const ch8 = [
  (rng) => placeValue(['nghìn', 'trăm', 'chục', 'đơn vị'])(rng),
  compareLarge(1000, 9999),
  romanMatch(),
  roundTo(10, 1000, 9999),
  roundTo(100, 1000, 9999),
  (rng) => readNumber(1000, 9999)(rng),
  (_rng) => numSpec('Số lớn nhất có bốn chữ số là:', 9999, 'Các chữ số đều là 9.', [9990, 10000]),
  (_rng) =>
    numSpec(
      'Số nhỏ nhất có bốn chữ số là:',
      1000,
      'Chữ số đầu tiên là 1, các chữ số còn lại là 0.',
      [1001, 999],
    ),
  (_rng) =>
    textSpec('Chữ số La Mã XX có giá trị:', '20', ['10', '15', '25'], 'XX = X + X = 10 + 10 = 20.'),
  subWithin(9999),
];

const ch9 = [
  perimeterArea(),
  missingSide(),
  perimeterSquare,
  areaUnit,
  (_rng) =>
    numSpec(
      'Hình chữ nhật dài 12 cm, rộng 5 cm. Chu vi là:',
      34,
      '(12 + 5) × 2 = 34 cm.',
      [60, 17],
    ),
  (_rng) =>
    numSpec('Hình chữ nhật dài 12 cm, rộng 5 cm. Diện tích là:', 60, '12 × 5 = 60 cm².', [34, 17]),
  (_rng) =>
    textSpec('Đơn vị của chu vi là:', 'cm', ['cm²', 'kg', 'l'], 'Chu vi đo độ dài nên dùng cm.'),
  (_rng) =>
    textSpec(
      'Đơn vị của diện tích là:',
      'cm²',
      ['cm', 'g', '°C'],
      'Diện tích đo bằng ô vuông nên dùng cm².',
    ),
  (_rng) => numSpec('Hình vuông cạnh 9 cm có diện tích:', 81, '9 × 9 = 81 cm².', [36, 18]),
];

const ch10 = [
  addWithin(1000, 9999),
  subWithin(9999),
  mulThreeDigit,
  divThreeDigit,
  expressionValue(),
  roundTo(1000, 1000, 9999),
  compareLarge(1000, 9999),
  addMissingTerm(9000),
  (_rng) =>
    textSpec(
      'Tính nhẩm 2 000 + 3 000 = ?',
      '5 000',
      ['4 000', '6 000', '500'],
      '2 nghìn + 3 nghìn = 5 nghìn.',
    ),
  (_rng) => numSpec('8 000 - 3 000 = ?', 5000, '8 nghìn - 3 nghìn = 5 nghìn.', [4000, 11000]),
];

const ch11 = [
  (rng) => placeValue(['chục nghìn', 'nghìn', 'trăm', 'chục', 'đơn vị'])(rng),
  compareLarge(10000, 99999),
  roundTo(1000, 10000, 99999),
  roundTo(10000, 10000, 99999),
  (rng) => readNumber(10000, 99999)(rng),
  (_rng) =>
    numSpec(
      'Số nhỏ nhất có năm chữ số là:',
      10000,
      'Chữ số đầu là 1, bốn chữ số sau là 0.',
      [10001, 9999],
    ),
  (_rng) =>
    numSpec('Số lớn nhất có năm chữ số là:', 99999, 'Cả năm chữ số đều là 9.', [99990, 100000]),
  (_rng) =>
    textSpec(
      'Trong số 54 321, chữ số 5 chỉ:',
      '5 chục nghìn',
      ['5 nghìn', '5 trăm', '5 đơn vị'],
      'Chữ số 5 đứng ở hàng chục nghìn.',
    ),
  addWithin(10000, 99000),
  subWithin(99999),
];

const ch12 = [
  addWithin(10000, 99999),
  subWithin(99999),
  addMissingTerm(99000),
  estimateResult,
  compareLarge(10000, 99999),
  (_rng) =>
    numSpec('25 000 + 13 000 = ?', 38000, '25 nghìn + 13 nghìn = 38 nghìn.', [37000, 48000]),
  (_rng) =>
    numSpec('48 000 - 12 000 = ?', 36000, '48 nghìn - 12 nghìn = 36 nghìn.', [60000, 35000]),
  (_rng) =>
    textSpec(
      'Đặt tính cộng số có năm chữ số thì phải:',
      'thẳng cột các hàng',
      ['căn trái', 'bỏ hàng nghìn', 'viết ngược'],
      'Các chữ số cùng hàng phải thẳng cột.',
    ),
];

const ch13 = [
  clockMinute(),
  leapYear(),
  moneyCalculate(),
  monthDays,
  elapsedTime,
  (_rng) =>
    textSpec(
      '1 giờ bằng bao nhiêu phút?',
      '60 phút',
      ['24 phút', '30 phút', '100 phút'],
      'Một giờ có 60 phút.',
    ),
  (_rng) =>
    textSpec(
      'Năm nhuận có bao nhiêu ngày?',
      '366 ngày',
      ['365 ngày', '360 ngày', '364 ngày'],
      'Năm nhuận tháng 2 có 29 ngày nên cả năm có 366 ngày.',
    ),
  (_rng) =>
    textSpec(
      'Tờ 100 000 đồng gồm mấy tờ 20 000 đồng?',
      '5 tờ',
      ['4 tờ', '10 tờ', '2 tờ'],
      '100 000 : 20 000 = 5 tờ.',
    ),
  (_rng) =>
    textSpec(
      'Kim phút chỉ số 3 thì là bao nhiêu phút?',
      '15 phút',
      ['3 phút', '30 phút', '20 phút'],
      'Mỗi số là 5 phút: 3 × 5 = 15 phút.',
    ),
];

const ch14 = [
  mulFiveDigit,
  divFiveDigit,
  expressionValue(),
  divRemainder(),
  compareLarge(10000, 99999),
  (_rng) => numSpec('30 000 × 2 = ?', 60000, '30 nghìn × 2 = 60 nghìn.', [32000, 62000]),
  (_rng) => numSpec('80 000 : 4 = ?', 20000, '80 nghìn : 4 = 20 nghìn.', [22000, 40000]),
  (_rng) =>
    textSpec(
      'Trong phép chia có dư, số dư luôn:',
      'bé hơn số chia',
      ['lớn hơn số chia', 'bằng số chia', 'bằng 0'],
      'Số dư phải bé hơn số chia.',
    ),
];

const ch15 = [
  statisticsRead(),
  ...Array.from({ length: 5 }, () => eventChance),
  tallyRead,
  (_rng) =>
    textSpec(
      'Bảng thống kê dùng để:',
      'ghi số liệu',
      ['đo nhiệt', 'vẽ góc', 'cân đồ vật'],
      'Bảng thống kê ghi lại số liệu thu thập được.',
    ),
  (_rng) =>
    textSpec(
      'Tung đồng xu 10 lần, mặt sấp ra 6 lần. Mặt ngửa ra mấy lần?',
      '4 lần',
      ['6 lần', '5 lần', '16 lần'],
      '10 - 6 = 4 lần.',
    ),
];

const ch16 = [
  ...ch1,
  ...ch2,
  ...ch3,
  ...ch4,
  ...ch5,
  ...ch6,
  ...ch8,
  ...ch9,
  ...ch10,
  ...ch11,
  ...ch12,
  ...ch13,
  ...ch14,
  ...ch15,
];

export const chapterPools = [
  ch1,
  ch2,
  ch3,
  ch4,
  ch5,
  ch6,
  ch7,
  ch8,
  ch9,
  ch10,
  ch11,
  ch12,
  ch13,
  ch14,
  ch15,
  ch16,
];
