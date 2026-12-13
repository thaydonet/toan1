import { formatThousands, int, numSpec, pick, readThreeDigit, textSpec } from './helpers.mjs';

/* Chủ đề 8 — Phép nhân, phép chia (bảng nhân/chia 2 và 5) */
export const chapter8 = [
  (rng) => {
    const a = int(rng, 1, 10);
    const b = pick(rng, [2, 5]);
    return numSpec(
      `${a} × ${b} = ?`,
      a * b,
      `Lấy ${a} nhóm, mỗi nhóm ${b}: ${a} × ${b} = ${a * b}.`,
      [a * b + b, a * b - b],
    );
  },
  (rng) => {
    const a = int(rng, 1, 5);
    const b = int(rng, 1, 5);
    return numSpec(`${a} × ${b} = ?`, a * b, `${a} × ${b} = ${a * b}.`, [a + b, a * b + 1]);
  },
  (rng) => {
    const b = pick(rng, [2, 5]);
    const q = int(rng, 2, 10);
    const a = b * q;
    return numSpec(`${a} : ${b} = ?`, q, `Vì ${q} × ${b} = ${a} nên ${a} : ${b} = ${q}.`, [
      q + 1,
      q - 1,
    ]);
  },
  (rng) => {
    const a = int(rng, 2, 9);
    const b = int(rng, 2, 5);
    return textSpec(
      `Trong phép nhân ${a} × ${b} = ${a * b}, ${a} và ${b} được gọi là:`,
      'thừa số',
      ['tích', 'số bị chia', 'thương'],
      `${a} và ${b} là các thừa số, ${a * b} là tích.`,
    );
  },
  (rng) => {
    const b = int(rng, 2, 5);
    const q = int(rng, 2, 9);
    const a = b * q;
    return textSpec(
      `Trong phép chia ${a} : ${b} = ${q}, ${a} được gọi là:`,
      'số bị chia',
      ['số chia', 'thương', 'thừa số'],
      `${a} là số bị chia, ${b} là số chia, ${q} là thương.`,
    );
  },
  (rng) => {
    const b = int(rng, 2, 5);
    const q = int(rng, 2, 9);
    const a = b * q;
    return textSpec(
      `Trong phép chia ${a} : ${b} = ${q}, ${q} được gọi là:`,
      'thương',
      ['số bị chia', 'số chia', 'thừa số'],
      `${a} là số bị chia, ${b} là số chia, ${q} là thương.`,
    );
  },
  (rng) => {
    const rows = int(rng, 2, 5);
    const per = int(rng, 2, 5);
    return numSpec(
      `Có ${rows} nhóm, mỗi nhóm ${per} bạn. Có tất cả bao nhiêu bạn?`,
      rows * per,
      `Lấy số nhóm nhân số bạn mỗi nhóm: ${rows} × ${per} = ${rows * per} bạn.`,
      [rows + per, rows * per + per],
    );
  },
  (rng) => {
    const groups = pick(rng, [2, 5]);
    const per = int(rng, 2, 8);
    const total = groups * per;
    return numSpec(
      `Chia đều ${total} cái kẹo cho ${groups} bạn. Mỗi bạn được mấy cái kẹo?`,
      per,
      `Lấy tổng chia số bạn: ${total} : ${groups} = ${per} cái.`,
      [per + 1, per - 1],
    );
  },
  (rng) => {
    const a = pick(rng, [2, 5]);
    const b = int(rng, 1, 9);
    return numSpec(
      `${a} × ${b} = ${b} × ?`,
      a,
      `Đổi chỗ các thừa số thì tích không đổi: ${a} × ${b} = ${b} × ${a}.`,
      [b, a + b],
    );
  },
  (rng) => {
    const groups = pick(rng, [2, 5]);
    const per = int(rng, 2, 9);
    const total = groups * per;
    return numSpec(
      `Có ${total} quả cam xếp đều vào ${groups} đĩa. Mỗi đĩa có mấy quả cam?`,
      per,
      `Chia đều: ${total} : ${groups} = ${per} quả.`,
      [per + 1, total - groups],
    );
  },
];

/* Chủ đề 9 — Khối trụ, khối cầu */
export const chapter9 = [
  (_rng) =>
    textSpec(
      'Khối cầu lăn được theo mấy hướng?',
      'mọi hướng',
      ['một hướng', 'hai hướng', 'không lăn được'],
      'Khối cầu có mặt cong nên lăn được theo mọi hướng.',
    ),
  (_rng) =>
    textSpec(
      'Khối trụ lăn được khi đặt như thế nào?',
      'nằm ngang',
      ['dựng đứng', 'úp xuống', 'nghiêng 45 độ'],
      'Khối trụ chỉ lăn được khi đặt nằm ngang.',
    ),
  (_rng) =>
    textSpec(
      'Quả bóng có dạng:',
      'khối cầu',
      ['khối trụ', 'khối lập phương', 'hình chữ nhật'],
      'Quả bóng có dạng khối cầu.',
    ),
  (_rng) =>
    textSpec(
      'Lon sữa có dạng:',
      'khối trụ',
      ['khối cầu', 'khối lập phương', 'hình tam giác'],
      'Lon sữa có dạng khối trụ.',
    ),
  (_rng) =>
    textSpec(
      'Hai mặt đáy của khối trụ là:',
      'hai hình tròn bằng nhau',
      ['hai hình vuông', 'hai hình tam giác', 'một hình tròn'],
      'Khối trụ có hai mặt đáy là hai hình tròn bằng nhau.',
    ),
  (_rng) =>
    textSpec(
      'Vật nào dưới đây không lăn được?',
      'Hộp sữa',
      ['Quả bóng', 'Viên bi', 'Quả địa cầu'],
      'Hộp sữa có các mặt phẳng nên không lăn được.',
    ),
  (_rng) =>
    textSpec(
      'Bề mặt của khối cầu là:',
      'mặt cong khép kín',
      ['mặt phẳng', 'hai mặt tròn', 'sáu mặt vuông'],
      'Khối cầu có bề mặt cong khép kín.',
    ),
  (_rng) =>
    textSpec(
      'Khối lập phương có mấy mặt?',
      '6 mặt',
      ['4 mặt', '5 mặt', '8 mặt'],
      'Khối lập phương có 6 mặt.',
    ),
  (_rng) =>
    textSpec(
      'Vật nào có dạng khối trụ?',
      'Hộp cầu lông',
      ['Quả bóng', 'Viên bi', 'Quyển sách'],
      'Hộp cầu lông có dạng khối trụ.',
    ),
];

/* Chủ đề 10 — Các số trong phạm vi 1 000 */
export const chapter10 = [
  (rng) => {
    const h = int(rng, 1, 9);
    const t = int(rng, 0, 9);
    const u = int(rng, 0, 9);
    const n = h * 100 + t * 10 + u;
    return numSpec(
      `Số gồm ${h} trăm, ${t} chục và ${u} đơn vị là:`,
      n,
      `${h} trăm, ${t} chục, ${u} đơn vị viết là ${n}.`,
      [h * 100 + t * 10, n + 10],
    );
  },
  (rng) => {
    const h = int(rng, 1, 9);
    const t = int(rng, 1, 9);
    const u = int(rng, 1, 9);
    const n = h * 100 + t * 10 + u;
    return textSpec(
      `Viết ${n} thành tổng các trăm, chục, đơn vị:`,
      `${h * 100} + ${t * 10} + ${u}`,
      [`${h * 100} + ${t * 10}`, `${h * 100} + ${u}`, `${h * 10} + ${t * 10} + ${u}`],
      `${n} = ${h * 100} + ${t * 10} + ${u}.`,
    );
  },
  (rng) => {
    const h = int(rng, 1, 9);
    const t = int(rng, 0, 9);
    const u = int(rng, 0, 9);
    const n = h * 100 + t * 10 + u;
    return textSpec(
      `Trong số ${n}, chữ số ${h} chỉ:`,
      `${h} trăm`,
      [`${h} chục`, `${h} đơn vị`, `${h} nghìn`],
      `Chữ số hàng trăm của ${n} là ${h}, chỉ ${h} trăm.`,
    );
  },
  (rng) => {
    const set = new Set();
    while (set.size < 4) set.add(int(rng, 100, 999));
    const nums = [...set];
    const answer = Math.max(...nums);
    return numSpec(
      `Số lớn nhất trong các số ${nums.join(', ')} là:`,
      answer,
      `So sánh từ hàng trăm: số ${answer} lớn nhất.`,
      nums.filter((n) => n !== answer),
    );
  },
  (_rng) =>
    textSpec(
      '10 trăm bằng:',
      '1 nghìn',
      ['1 chục', '1 trăm', '10 nghìn'],
      '10 trăm = 1 nghìn = 1 000.',
    ),
  (_rng) => numSpec('Số liền sau của 999 là:', 1000, 'Thêm 1 vào 999 được 1 000.', [998, 1001]),
  (_rng) =>
    textSpec(
      'Số tròn trăm lớn nhất có ba chữ số là:',
      '900',
      ['800', '990', '1 000'],
      'Các số tròn trăm có ba chữ số là 100, 200, ..., 900; lớn nhất là 900.',
    ),
  (rng) => {
    const n = pick(rng, [305, 450, 607, 240, 902, 530]);
    const alternatives = [n + 10, n - 10, n + 1].filter((value) => value > 100 && value < 1000);
    return textSpec(
      `Số ${n} đọc là:`,
      readThreeDigit(n),
      alternatives.map((value) => readThreeDigit(value)),
      `${n} đọc là ${readThreeDigit(n)}.`,
    );
  },
  (rng) => {
    const set = new Set();
    while (set.size < 4) set.add(int(rng, 100, 999));
    const nums = [...set];
    const answer = Math.min(...nums);
    return numSpec(
      `Số bé nhất trong các số ${nums.join(', ')} là:`,
      answer,
      `So sánh từ hàng trăm: số ${answer} bé nhất.`,
      nums.filter((n) => n !== answer),
    );
  },
  (rng) => {
    const h = int(rng, 5, 9);
    const u = int(rng, 1, 9);
    const n = h * 100 + u;
    return textSpec(
      `Viết ${n} thành tổng:`,
      `${h * 100} + ${u}`,
      [`${h * 100} + 10 + ${u}`, `${h * 100} + ${u * 10}`, `${h * 10} + ${u}`],
      `${n} gồm ${h} trăm và ${u} đơn vị nên ${n} = ${h * 100} + ${u}.`,
    );
  },
];

/* Chủ đề 11 — Độ dài (dm, m, km) và tiền Việt Nam */
export const chapter11 = [
  (_rng) =>
    textSpec(
      '1 m bằng bao nhiêu đề-xi-mét?',
      '10 dm',
      ['10 cm', '100 dm', '1 000 dm'],
      '1 m = 10 dm.',
    ),
  (_rng) =>
    textSpec(
      '1 m bằng bao nhiêu xăng-ti-mét?',
      '100 cm',
      ['10 cm', '1 000 cm', '10 dm'],
      '1 m = 100 cm.',
    ),
  (_rng) =>
    textSpec(
      '1 km bằng bao nhiêu mét?',
      '1 000 m',
      ['100 m', '10 m', '10 000 m'],
      '1 km = 1 000 m.',
    ),
  (_rng) =>
    textSpec(
      '1 dm bằng bao nhiêu xăng-ti-mét?',
      '10 cm',
      ['100 cm', '1 cm', '1 000 cm'],
      '1 dm = 10 cm.',
    ),
  (rng) => {
    const n = int(rng, 2, 9);
    return textSpec(
      `${n} m bằng bao nhiêu đề-xi-mét?`,
      `${n * 10} dm`,
      [`${n} dm`, `${n * 100} dm`, `${n * 10} cm`],
      `Mỗi mét bằng 10 dm nên ${n} m = ${n * 10} dm.`,
    );
  },
  (rng) => {
    const a = pick(rng, [1000, 2000, 5000]);
    const b = pick(rng, [1000, 2000, 5000]);
    const money = (value) => `${formatThousands(value)} đồng`;
    return textSpec(
      `${money(a)} + ${money(b)} = ?`,
      money(a + b),
      [money(a + b + 1000), money(Math.abs(a - b)), money(a + b - 1000)],
      `${formatThousands(a)} + ${formatThousands(b)} = ${formatThousands(a + b)} đồng.`,
    );
  },
  (rng) => {
    const pay = 10000;
    const price = pick(rng, [3000, 4000, 6000, 7000]);
    const money = (value) => `${formatThousands(value)} đồng`;
    return textSpec(
      `Mua một món đồ giá ${money(price)}, đưa ${money(pay)}. Người bán trả lại bao nhiêu tiền?`,
      money(pay - price),
      [money(pay - price + 1000), money(price), money(pay - price - 1000)],
      `Tiền trả lại: ${formatThousands(pay)} - ${formatThousands(price)} = ${formatThousands(pay - price)} đồng.`,
    );
  },
  (_rng) =>
    textSpec(
      'Tờ 5 000 đồng đổi được mấy tờ 1 000 đồng?',
      '5 tờ',
      ['2 tờ', '4 tờ', '10 tờ'],
      '5 000 : 1 000 = 5, nên đổi được 5 tờ.',
    ),
  (_rng) =>
    textSpec(
      'Chiều dài lớp học thường được đo bằng đơn vị nào?',
      'mét',
      ['mi-li-mét', 'ki-lô-mét', 'ki-lô-gam'],
      'Chiều dài lớp học thường đo bằng mét (m).',
    ),
  (_rng) =>
    textSpec(
      'Quãng đường giữa hai tỉnh thường được đo bằng đơn vị nào?',
      'ki-lô-mét',
      ['xăng-ti-mét', 'đề-xi-mét', 'mét'],
      'Quãng đường dài thường đo bằng ki-lô-mét (km).',
    ),
  (_rng) =>
    textSpec(
      'So sánh: 1 m ... 10 dm',
      'bằng nhau',
      ['lớn hơn', 'bé hơn', 'không so sánh được'],
      '1 m = 10 dm nên hai độ dài bằng nhau.',
    ),
];

/* Chủ đề 12 — Cộng, trừ trong phạm vi 1 000 */
export const chapter12 = [
  (rng) => {
    const h1 = int(rng, 1, 4);
    const t1 = int(rng, 1, 4);
    const u1 = int(rng, 1, 4);
    const h2 = int(rng, 1, 9 - h1);
    const t2 = int(rng, 1, 9 - t1);
    const u2 = int(rng, 1, 9 - u1);
    const a = h1 * 100 + t1 * 10 + u1;
    const b = h2 * 100 + t2 * 10 + u2;
    return numSpec(
      `${a} + ${b} = ?`,
      a + b,
      `Cộng từ phải sang trái, không có nhớ: ${a} + ${b} = ${a + b}.`,
      [a + b + 10, a + b - 10],
    );
  },
  (rng) => {
    let a = 0;
    let b = 0;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      a = int(rng, 120, 480);
      b = int(rng, 120, 480);
      if ((a % 10) + (b % 10) >= 10 && a + b < 1000) break;
    }
    return numSpec(`${a} + ${b} = ?`, a + b, `Hàng đơn vị có nhớ 1 chục: ${a} + ${b} = ${a + b}.`, [
      a + b + 10,
      a + b - 10,
    ]);
  },
  (rng) => {
    const h1 = int(rng, 3, 9);
    const h2 = int(rng, 1, h1 - 1);
    const t1 = int(rng, 2, 9);
    const t2 = int(rng, 0, t1);
    const u1 = int(rng, 2, 9);
    const u2 = int(rng, 0, u1);
    const a = h1 * 100 + t1 * 10 + u1;
    const b = h2 * 100 + t2 * 10 + u2;
    return numSpec(
      `${a} - ${b} = ?`,
      a - b,
      `Trừ từ phải sang trái, không mượn: ${a} - ${b} = ${a - b}.`,
      [a - b + 10, a - b - 10],
    );
  },
  (rng) => {
    const h1 = int(rng, 3, 9);
    const t1 = int(rng, 2, 9);
    const u1 = int(rng, 0, 4);
    const h2 = int(rng, 1, h1 - 1);
    const t2 = int(rng, 0, t1 - 1);
    const u2 = int(rng, u1 + 1, 9);
    const a = h1 * 100 + t1 * 10 + u1;
    const b = h2 * 100 + t2 * 10 + u2;
    return numSpec(
      `${a} - ${b} = ?`,
      a - b,
      `Mượn 1 chục rồi trừ từ phải sang trái: ${a} - ${b} = ${a - b}.`,
      [a - b + 10, a - b - 10],
    );
  },
  (rng) => {
    const b = int(rng, 50, 300);
    const total = int(rng, 400, 900);
    const x = total - b;
    return numSpec(
      `Tìm x: x + ${b} = ${total}`,
      x,
      `Lấy tổng trừ số hạng đã biết: ${total} - ${b} = ${x}.`,
      [total + b, x + 10],
    );
  },
  (rng) => {
    const a = int(rng, 200, 600);
    const b = int(rng, 100, 300);
    return numSpec(
      `Thư viện có ${a} quyển sách, nhận thêm ${b} quyển. Thư viện có tất cả bao nhiêu quyển sách?`,
      a + b,
      `Nhận thêm thì cộng: ${a} + ${b} = ${a + b} quyển.`,
      [a - b, a + b + 10],
    );
  },
  (rng) => {
    const a = int(rng, 100, 400);
    const b = int(rng, 100, 400);
    const c = a + b + pick(rng, [-10, 0, 10]);
    const answer = c === a + b ? 'bằng nhau' : c > a + b ? 'bé hơn' : 'lớn hơn';
    return textSpec(
      `So sánh: ${a} + ${b} ... ${c}`,
      answer,
      ['lớn hơn', 'bé hơn', 'bằng nhau'],
      `${a} + ${b} = ${a + b}; so sánh ${a + b} với ${c} nên ${answer}.`,
    );
  },
  (rng) => {
    const h1 = int(rng, 1, 4);
    const h2 = int(rng, 1, 5);
    return numSpec(
      `${h1 * 100} + ${h2 * 100} = ?`,
      (h1 + h2) * 100,
      `${h1} trăm + ${h2} trăm = ${h1 + h2} trăm = ${(h1 + h2) * 100}.`,
      [(h1 + h2) * 100 + 100, (h1 + h2) * 100 - 100],
    );
  },
  (rng) => {
    const h1 = int(rng, 5, 9);
    const h2 = int(rng, 1, h1 - 1);
    return numSpec(
      `${h1 * 100} - ${h2 * 100} = ?`,
      (h1 - h2) * 100,
      `${h1} trăm - ${h2} trăm = ${h1 - h2} trăm = ${(h1 - h2) * 100}.`,
      [(h1 - h2) * 100 + 100, (h1 - h2) * 100 - 100],
    );
  },
  (rng) => {
    const aTens = int(rng, 6, 9);
    const bTens = int(rng, 10 - aTens, 9);
    const a = int(rng, 1, 4) * 100 + aTens * 10 + int(rng, 0, 9);
    const b = int(rng, 1, 4) * 100 + bTens * 10 + int(rng, 0, 9);
    return textSpec(
      `Khi cộng ${a} + ${b}, hàng chục có ${aTens} + ${bTens} = ${aTens + bTens}, ta viết ${(aTens + bTens) % 10} và nhớ mấy trăm?`,
      '1 trăm',
      ['0 trăm', '2 trăm', '3 trăm'],
      `${aTens} + ${bTens} = ${aTens + bTens}, viết ${(aTens + bTens) % 10} nhớ 1 trăm.`,
    );
  },
];

/* Chủ đề 13 — Thống kê, xác suất */
export const chapter13 = [
  (rng) => {
    const n = int(rng, 2, 8);
    return numSpec(
      `Mỗi ★ biểu diễn 1 bạn. Nhóm A có ${n} ★. Nhóm A có mấy bạn?`,
      n,
      `Mỗi ★ là 1 bạn nên ${n} ★ là ${n} bạn.`,
      [n + 1, n - 1],
    );
  },
  (rng) => {
    const a = int(rng, 5, 9);
    const b = int(rng, 2, a - 1);
    return numSpec(
      `Biểu đồ tranh cho biết: xoài ${a} quả, táo ${b} quả. Xoài nhiều hơn táo bao nhiêu quả?`,
      a - b,
      `Lấy số lớn trừ số bé: ${a} - ${b} = ${a - b} quả.`,
      [a + b, a - b + 1],
    );
  },
  (rng) => {
    const a = int(rng, 2, 7);
    const b = int(rng, 2, 7);
    return numSpec(
      `Số bạn thích cam là ${a}, thích táo là ${b}. Có tất cả bao nhiêu bạn?`,
      a + b,
      `Cộng số liệu hai nhóm: ${a} + ${b} = ${a + b} bạn.`,
      [a - b, a + b + 1],
    );
  },
  (rng) => {
    const n = int(rng, 2, 5);
    return numSpec(
      `Mỗi ★ biểu diễn 2 bạn. ${n} ★ biểu diễn mấy bạn?`,
      n * 2,
      `Mỗi ★ là 2 bạn nên ${n} × 2 = ${n * 2} bạn.`,
      [n, n * 2 + 2],
    );
  },
  (_rng) =>
    textSpec(
      'Trong túi chỉ có bóng đỏ. Lấy ra một quả, khả năng là:',
      'chắc chắn là bóng đỏ',
      ['có thể là bóng xanh', 'không thể là bóng đỏ', 'chắc chắn là bóng xanh'],
      'Trong túi chỉ có bóng đỏ nên lấy ra chắc chắn là bóng đỏ.',
    ),
  (_rng) =>
    textSpec(
      'Trong túi có bóng đỏ và bóng xanh. Lấy ra một quả, khả năng là:',
      'có thể là bóng đỏ hoặc bóng xanh',
      ['chắc chắn là bóng đỏ', 'chắc chắn là bóng xanh', 'không thể là bóng đỏ'],
      'Có cả hai màu nên có thể lấy được bóng đỏ hoặc bóng xanh.',
    ),
  (_rng) =>
    textSpec(
      'Trong túi chỉ có bóng xanh, lấy ra một quả bóng đỏ là sự kiện:',
      'không thể',
      ['chắc chắn', 'có thể', 'luôn luôn'],
      'Trong túi không có bóng đỏ nên không thể lấy được bóng đỏ.',
    ),
  (rng) => {
    const n = int(rng, 2, 8);
    return numSpec(
      `${'| '.repeat(n)}ứng với mấy lần kiểm đếm?`,
      n,
      `Mỗi vạch là một lần kiểm đếm, có ${n} vạch nên đếm được ${n}.`,
      [n + 1, n - 1],
    );
  },
  (_rng) =>
    textSpec(
      'Bảng kiểm đếm dùng để:',
      'ghi lại số lượng',
      ['đo độ dài', 'đo khối lượng', 'xem giờ'],
      'Bảng kiểm đếm dùng để ghi lại số lượng khi thu thập số liệu.',
    ),
  (rng) => {
    const a = int(rng, 4, 9);
    const b = int(rng, 2, a - 1);
    return numSpec(
      `Biểu đồ tranh: nhóm A có ${a} ★, nhóm B có ${b} ★. Nhóm A hơn nhóm B mấy ★?`,
      a - b,
      `Lấy ${a} - ${b} = ${a - b} ★.`,
      [a + b, a - b + 1],
    );
  },
];
