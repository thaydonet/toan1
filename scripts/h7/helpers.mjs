/* Tiện ích và khuôn câu hỏi dùng cho script nâng cấp Toán Lớp 5 (Sprint H7). */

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

export { fracLatex, fracText, gcd, reduceFrac, sameFracValue } from '../h6/helpers.mjs';

import { formatThousands, int, numSpec, pick, textSpec } from '../h4/helpers.mjs';
import { fracText, gcd } from '../h6/helpers.mjs';

/* Định dạng số thập phân từ đơn vị nguyên: units / 10^digits, dấu phẩy kiểu Việt Nam. */
export function fmtDecUnits(units, digits = 2) {
  const scale = 10 ** digits;
  const sign = units < 0 ? '-' : '';
  const abs = Math.abs(Math.round(units));
  const whole = Math.floor(abs / scale);
  const fracPart = abs % scale;
  const fracTextPart = String(fracPart).padStart(digits, '0').replace(/0+$/, '');
  const wholeText = formatThousands(whole);
  return fracTextPart ? `${sign}${wholeText},${fracTextPart}` : `${sign}${wholeText}`;
}

export function decSpec(prompt, units, digits, explanation, offsets = []) {
  const candidates = offsets.length ? offsets : [10 ** digits, 1, -(10 ** digits)];
  const wrong = [];
  for (const offset of candidates) {
    const value = units + offset;
    if (value < 0) continue;
    const text = fmtDecUnits(value, digits);
    if (text !== fmtDecUnits(units, digits) && !wrong.includes(text)) wrong.push(text);
    if (wrong.length === 3) break;
  }
  let pad = 1;
  while (wrong.length < 3 && pad < 200) {
    const text = fmtDecUnits(Math.max(0, units + pad * 7), digits);
    if (text !== fmtDecUnits(units, digits) && !wrong.includes(text)) wrong.push(text);
    pad += 1;
  }
  return textSpec(prompt, fmtDecUnits(units, digits), wrong.slice(0, 3), explanation);
}

export function decAdd() {
  return (rng) => {
    const a = int(rng, 12, 999);
    const b = int(rng, 12, 999);
    return decSpec(
      `${fmtDecUnits(a, 2)} + ${fmtDecUnits(b, 2)} = ?`,
      a + b,
      2,
      `${fmtDecUnits(a, 2)} + ${fmtDecUnits(b, 2)} = ${fmtDecUnits(a + b, 2)}.`,
      [100, 10, -100],
    );
  };
}

export function decSub() {
  return (rng) => {
    const a = int(rng, 200, 999);
    const b = int(rng, 12, a - 12);
    return decSpec(
      `${fmtDecUnits(a, 2)} - ${fmtDecUnits(b, 2)} = ?`,
      a - b,
      2,
      `${fmtDecUnits(a, 2)} - ${fmtDecUnits(b, 2)} = ${fmtDecUnits(a - b, 2)}.`,
      [100, 1, -10],
    );
  };
}

export function decMulByInt() {
  return (rng) => {
    const a = int(rng, 12, 999);
    const b = int(rng, 2, 9);
    return decSpec(
      `${fmtDecUnits(a, 2)} × ${b} = ?`,
      a * b,
      2,
      `${fmtDecUnits(a, 2)} × ${b} = ${fmtDecUnits(a * b, 2)}.`,
      [a, b * 10, -a],
    );
  };
}

export function decDivByInt() {
  return (rng) => {
    const b = int(rng, 2, 9);
    const q = int(rng, 15, 300);
    const a = b * q;
    return decSpec(
      `${fmtDecUnits(a, 2)} : ${b} = ?`,
      q,
      2,
      `${fmtDecUnits(a, 2)} : ${b} = ${fmtDecUnits(q, 2)}.`,
      [10, 100, -10],
    );
  };
}

export function decCompare() {
  return (rng) => {
    const a = int(rng, 101, 9999);
    let b = int(rng, 101, 9999);
    if (a === b) b = a + 13;
    const answer = a > b ? 'lớn hơn' : 'bé hơn';
    return textSpec(
      `So sánh: ${fmtDecUnits(a, 2)} ... ${fmtDecUnits(b, 2)}`,
      answer,
      ['bằng nhau', answer === 'lớn hơn' ? 'bé hơn' : 'lớn hơn', 'không so sánh được'],
      `So sánh phần nguyên rồi đến phần thập phân: ${fmtDecUnits(a, 2)} ${answer} ${fmtDecUnits(b, 2)}.`,
    );
  };
}

export function decRoundTenths() {
  return (rng) => {
    const n = int(rng, 101, 9999);
    const roundedTenths = Math.round(n / 10);
    const units = roundedTenths * 10;
    return decSpec(
      `Làm tròn số ${fmtDecUnits(n, 2)} đến hàng phần mười:`,
      units,
      2,
      `Chữ số hàng phần trăm là ${n % 10} nên làm tròn được ${fmtDecUnits(units, 2)}.`,
      [100, -100, 10],
    );
  };
}

export function fractionToDecimal() {
  return (rng) => {
    const denominator = pick(rng, [10, 100, 1000]);
    const digits = denominator === 10 ? 1 : denominator === 100 ? 2 : 3;
    const numerator = int(rng, 1, denominator - 1);
    return decSpec(
      `Viết phân số ${fracText(numerator, denominator)} dưới dạng số thập phân:`,
      numerator,
      digits,
      `${fracText(numerator, denominator)} = ${fmtDecUnits(numerator, digits)}.`,
      [10 ** digits, 1, Math.max(1, numerator - 1)],
    );
  };
}

export function mixedNumber() {
  return (rng) => {
    const d = pick(rng, [2, 3, 4, 5]);
    const whole = int(rng, 1, 9);
    const n = int(rng, 1, d - 1);
    const answer = `${whole} ${fracText(n, d)}`;
    return textSpec(
      `Hỗn số gồm ${whole} và phân số ${fracText(n, d)} viết là:`,
      answer,
      [
        `${whole} ${fracText(d, n)}`,
        `${n} ${fracText(whole, d)}`,
        fracText(whole * d + n, d),
        `${whole + 1} ${fracText(n, d)}`,
        `${whole} ${fracText(n + 1, d)}`,
      ],
      `Hỗn số ${answer} tương ứng với phân số ${fracText(whole * d + n, d)}.`,
    );
  };
}

export function percentOf() {
  return (rng) => {
    const p = pick(rng, [5, 10, 20, 25, 50]);
    const result = int(rng, 2, 40);
    const total = (result * 100) / p;
    return numSpec(
      `Tìm ${p}% của ${formatThousands(total)}:`,
      result,
      `${formatThousands(total)} × ${p} : 100 = ${formatThousands(result)}.`,
      [result + p, total - result],
    );
  };
}

export function percentRatio() {
  return (rng) => {
    const p = pick(rng, [10, 20, 25, 40, 50, 60, 75, 80]);
    const unitStep = 10 / gcd(p, 10);
    const unit = int(rng, 1, Math.max(1, Math.floor(20 / unitStep))) * unitStep;
    const part = (p * unit) / 10;
    const total = unit * 10;
    return numSpec(
      `Trong ${total} học sinh có ${part} học sinh thích môn Toán. Số học sinh thích Toán chiếm bao nhiêu phần trăm?`,
      p,
      `${part} : ${total} × 100 = ${p}%.`,
      [p + 10, p - 5 > 0 ? p - 5 : p + 5],
    );
  };
}

export function ratioSum() {
  return (rng) => {
    const a = int(rng, 2, 6);
    let b = int(rng, 2, 6);
    if (b === a) b = a + 1;
    const unit = int(rng, 5, 40);
    const total = (a + b) * unit;
    if (rng() < 0.5) {
      return numSpec(
        `Hai số có tỉ số ${a} : ${b} và tổng ${formatThousands(total)}. Số thứ nhất là:`,
        a * unit,
        `Tổng số phần bằng nhau: ${a} + ${b} = ${a + b} phần; mỗi phần ${unit} nên số thứ nhất là ${a * unit}.`,
        [b * unit, total],
      );
    }
    return numSpec(
      `Hai số có tỉ số ${a} : ${b} và tổng ${formatThousands(total)}. Số thứ hai là:`,
      b * unit,
      `Mỗi phần ${unit} nên số thứ hai là ${b} × ${unit} = ${b * unit}.`,
      [a * unit, total],
    );
  };
}

export function ratioDiff() {
  return (rng) => {
    const a = int(rng, 3, 8);
    const b = int(rng, 1, a - 1);
    const unit = int(rng, 5, 40);
    const diff = (a - b) * unit;
    return numSpec(
      `Hai số có tỉ số ${a} : ${b} và hiệu ${formatThousands(diff)}. Số lớn là:`,
      a * unit,
      `Hiệu số phần là ${a - b} phần ứng với ${formatThousands(diff)} nên mỗi phần ${unit}; số lớn là ${a * unit}.`,
      [b * unit, diff],
    );
  };
}

export function mapScaleConvert() {
  return (rng) => {
    const per = pick(rng, [1, 2, 5]);
    const mapCm = int(rng, 2, 20);
    const answerKm = mapCm * per;
    return numSpec(
      `Bản đồ tỉ lệ 1 : 100 000. Hai điểm cách nhau ${mapCm} cm trên bản đồ. Khoảng cách thật là:`,
      answerKm,
      answerKm === mapCm * per
        ? `${mapCm} cm × 100 000 = ${formatThousands(mapCm * 100000)} cm = ${answerKm} km.`
        : '',
      [mapCm, answerKm + per],
    );
  };
}

export function triangleArea() {
  return (rng) => {
    const base = int(rng, 4, 30);
    const height = int(rng, 2, 20) * 2;
    const units = base * height * 50;
    return decSpec(
      `Hình tam giác có đáy ${base} cm, chiều cao ${height} cm. Diện tích là:`,
      units,
      2,
      `Diện tích = đáy × chiều cao : 2 = ${base} × ${height} : 2 = ${fmtDecUnits(units, 2)} cm².`,
      [base * height * 100, 100],
    );
  };
}

export function trapezoidArea() {
  return (rng) => {
    const a = int(rng, 4, 24);
    const b = int(rng, 4, 24);
    const h = int(rng, 2, 16) * 2;
    const units = (a + b) * h * 50;
    return decSpec(
      `Hình thang có hai đáy ${a} cm và ${b} cm, chiều cao ${h} cm. Diện tích là:`,
      units,
      2,
      `Diện tích = (${a} + ${b}) × ${h} : 2 = ${fmtDecUnits(units, 2)} cm².`,
      [(a + b) * h * 100, 100],
    );
  };
}

export function circleMeasure() {
  return (rng) => {
    const r = int(rng, 2, 12);
    if (rng() < 0.5) {
      return decSpec(
        `Hình tròn có bán kính ${r} cm. Chu vi hình tròn là (lấy π = 3,14):`,
        628 * r,
        2,
        `Chu vi = 2 × 3,14 × ${r} = ${fmtDecUnits(628 * r, 2)} cm.`,
        [314 * r, 100],
      );
    }
    return decSpec(
      `Hình tròn có bán kính ${r} cm. Diện tích hình tròn là (lấy π = 3,14):`,
      314 * r * r,
      2,
      `Diện tích = 3,14 × ${r} × ${r} = ${fmtDecUnits(314 * r * r, 2)} cm².`,
      [628 * r, 100],
    );
  };
}

export function cuboidMeasure() {
  return (rng) => {
    const a = int(rng, 3, 12);
    const b = int(rng, 3, 12);
    const c = int(rng, 3, 12);
    const mode = int(rng, 0, 2);
    if (mode === 0) {
      return numSpec(
        `Hình hộp chữ nhật ${a} cm × ${b} cm × ${c} cm có thể tích:`,
        a * b * c,
        `Thể tích = ${a} × ${b} × ${c} = ${a * b * c} cm³.`,
        [2 * (a * b + b * c + c * a), a * b * c + a],
      );
    }
    if (mode === 1) {
      return numSpec(
        `Hình hộp chữ nhật ${a} cm × ${b} cm × ${c} cm có diện tích toàn phần:`,
        2 * (a * b + b * c + c * a),
        `Toàn phần = 2 × (${a}×${b} + ${b}×${c} + ${c}×${a}) = ${2 * (a * b + b * c + c * a)} cm².`,
        [a * b * c, 2 * (a * b + b * c)],
      );
    }
    return numSpec(
      `Hình hộp chữ nhật ${a} cm × ${b} cm × ${c} cm có diện tích xung quanh:`,
      2 * c * (a + b),
      `Xung quanh = 2 × chiều cao × (dài + rộng) = 2 × ${c} × (${a} + ${b}) = ${2 * c * (a + b)} cm².`,
      [2 * (a * b + b * c + c * a), a * b * c],
    );
  };
}

export function cubeMeasure() {
  return (rng) => {
    const a = int(rng, 3, 15);
    if (rng() < 0.5) {
      return numSpec(
        `Hình lập phương cạnh ${a} cm có thể tích:`,
        a * a * a,
        `Thể tích = ${a} × ${a} × ${a} = ${a * a * a} cm³.`,
        [a * a * 6, a * a * a + a],
      );
    }
    return numSpec(
      `Hình lập phương cạnh ${a} cm có diện tích toàn phần:`,
      a * a * 6,
      `Toàn phần = 6 × ${a} × ${a} = ${a * a * 6} cm².`,
      [a * a * a, a * 4 * 6],
    );
  };
}

export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} phút`;
  if (m === 0) return `${h} giờ`;
  return `${h} giờ ${m} phút`;
}

export function timeAddSub() {
  return (rng) => {
    const a = int(rng, 35, 300);
    const b = int(rng, 15, 180);
    if (rng() < 0.5) {
      return textSpec(
        `Tính: ${formatDuration(a)} + ${formatDuration(b)} = ?`,
        formatDuration(a + b),
        [formatDuration(Math.abs(a - b)), formatDuration(a + b + 15), formatDuration(a + b - 30)],
        `${a} phút + ${b} phút = ${a + b} phút = ${formatDuration(a + b)}.`,
      );
    }
    const start = Math.max(a, b + 20);
    return textSpec(
      `Tính: ${formatDuration(start)} - ${formatDuration(b)} = ?`,
      formatDuration(start - b),
      [
        formatDuration(start + b),
        formatDuration(start - b + 15),
        formatDuration(start - b - 10 > 0 ? start - b - 10 : start - b + 5),
      ],
      `${start} phút - ${b} phút = ${start - b} phút = ${formatDuration(start - b)}.`,
    );
  };
}

export function speedProblem() {
  return (rng) => {
    const mode = int(rng, 0, 2);
    const v = int(rng, 30, 120);
    const t = int(rng, 2, 9);
    const s = v * t;
    if (mode === 0) {
      return numSpec(
        `Một xe đi với vận tốc ${v} km/giờ trong ${t} giờ. Quãng đường là:`,
        s,
        `Quãng đường = ${v} × ${t} = ${s} km.`,
        [v + t, s + v],
      );
    }
    if (mode === 1) {
      return numSpec(
        `Đi quãng đường ${s} km trong ${t} giờ. Vận tốc là:`,
        v,
        `Vận tốc = ${s} : ${t} = ${v} km/giờ.`,
        [v + 5, s],
      );
    }
    return numSpec(
      `Đi vận tốc ${v} km/giờ trên quãng đường ${s} km. Thời gian là:`,
      t,
      `Thời gian = ${s} : ${v} = ${t} giờ.`,
      [t + 1, s],
    );
  };
}

export function meetingProblem() {
  return (rng) => {
    const v1 = int(rng, 30, 80);
    const v2 = int(rng, 20, 70);
    const t = int(rng, 2, 6);
    const distance = (v1 + v2) * t;
    return numSpec(
      `Hai xe đi ngược chiều từ hai đầu, vận tốc ${v1} km/giờ và ${v2} km/giờ, cách nhau ${formatThousands(distance)} km. Sau mấy giờ hai xe gặp nhau?`,
      t,
      `Tổng vận tốc mỗi giờ: ${v1} + ${v2} = ${v1 + v2} km. Thời gian gặp = ${formatThousands(distance)} : ${v1 + v2} = ${t} giờ.`,
      [t + 1, distance],
    );
  };
}

export function pieRead() {
  return (rng) => {
    const total = pick(rng, [40, 50, 60, 100]);
    const p = pick(rng, [10, 20, 25, 30, 40, 50]);
    const count = (total * p) / 100;
    return numSpec(
      `Biểu đồ hình quạt tròn: môn Toán chiếm ${p}% trong lớp ${total} học sinh. Có bao nhiêu học sinh thích Toán?`,
      count,
      `${total} × ${p} : 100 = ${count} học sinh.`,
      [p, total - count],
    );
  };
}

export function areaUnitConvert() {
  return (rng) => {
    const table = [
      ['ki-lô-mét vuông', 'héc-ta', 100],
      ['héc-ta', 'mét vuông', 10000],
      ['mét vuông', 'đề-xi-mét vuông', 100],
    ];
    const [from, to, factor] = pick(rng, table);
    const n = int(rng, 2, factor === 10000 ? 5 : 9);
    return textSpec(
      `${n} ${from} bằng bao nhiêu ${to}?`,
      `${formatThousands(n * factor)} ${to}`,
      [
        `${formatThousands(n)} ${to}`,
        `${formatThousands(n * factor + factor)} ${to}`,
        `${formatThousands(Math.max(factor, n * factor - factor))} ${to}`,
      ],
      `1 ${from} = ${formatThousands(factor)} ${to}.`,
    );
  };
}

export function volumeUnitConvert() {
  return (rng) => {
    const table = [
      ['đề-xi-mét khối', 'xăng-ti-mét khối', 1000],
      ['mét khối', 'đề-xi-mét khối', 1000],
    ];
    const [from, to, factor] = pick(rng, table);
    const n = int(rng, 2, 9);
    return textSpec(
      `${n} ${from} bằng bao nhiêu ${to}?`,
      `${formatThousands(n * factor)} ${to}`,
      [
        `${formatThousands(n)} ${to}`,
        `${formatThousands(n * factor + factor)} ${to}`,
        `${formatThousands(n * factor - factor)} ${to}`,
      ],
      `1 ${from} = ${formatThousands(factor)} ${to}.`,
    );
  };
}

export function countUnitCubes() {
  return (rng) => {
    const a = int(rng, 2, 6);
    const b = int(rng, 2, 5);
    const c = int(rng, 2, 4);
    return numSpec(
      `Một hình hộp xếp từ các khối lập phương 1 cm³: dài ${a} khối, rộng ${b} khối, cao ${c} khối. Thể tích là:`,
      a * b * c,
      `Mỗi lớp đáy có ${a} × ${b} = ${a * b} khối, có ${c} lớp nên thể tích ${a * b * c} cm³.`,
      [a * b, a + b + c],
    );
  };
}
