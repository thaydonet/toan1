import { formatThousands, int, numSpec, pick, textSpec } from '../h4/helpers.mjs';
import { averageOf, convertArea, convertMass, convertTime } from '../h6/helpers.mjs';
import {
  areaUnitConvert,
  circleMeasure,
  countUnitCubes,
  cuboidMeasure,
  cubeMeasure,
  decAdd,
  decCompare,
  decDivByInt,
  decMulByInt,
  decRoundTenths,
  decSpec,
  decSub,
  fmtDecUnits,
  formatDuration,
  fractionToDecimal,
  mapScaleConvert,
  meetingProblem,
  mixedNumber,
  percentOf,
  percentRatio,
  pieRead,
  ratioDiff,
  ratioSum,
  speedProblem,
  timeAddSub,
  trapezoidArea,
  triangleArea,
  volumeUnitConvert,
} from './helpers.mjs';
import {
  fractionAddDifferentDenominators,
  fractionAddSub,
  fractionCompare,
  fractionConcept,
  fractionEquivalentMultiply,
  fractionMulDiv,
  fractionOfNumber,
  fractionSimplify,
} from '../h6/helpers.mjs';

const decShift = (rng) => {
  const factor = pick(rng, [10, 100, 1000]);
  const a = int(rng, 12, 999);
  return decSpec(
    `${fmtDecUnits(a, 2)} × ${factor} = ?`,
    a * factor,
    2,
    `Dịch dấu phẩy sang phải: ${fmtDecUnits(a, 2)} × ${factor} = ${fmtDecUnits(a * factor, 2)}.`,
    [a * 10, 100],
  );
};

const decShiftDiv = (rng) => {
  const factor = pick(rng, [10, 100, 1000]);
  const q = int(rng, 12, 999);
  return decSpec(
    `${fmtDecUnits(q * factor, 2)} : ${factor} = ?`,
    q,
    2,
    `Dịch dấu phẩy sang trái được ${fmtDecUnits(q, 2)}.`,
    [100, 10],
  );
};

const lengthAsDecimal = (rng) => {
  const cm = int(rng, 110, 990);
  const dm = Math.floor(cm / 10);
  const rem = cm % 10;
  const answer = rem === 0 ? `${dm} dm` : `${dm},${rem} dm`;
  const wrong = [`${dm} dm`, `${cm} dm`, `${dm + 1} dm`, `${Math.max(0, dm - 1)} dm`];
  return textSpec(
    `Đoạn thẳng dài ${cm} cm. Viết độ dài theo đề-xi-mét:`,
    answer,
    wrong.filter((item) => item !== answer).slice(0, 3),
    `${cm} cm = ${answer} vì 1 dm = 10 cm.`,
  );
};

const weightAsDecimal = (rng) => {
  const kgRem = pick(rng, [100, 250, 500, 750]);
  const whole = int(rng, 1, 9);
  const answer = fmtDecUnits(whole * 1000 + kgRem, 3);
  return decSpec(
    `Viết ${whole} kg ${kgRem} g theo ki-lô-gam:`,
    whole * 1000 + kgRem,
    3,
    `${kgRem} g = ${fmtDecUnits(kgRem, 3)} kg nên kết quả là ${answer} kg.`,
    [100, 500],
  );
};

const bigAddSub = (rng) => {
  const a = int(rng, 10001, 999999);
  const b = int(rng, 10001, 999999);
  if (rng() < 0.5)
    return numSpec(
      `${formatThousands(a)} + ${formatThousands(b)} = ?`,
      a + b,
      `${formatThousands(a)} + ${formatThousands(b)} = ${formatThousands(a + b)}.`,
      [a + b + 1000, a + b - 1000],
    );
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  return numSpec(
    `${formatThousands(big)} - ${formatThousands(small)} = ?`,
    big - small,
    `${formatThousands(big)} - ${formatThousands(small)} = ${formatThousands(big - small)}.`,
    [big - small + 1000, big + small],
  );
};

const calculatorEstimate = (rng) => {
  const a = int(rng, 1234, 9876);
  const b = int(rng, 11, 99);
  if (rng() < 0.5)
    return numSpec(`Máy tính cho: ${a} × ${b} = ?`, a * b, `${a} × ${b} = ${a * b}.`, [
      a * b + b,
      a * b - b,
    ]);
  const _q = int(rng, 101, 999);
  return numSpec(`Máy tính: ${a * b} : ${b} = ?`, a, `${a * b} : ${b} = ${a}.`, [a + 1, a - 1]);
};

const timeMulDiv = (rng) => {
  const minutes = int(rng, 20, 90) * 2;
  const factor = pick(rng, [2, 3, 4]);
  if (rng() < 0.5) {
    return textSpec(
      `Tính: ${formatDuration(minutes)} × ${factor} = ?`,
      formatDuration(minutes * factor),
      [
        formatDuration(minutes * factor + 30),
        formatDuration(minutes + factor),
        formatDuration(minutes * factor - 20),
      ],
      `${minutes} phút × ${factor} = ${minutes * factor} phút = ${formatDuration(minutes * factor)}.`,
    );
  }
  const total = minutes * factor;
  return textSpec(
    `Tính: ${formatDuration(total)} : ${factor} = ?`,
    formatDuration(minutes),
    [
      formatDuration(minutes + 10),
      formatDuration(minutes * factor),
      formatDuration(Math.max(10, minutes - 10)),
    ],
    `${total} phút : ${factor} = ${minutes} phút = ${formatDuration(minutes)}.`,
  );
};

const chapter1 = [
  bigAddSub,
  fractionConcept(),
  fractionEquivalentMultiply(),
  fractionSimplify(),
  fractionToDecimal(),
  mixedNumber(),
  fractionAddSub(),
  fractionAddDifferentDenominators(),
  fractionMulDiv(),
  fractionCompare(),
  (rng) => {
    const a = int(rng, 10001, 999999);
    let b = int(rng, 10001, 999999);
    if (a === b) b = a + 7;
    const scale = 10 ** Math.floor(Math.log10(Math.max(a, b)) - 1);
    return numSpec(
      `Số ${formatThousands(a)} làm tròn đến hàng ${scale === 100000 ? 'trăm nghìn' : 'chục nghìn'} gần ${formatThousands(a)} nhất là:`,
      Math.round(a / scale) * scale,
      `Làm tròn được ${formatThousands(Math.round(a / scale) * scale)}.`,
      [Math.round(a / scale) * scale + scale, Math.round(a / scale) * scale - scale],
    );
  },
];

const chapter2 = [
  fractionToDecimal(),
  decCompare(),
  decRoundTenths(),
  lengthAsDecimal,
  weightAsDecimal,
  decAdd(),
  decSub(),
  (rng) => {
    const whole = int(rng, 1, 99);
    const tenths = int(rng, 0, 9);
    const hundredths = int(rng, 0, 9);
    const units = whole * 100 + tenths * 10 + hundredths;
    return decSpec(
      `Số gồm ${whole} đơn vị, ${tenths} phần mười và ${hundredths} phần trăm viết là:`,
      units,
      2,
      `${whole} + ${fmtDecUnits(tenths * 10, 2)} + ${fmtDecUnits(hundredths, 2)} = ${fmtDecUnits(units, 2)}.`,
      [100, 10, -100],
    );
  },
];

const chapter3 = [
  areaUnitConvert(),
  convertArea,
  convertMass,
  (_rng) =>
    textSpec(
      '1 ha bằng bao nhiêu mét vuông?',
      '10 000 m²',
      ['100 m²', '1 000 m²', '100 000 m²'],
      '1 ha = 10 000 m².',
    ),
  (_rng) =>
    textSpec(
      '1 km² bằng bao nhiêu héc-ta?',
      '100 ha',
      ['10 ha', '1 000 ha', '10 000 ha'],
      '1 km² = 100 ha.',
    ),
  (rng) => {
    const ha = int(rng, 2, 9);
    return numSpec(
      `${ha} ha bằng bao nhiêu mét vuông?`,
      ha * 10000,
      `${ha} × 10 000 = ${ha * 10000} m².`,
      [ha * 1000, ha * 10000 + 10000],
    );
  },
];

const chapter4 = [
  decAdd(),
  decSub(),
  decMulByInt(),
  decDivByInt(),
  decShift,
  decShiftDiv,
  (rng) => {
    const q = int(rng, 12, 999);
    return decSpec(
      `${fmtDecUnits(q * 10, 2)} : 10 = ?`,
      q,
      2,
      `Chia cho 10 dịch dấu phẩy sang trái một hàng: ${fmtDecUnits(q, 2)}.`,
      [100, 10],
    );
  },
];

const chapter5 = [
  triangleArea(),
  trapezoidArea(),
  circleMeasure(),
  (rng) => {
    const base = int(rng, 6, 24);
    const height = int(rng, 3, 18);
    return decSpec(
      `Hình tam giác đáy ${base} cm, chiều cao ${height} cm. Diện tích là:`,
      base * height * 50,
      2,
      `${base} × ${height} : 2 = ${fmtDecUnits(base * height * 50, 2)} cm².`,
      [base * height * 100, 100],
    );
  },
  (rng) => {
    const r = int(rng, 2, 12);
    return decSpec(
      `Đường kính hình tròn là ${2 * r} cm. Bán kính là:`,
      r * 100,
      2,
      `Bán kính = đường kính : 2 = ${r} cm.`,
      [100, 200],
    );
  },
];

const chapter6 = [
  decAdd(),
  decSub(),
  decMulByInt(),
  triangleArea(),
  trapezoidArea(),
  decCompare(),
  areaUnitConvert(),
];

const chapter7 = [
  percentRatio(),
  percentOf(),
  ratioSum(),
  ratioDiff(),
  mapScaleConvert(),
  calculatorEstimate,
  fractionOfNumber(),
  (rng) => {
    const scale = pick(rng, [1000, 10000, 100000]);
    const mapCm = int(rng, 2, 18);
    const realCm = mapCm * scale;
    const realKm = realCm / 100000;
    return decSpec(
      `Tỉ lệ bản đồ 1 : ${formatThousands(scale)}. Đoạn thẳng trên bản đồ dài ${mapCm} cm. Độ dài thật là:`,
      realKm * 100,
      2,
      `${mapCm} × ${formatThousands(scale)} = ${formatThousands(realCm)} cm = ${fmtDecUnits(realKm * 100, 2)} km.`,
      [100, realKm * 100 + 100],
    );
  },
];

const chapter8 = [
  volumeUnitConvert(),
  countUnitCubes(),
  (_rng) =>
    textSpec(
      '1 m³ bằng bao nhiêu đề-xi-mét khối?',
      '1 000 dm³',
      ['100 dm³', '10 dm³', '10 000 dm³'],
      '1 m³ = 1 000 dm³.',
    ),
  (_rng) =>
    textSpec(
      '1 dm³ bằng bao nhiêu lít?',
      '1 lít',
      ['10 lít', '100 lít', '1 000 lít'],
      '1 dm³ = 1 lít.',
    ),
  (rng) => {
    const a = int(rng, 2, 9);
    const b = int(rng, 2, 9);
    const c = int(rng, 2, 9);
    return numSpec(
      `Thể tích hình hộp ${a} cm × ${b} cm × ${c} cm là:`,
      a * b * c,
      `${a} × ${b} × ${c} = ${a * b * c} cm³.`,
      [a * b + c, a * b * c + a],
    );
  },
];

const chapter9 = [
  cuboidMeasure(),
  cubeMeasure(),
  countUnitCubes(),
  volumeUnitConvert(),
  (rng) => {
    const a = int(rng, 4, 15);
    return numSpec(
      `Hình lập phương cạnh ${a} dm có thể tích bao nhiêu lít?`,
      a * a * a,
      `${a} × ${a} × ${a} = ${a * a * a} dm³ = ${a * a * a} lít.`,
      [a * a * 6, a * 4],
    );
  },
];

const chapter10 = [
  timeAddSub(),
  timeMulDiv,
  speedProblem(),
  meetingProblem(),
  convertTime,
  (rng) => {
    const h = int(rng, 2, 9);
    const m = int(rng, 1, 59);
    return textSpec(
      `Đổi ${h} giờ ${m} phút ra phút:`,
      `${h * 60 + m} phút`,
      [`${h * 60} phút`, `${(h + m) * 60} phút`, `${h * 100 + m} phút`],
      `${h} × 60 + ${m} = ${h * 60 + m} phút.`,
    );
  },
  (rng) => {
    const v = int(rng, 40, 100);
    const t = int(rng, 2, 8);
    return numSpec(
      `Vận tốc ${v} km/giờ đi trong ${t} giờ được quãng đường:`,
      v * t,
      `${v} × ${t} = ${v * t} km.`,
      [v + t, v * t + v],
    );
  },
];

const chapter11 = [
  pieRead(),
  percentRatio(),
  (rng) => {
    const total = int(rng, 20, 60);
    const event = int(rng, 3, total - 3);
    return textSpec(
      `Thử ${total} lần, sự kiện xảy ra ${event} lần. Tỉ số của số lần xảy ra với tổng số lần thử là:`,
      `${event}/${total}`,
      [`${total - event}/${total}`, `${event}/${total - event}`, `${total}/${event}`],
      `Tỉ số là ${event} : ${total} = ${event}/${total}.`,
    );
  },
  averageOf(),
];

const chapter12 = [...chapter1, ...chapter2, ...chapter5, ...chapter7, ...chapter10, pieRead()];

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
];
