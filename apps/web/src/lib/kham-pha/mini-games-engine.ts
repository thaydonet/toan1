export type MiniGameSlug =
  | 'ban-cung-goc-do'
  | 'cat-banh-phan-so'
  | 'lai-tau-toa-do'
  | 'ban-bong-parabol'
  | 'chien-thuat-vector'
  | 'san-tiep-tuyen';

export interface DiscoveryMiniGameMeta {
  id: string;
  slug: MiniGameSlug;
  title: string;
  subtitle: string;
  description: string;
  grades: readonly number[];
  primaryGrade: number;
  band: 'tieu-hoc' | 'thcs' | 'thpt';
  difficulty: 'Dễ' | 'Trung bình' | 'Thử thách';
  estimatedMinutes: number;
  rewardStars: number;
  rewardCoins: number;
  relatedLabSlug: string;
  relatedLessonHref: string;
  icon: string;
  skills: readonly string[];
}

export const DISCOVERY_MINI_GAMES: readonly DiscoveryMiniGameMeta[] = [
  {
    id: 'mg-ban-cung-goc-do',
    slug: 'ban-cung-goc-do',
    title: 'Bắn cung Góc độ',
    subtitle: 'Căn chỉnh thước đo góc 0°–180° để bắn trúng bia',
    description:
      'Kéo cung trên thước đo độ để phân biệt góc nhọn, góc vuông, góc tù và bắn trúng đúng số đo mục tiêu qua 5 màn thử thách.',
    grades: [4],
    primaryGrade: 4,
    band: 'tieu-hoc',
    difficulty: 'Dễ',
    estimatedMinutes: 4,
    rewardStars: 4,
    rewardCoins: 25,
    relatedLabSlug: 've-hinh-hoc-2d',
    relatedLessonHref: '/hoc-toan/lop-4/',
    icon: '🏹',
    skills: ['đo góc', 'góc nhọn', 'góc vuông', 'góc tù'],
  },
  {
    id: 'mg-cat-banh-phan-so',
    slug: 'cat-banh-phan-so',
    title: 'Đầu bếp Cắt bánh Phân số',
    subtitle: 'Chia đều bánh Pizza và lấy đúng phần phân số khách đặt',
    description:
      'Chọn số lát cắt và chạm vào từng miếng bánh để giao đúng phân số — bao gồm cả thử thách tạo phân số bằng nhau.',
    grades: [4, 5],
    primaryGrade: 4,
    band: 'tieu-hoc',
    difficulty: 'Dễ',
    estimatedMinutes: 5,
    rewardStars: 4,
    rewardCoins: 25,
    relatedLabSlug: 've-hinh-hoc-2d',
    relatedLessonHref: '/hoc-toan/lop-4/',
    icon: '🍕',
    skills: ['phân số', 'phân số bằng nhau', 'rút gọn'],
  },
  {
    id: 'mg-lai-tau-toa-do',
    slug: 'lai-tau-toa-do',
    title: 'Lái tàu qua Cổng tọa độ',
    subtitle: 'Chỉnh hàm số bậc nhất y = ax + b đi qua cả 2 cổng năng lượng',
    description:
      'Điều chỉnh hệ số góc a và tung độ gốc b để đường bay thẳng y = ax + b xuyên qua chính xác cả hai cổng tọa độ trên lưới Oxy.',
    grades: [8],
    primaryGrade: 8,
    band: 'thcs',
    difficulty: 'Trung bình',
    estimatedMinutes: 5,
    rewardStars: 4,
    rewardCoins: 25,
    relatedLabSlug: 'kham-pha-ham-so',
    relatedLessonHref: '/hoc-toan/?lop=8',
    icon: '🚀',
    skills: ['hàm số bậc nhất', 'hệ số góc', 'tung độ gốc'],
  },
  {
    id: 'mg-ban-bong-parabol',
    slug: 'ban-bong-parabol',
    title: 'Bắn bóng Parabol trúng rổ',
    subtitle: 'Thiết kế quỹ đạo y = ax² + bx vượt rào cản vào đúng rổ',
    description:
      'Điều chỉnh bề lõm a và độ dốc phóng b để đường cong Parabol đưa bóng rơi gọn vào rổ qua 5 tình huống tăng dần độ khó.',
    grades: [9],
    primaryGrade: 9,
    band: 'thcs',
    difficulty: 'Trung bình',
    estimatedMinutes: 5,
    rewardStars: 4,
    rewardCoins: 25,
    relatedLabSlug: 'duong-tron-va-parabol',
    relatedLessonHref: '/hoc-toan/?lop=9',
    icon: '🏀',
    skills: ['parabol', 'hàm số bậc hai', 'cực đại quỹ đạo'],
  },
  {
    id: 'mg-chien-thuat-vector',
    slug: 'chien-thuat-vector',
    title: 'Chiến thuật Vector 2D',
    subtitle: 'Ghép tổng, hiệu và góc vuông vector để đưa tàu về trạm',
    description:
      'Chạm kéo hoặc chỉnh tọa độ vector v kết hợp với vector u để hoàn thành các nhiệm vụ cộng u + v, trừ u − v và trực giao u · v = 0.',
    grades: [10],
    primaryGrade: 10,
    band: 'thpt',
    difficulty: 'Trung bình',
    estimatedMinutes: 5,
    rewardStars: 4,
    rewardCoins: 25,
    relatedLabSlug: 'kham-pha-vector-2d',
    relatedLessonHref: '/hoc-toan/?lop=10',
    icon: '🧭',
    skills: ['cộng vector', 'trừ vector', 'tích vô hướng'],
  },
  {
    id: 'mg-san-tiep-tuyen',
    slug: 'san-tiep-tuyen',
    title: 'Săn Hệ số góc Tiếp tuyến',
    subtitle: "Kéo tiếp điểm x₀ đến đúng vị trí có đạo hàm f'(x₀) = k",
    description:
      "Quan sát độ dốc tiếp tuyến thay đổi theo x₀ để săn chính xác điểm cực trị f'(x₀) = 0 hoặc hệ số góc k mục tiêu trên 5 đồ thị khác nhau.",
    grades: [11, 12],
    primaryGrade: 11,
    band: 'thpt',
    difficulty: 'Thử thách',
    estimatedMinutes: 5,
    rewardStars: 4,
    rewardCoins: 25,
    relatedLabSlug: 'tiep-tuyen-va-dao-ham',
    relatedLessonHref: '/hoc-toan/?lop=11',
    icon: '📈',
    skills: ['đạo hàm', 'tiếp tuyến', 'cực trị'],
  },
];

export function getMiniGameBySlug(slug: string): DiscoveryMiniGameMeta | undefined {
  return DISCOVERY_MINI_GAMES.find((game) => game.slug === slug);
}

// ============================================================
// Game 1: Bắn cung Góc độ (Lớp 4)
// ============================================================
export type AngleKind = 'nhon' | 'vuong' | 'tu' | 'bet';

export interface AngleRound {
  targetDeg: number;
  prompt: string;
}

export const ANGLE_ROUNDS: readonly AngleRound[] = [
  { targetDeg: 30, prompt: 'Bắn trúng bia ở góc nhọn 30°' },
  { targetDeg: 90, prompt: 'Căn đúng góc vuông 90° thẳng đứng' },
  { targetDeg: 120, prompt: 'Bắn sang bia góc tù 120°' },
  { targetDeg: 45, prompt: 'Căn chính xác nửa góc vuông: 45°' },
  { targetDeg: 150, prompt: 'Thử thách bia góc tù rộng 150°' },
];

export function classifyAngle(deg: number): AngleKind {
  if (Math.abs(deg - 90) < 0.5) return 'vuong';
  if (Math.abs(deg - 180) < 0.5) return 'bet';
  return deg < 90 ? 'nhon' : 'tu';
}

const ANGLE_KIND_LABEL: Record<AngleKind, string> = {
  nhon: 'góc nhọn',
  vuong: 'góc vuông',
  tu: 'góc tù',
  bet: 'góc bẹt',
};

export function evaluateAngleShot(
  shotDeg: number,
  targetDeg: number,
  tolerance = 4,
): { hit: boolean; errorDeg: number; angleType: string; feedback: string } {
  const errorDeg = Math.abs(shotDeg - targetDeg);
  const angleType = ANGLE_KIND_LABEL[classifyAngle(shotDeg)];
  if (errorDeg <= tolerance) {
    return {
      hit: true,
      errorDeg,
      angleType,
      feedback: `Trúng hồng tâm! ${shotDeg}° là ${angleType} (sai lệch ${errorDeg.toFixed(0)}°).`,
    };
  }
  const direction = shotDeg < targetDeg ? 'tăng góc lớn hơn' : 'giảm góc nhỏ lại';
  return {
    hit: false,
    errorDeg,
    angleType,
    feedback: `Chưa trúng! Góc ${shotDeg}° (${angleType}) đang lệch ${errorDeg.toFixed(0)}° — hãy ${direction}.`,
  };
}

// ============================================================
// Game 2: Đầu bếp Cắt bánh Phân số (Lớp 4–5)
// ============================================================
export interface FractionRound {
  targetNum: number;
  targetDen: number;
  minDen?: number;
  prompt: string;
}

export const FRACTION_DENOMINATOR_CHOICES = [2, 3, 4, 5, 6, 8, 10, 12] as const;

export const FRACTION_ROUNDS: readonly FractionRound[] = [
  {
    targetNum: 1,
    targetDen: 2,
    minDen: 4,
    prompt: 'Giao đúng 1/2 chiếc bánh nhưng hãy cắt ít nhất 4 phần (tìm phân số bằng nhau)!',
  },
  { targetNum: 3, targetDen: 4, prompt: 'Lấy đúng 3/4 chiếc bánh Pizza' },
  { targetNum: 2, targetDen: 3, prompt: 'Khách đặt 2/3 chiếc bánh (thử cắt 3, 6 hoặc 12 lát)' },
  { targetNum: 5, targetDen: 6, prompt: 'Giao nhanh 5/6 chiếc bánh' },
  { targetNum: 3, targetDen: 5, prompt: 'Đơn cuối: lấy đúng 3/5 chiếc bánh (5 hoặc 10 lát)' },
];

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function evaluateFractionOrder(
  selectedSlices: number,
  totalSlices: number,
  targetNum: number,
  targetDen: number,
  minDen = 1,
): { hit: boolean; simplified: string; feedback: string } {
  const safeDen = Math.max(1, totalSlices);
  const g = gcd(selectedSlices, safeDen);
  const simplified = `${selectedSlices / g}/${safeDen / g}`;
  const isEqual = selectedSlices * targetDen === targetNum * safeDen;

  if (isEqual && safeDen < minDen) {
    return {
      hit: false,
      simplified,
      feedback: `Đúng bằng ${targetNum}/${targetDen} nhưng đề yêu cầu cắt ít nhất ${minDen} lát để luyện phân số bằng nhau!`,
    };
  }
  if (isEqual) {
    const note =
      safeDen > targetDen
        ? ` Tuyệt! ${selectedSlices}/${safeDen} là phân số bằng ${targetNum}/${targetDen}.`
        : '';
    return {
      hit: true,
      simplified,
      feedback: `Giao bánh chuẩn xác: ${selectedSlices}/${safeDen} = ${targetNum}/${targetDen}!${note}`,
    };
  }
  const actualVal = selectedSlices / safeDen;
  const targetVal = targetNum / targetDen;
  const dir = actualVal < targetVal ? 'lấy thêm lát' : 'bỏ bớt lát';
  return {
    hit: false,
    simplified,
    feedback: `Bạn đang chọn ${selectedSlices}/${safeDen} (rút gọn ${simplified}) — hãy ${dir} để đúng ${targetNum}/${targetDen}.`,
  };
}

// ============================================================
// Game 3: Lái tàu qua Cổng tọa độ y = ax + b (Lớp 8)
// ============================================================
export interface LinearRound {
  gates: readonly [[number, number], [number, number]];
  solution: [number, number]; // [a, b]
  prompt: string;
}

export const LINEAR_ROUNDS: readonly LinearRound[] = [
  {
    gates: [
      [0, 1],
      [2, 3],
    ],
    solution: [1, 1],
    prompt: 'Chỉnh y = ax + b đi qua cổng A(0; 1) và B(2; 3)',
  },
  {
    gates: [
      [0, -2],
      [2, 2],
    ],
    solution: [2, -2],
    prompt: 'Xuyên qua cổng A(0; −2) và B(2; 2)',
  },
  {
    gates: [
      [-2, 3],
      [2, 1],
    ],
    solution: [-0.5, 2],
    prompt: 'Đường bay đi xuống qua A(−2; 3) và B(2; 1)',
  },
  {
    gates: [
      [-2, -3],
      [4, 0],
    ],
    solution: [0.5, -2],
    prompt: 'Bay thoai thoải qua A(−2; −3) và B(4; 0)',
  },
  {
    gates: [
      [-1, 4],
      [3, -4],
    ],
    solution: [-2, 2],
    prompt: 'Màn cuối: lượn dốc qua A(−1; 4) và B(3; −4)',
  },
];

export function evaluateLinearTrajectory(
  a: number,
  b: number,
  gates: readonly [[number, number], [number, number]],
  tolerance = 0.2,
): { hit: boolean; passedGates: [boolean, boolean]; feedback: string } {
  const [g1, g2] = gates;
  const p1 = Math.abs(a * g1[0] + b - g1[1]) <= tolerance;
  const p2 = Math.abs(a * g2[0] + b - g2[1]) <= tolerance;
  if (p1 && p2) {
    return {
      hit: true,
      passedGates: [true, true],
      feedback: `Chuẩn xác! Đường thẳng y = ${a}x ${b >= 0 ? `+ ${b}` : `− ${Math.abs(b)}`} xuyên qua cả 2 cổng.`,
    };
  }
  const missed = !p1 && !p2 ? 'cả 2 cổng A và B' : !p1 ? 'cổng A' : 'cổng B';
  return {
    hit: false,
    passedGates: [p1, p2],
    feedback: `Tàu đang trượt qua ${missed}. Gợi ý: b là tung độ tại x = 0, còn a = (yB − yA) / (xB − xA).`,
  };
}

// ============================================================
// Game 4: Bắn bóng Parabol y = ax² + bx trúng rổ (Lớp 9)
// ============================================================
export interface ParabolaRound {
  hoop: [number, number];
  fixedB?: number;
  obstacle?: { x: number; height: number };
  solution: [number, number]; // [a, b]
  prompt: string;
}

export const PARABOLA_ROUNDS: readonly ParabolaRound[] = [
  {
    hoop: [4, 2],
    fixedB: 1.5,
    solution: [-0.25, 1.5],
    prompt: 'Với b = 1.5, chỉnh hệ số a để bóng rơi đúng rổ (4; 2)',
  },
  {
    hoop: [4, 4],
    fixedB: 2,
    solution: [-0.25, 2],
    prompt: 'Với b = 2, ném bóng vào rổ cao (4; 4)',
  },
  {
    hoop: [6, 3],
    fixedB: 2,
    solution: [-0.25, 2],
    prompt: 'Ném xa: với b = 2, chỉnh a để trúng rổ (6; 3)',
  },
  {
    hoop: [4, 2],
    obstacle: { x: 2, height: 2.6 },
    solution: [-0.5, 2.5],
    prompt: 'Vượt tường chắn tại x = 2 (cao 2.6) và vào rổ (4; 2)!',
  },
  {
    hoop: [5, 2.5],
    obstacle: { x: 2.5, height: 2.2 },
    solution: [-0.3, 2],
    prompt: 'Màn cuối: vượt rào chắn x = 2.5 (cao 2.2) và ghi điểm tại (5; 2.5)',
  },
];

export function evaluateParabolaShot(
  a: number,
  b: number,
  round: ParabolaRound,
  tolerance = 0.35,
): { hit: boolean; yAtHoop: number; clearedObstacle: boolean; feedback: string } {
  const [hx, hy] = round.hoop;
  const yAtHoop = a * hx * hx + b * hx;
  const clearedObstacle = round.obstacle
    ? a * round.obstacle.x * round.obstacle.x + b * round.obstacle.x > round.obstacle.height
    : true;

  if (a >= 0) {
    return {
      hit: false,
      yAtHoop,
      clearedObstacle: false,
      feedback: 'Hệ số a phải âm (a < 0) để đường Parabol quay bề lõm xuống dưới!',
    };
  }
  if (!clearedObstacle && round.obstacle) {
    return {
      hit: false,
      yAtHoop,
      clearedObstacle: false,
      feedback: `Bóng chạm tường chắn tại x = ${round.obstacle.x}! Hãy tăng b và làm a âm hơn để bóng bay vồng cao hơn.`,
    };
  }
  if (Math.abs(yAtHoop - hy) <= tolerance) {
    return {
      hit: true,
      yAtHoop,
      clearedObstacle: true,
      feedback: `Vào rổ! Tại x = ${hx}, bóng đạt độ cao y = ${yAtHoop.toFixed(2)} (rổ ở ${hy}).`,
    };
  }
  const dir =
    yAtHoop < hy ? 'hơi thấp — thử tăng a (bớt âm) hoặc tăng b' : 'hơi cao — thử giảm a (âm hơn)';
  return {
    hit: false,
    yAtHoop,
    clearedObstacle,
    feedback: `Tại x = ${hx}, bóng ở độ cao ${yAtHoop.toFixed(2)} (${dir}).`,
  };
}

// ============================================================
// Game 5: Chiến thuật Vector 2D (Lớp 10)
// ============================================================
export interface VectorRound {
  mode: 'add' | 'sub' | 'ortho';
  u: [number, number];
  target: [number, number];
  solutionV: [number, number];
  prompt: string;
}

export const VECTOR_ROUNDS: readonly VectorRound[] = [
  {
    mode: 'add',
    u: [2, 1],
    target: [4, 3],
    solutionV: [2, 2],
    prompt: 'Cho u = (2; 1). Tìm v sao cho u + v = (4; 3)',
  },
  {
    mode: 'add',
    u: [-1, 3],
    target: [2, 1],
    solutionV: [3, -2],
    prompt: 'Cho u = (−1; 3). Ghép tổng u + v = (2; 1)',
  },
  {
    mode: 'add',
    u: [3, -2],
    target: [0, 2],
    solutionV: [-3, 4],
    prompt: 'Cho u = (3; −2). Đưa tàu về trạm u + v = (0; 2)',
  },
  {
    mode: 'sub',
    u: [2, 3],
    target: [4, 1],
    solutionV: [-2, 2],
    prompt: 'Phép trừ: cho u = (2; 3), tìm v sao cho u − v = (4; 1)',
  },
  {
    mode: 'ortho',
    u: [2, 1],
    target: [0, 0],
    solutionV: [-1, 2],
    prompt: 'Tìm vector v ≠ 0 (|v| ≥ 2) vuông góc với u = (2; 1), tức u · v = 0',
  },
];

export function evaluateVectorMission(
  u: readonly [number, number],
  v: readonly [number, number],
  round: VectorRound,
): { hit: boolean; resultant: [number, number]; dot: number; feedback: string } {
  const dot = u[0] * v[0] + u[1] * v[1];
  const resultant: [number, number] =
    round.mode === 'sub' ? [u[0] - v[0], u[1] - v[1]] : [u[0] + v[0], u[1] + v[1]];

  if (round.mode === 'ortho') {
    const magV = Math.hypot(v[0], v[1]);
    if (magV >= 2 && Math.abs(dot) < 0.05) {
      return {
        hit: true,
        resultant,
        dot,
        feedback: `Xuất sắc! u · v = ${dot.toFixed(1)} = 0 nên v = (${v[0]}; ${v[1]}) vuông góc với u.`,
      };
    }
    if (magV < 2) {
      return {
        hit: false,
        resultant,
        dot,
        feedback: `Vector v đang quá ngắn (|v| = ${magV.toFixed(2)} < 2). Hãy chọn v dài hơn.`,
      };
    }
    return {
      hit: false,
      resultant,
      dot,
      feedback: `Hiện u · v = ${dot.toFixed(2)} ≠ 0. Gợi ý: đổi chỗ (x; y) của u và đảo dấu một tọa độ!`,
    };
  }

  const dist = Math.hypot(resultant[0] - round.target[0], resultant[1] - round.target[1]);
  if (dist < 0.15) {
    const opLabel = round.mode === 'sub' ? 'u − v' : 'u + v';
    return {
      hit: true,
      resultant,
      dot,
      feedback: `Đúng đích! ${opLabel} = (${resultant[0]}; ${resultant[1]}).`,
    };
  }
  return {
    hit: false,
    resultant,
    dot,
    feedback: `Vector kết quả đang ở (${resultant[0].toFixed(1)}; ${resultant[1].toFixed(1)}), cần tới (${round.target[0]}; ${round.target[1]}).`,
  };
}

// ============================================================
// Game 6: Săn Hệ số góc Tiếp tuyến (Lớp 11–12)
// ============================================================
export interface TangentRound {
  id: string;
  formulaLabel: string;
  targetSlope: number;
  solutionX0: number;
  evalFn: (x: number) => number;
  evalDeriv: (x: number) => number;
  prompt: string;
}

export const TANGENT_ROUNDS: readonly TangentRound[] = [
  {
    id: 't1',
    formulaLabel: 'f(x) = 0.5x²',
    targetSlope: 2,
    solutionX0: 2,
    evalFn: (x) => 0.5 * x * x,
    evalDeriv: (x) => x,
    prompt: "Với f(x) = 0.5x², tìm x₀ sao cho f'(x₀) = 2",
  },
  {
    id: 't2',
    formulaLabel: 'f(x) = 0.5x² − 2x',
    targetSlope: 0,
    solutionX0: 2,
    evalFn: (x) => 0.5 * x * x - 2 * x,
    evalDeriv: (x) => x - 2,
    prompt: "Săn điểm cực tiểu: tìm x₀ để tiếp tuyến nằm ngang f'(x₀) = 0",
  },
  {
    id: 't3',
    formulaLabel: 'f(x) = (1/3)x³ − x',
    targetSlope: 0,
    solutionX0: 1,
    evalFn: (x) => (x * x * x) / 3 - x,
    evalDeriv: (x) => x * x - 1,
    prompt: "Tìm một điểm cực trị của hàm bậc ba: f'(x₀) = 0",
  },
  {
    id: 't4',
    formulaLabel: 'f(x) = −0.5x² + 2x + 1',
    targetSlope: -1,
    solutionX0: 3,
    evalFn: (x) => -0.5 * x * x + 2 * x + 1,
    evalDeriv: (x) => -x + 2,
    prompt: "Tìm x₀ nơi đồ thị đi xuống với hệ số góc f'(x₀) = −1",
  },
  {
    id: 't5',
    formulaLabel: 'f(x) = 2sin(x)',
    targetSlope: 0,
    solutionX0: 1.57,
    evalFn: (x) => 2 * Math.sin(x),
    evalDeriv: (x) => 2 * Math.cos(x),
    prompt: "Săn đỉnh sóng sin: kéo x₀ tới nơi f'(x₀) = 0",
  },
];

export function evaluateTangentHunt(
  x0: number,
  round: TangentRound,
  tolerance = 0.16,
): { hit: boolean; y0: number; slope: number; error: number; feedback: string } {
  const y0 = round.evalFn(x0);
  const slope = round.evalDeriv(x0);
  const error = Math.abs(slope - round.targetSlope);
  if (error <= tolerance) {
    return {
      hit: true,
      y0,
      slope,
      error,
      feedback: `Chuẩn xác! Tại x₀ = ${x0.toFixed(2)}, f'(x₀) = ${slope.toFixed(2)} ≈ ${round.targetSlope}.`,
    };
  }
  const hint = slope < round.targetSlope ? 'đang dốc ít hơn mục tiêu' : 'đang dốc hơn mục tiêu';
  return {
    hit: false,
    y0,
    slope,
    error,
    feedback: `Tại x₀ = ${x0.toFixed(2)}, hệ số góc f'(x₀) = ${slope.toFixed(2)} (${hint} ${round.targetSlope}).`,
  };
}
