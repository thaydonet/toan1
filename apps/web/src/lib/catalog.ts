import { PILLAR_IDS, type PillarId } from '@toan1/shared';

export interface PortalItem {
  id: PillarId;
  label: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
}

export interface DiscoveryItem {
  id: string;
  title: string;
  pillar: PillarId;
  level: 'Cơ bản' | 'Phổ thông' | 'Nâng cao';
  formatLabel: string;
  summary: string;
  tags: string[];
  href: string;
}

export interface DailyChallengeItem {
  id: string;
  topic: string;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  relatedHref: string;
}

export interface SearchMatch {
  id: string;
  kind: 'portal' | 'discovery';
  title: string;
  subtitle: string;
  badge: string;
  href: string;
}

const PORTAL_META: Record<PillarId, Omit<PortalItem, 'id'>> = {
  explore: {
    label: 'Khám phá',
    title: 'Khám phá tiện ích Toán',
    description:
      'Khám phá tiện ích Toán học tương tác theo cấp học: vẽ hình học 2D, thí nghiệm xác suất, vẽ đồ thị hàm số, vector 2D và tiếp tuyến đạo hàm.',
    ctaLabel: 'Mở Khám phá',
    href: '/kham-pha/',
  },
  play: {
    label: 'Trò chơi',
    title: 'Trò chơi Giải trí & Học tập',
    description:
      'Cờ Caro, Cờ Vua, Cờ Tướng, Sudoku, 2048 và Trò chơi Học Toán 3 cấp (Lớp 1–12) chơi đơn, chơi nhóm, tích điểm nhận thưởng.',
    ctaLabel: 'Vào Trò chơi',
    href: '/games/',
  },
  create: {
    label: 'Công cụ',
    title: 'Công cụ Toán học',
    description:
      'Vẽ đồ thị, dựng hình học 2D, chuyển đổi LaTeX Ex_TeX, TikZ, JSON, sửa HTML và bộ công cụ Toán miễn phí.',
    ctaLabel: 'Mở Công cụ',
    href: '/cong-cu/',
  },
  solve: {
    label: 'Giải toán',
    title: 'Giải & kiểm chứng',
    description:
      'Phân tích bài toán từng bước, tính toán biểu thức, giải phương trình và giải tích.',
    ctaLabel: 'Mở Giải toán',
    href: '/giai-toan/',
  },
  learn: {
    label: 'Học Toán',
    title: 'Học Toán Lớp 1–12',
    description:
      'Lộ trình 3 cấp: Tiểu học (Toán 1–5 Kết nối tri thức), THCS (booktoan.com/toanc2/) và THPT (booktoan.com/sachtoan/).',
    ctaLabel: 'Vào Học Toán',
    href: '/hoc-toan/',
  },
};

export function getPillarLabel(pillar: PillarId): string {
  return PORTAL_META[pillar].label;
}

export function getExperienceTypeLabel(type: string): string {
  switch (type) {
    case 'explore':
    case 'studio':
      return 'Khám phá tiện ích Toán';
    case 'game':
      return 'Trò chơi';
    case 'solve':
      return 'Giải toán';
    case 'learn':
    case 'lesson':
      return 'Học Toán';
    default:
      return type;
  }
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: string;
}

export const PORTALS: readonly PortalItem[] = PILLAR_IDS.map((id) => ({
  id,
  ...PORTAL_META[id],
}));

export const DESKTOP_NAV_ITEMS: readonly NavItem[] = [
  { id: 'play', label: 'Trò chơi', href: '/games/', icon: '🎮' },
  { id: 'thi-toan', label: 'Thi Toán', href: '/thi-toan/', icon: '🏆' },
  { id: 'explore', label: 'Khám phá', href: '/kham-pha/', icon: '🔭' },
  { id: 'tools', label: 'Công cụ', href: '/cong-cu/', icon: '🧰' },
  { id: 'solve', label: 'Giải toán', href: '/giai-toan/', icon: '🧮' },
  { id: 'learn', label: 'Học Toán', href: '/hoc-toan/', icon: '📚' },
  { id: 'community', label: 'Thảo luận', href: '/thao-luan/', icon: '💬' },
];

export const MOBILE_TAB_ITEMS: readonly NavItem[] = [
  { id: 'home', label: 'Trang chủ', href: '/', icon: '🏠' },
  { id: 'play', label: 'Trò chơi', href: '/games/', icon: '🎮' },
  { id: 'thi-toan', label: 'Thi Toán', href: '/thi-toan/', icon: '🏆' },
  { id: 'tools', label: 'Công cụ', href: '/cong-cu/', icon: '🧰' },
  { id: 'explore', label: 'Khám phá', href: '/kham-pha/', icon: '🔭' },
];

export const DISCOVERIES: readonly DiscoveryItem[] = [
  {
    id: 'thi-toan',
    title: 'Đấu trường Thi Toán',
    pillar: 'play',
    level: 'Cơ bản',
    formatLabel: 'Thi 60s / 10 câu',
    summary: 'Thi tính nhẩm theo lớp, gom sao, giữ chuỗi combo và săn huy chương vàng.',
    tags: ['thi toán', 'tính nhẩm', 'đấu trường'],
    href: '/thi-toan/',
  },
  {
    id: 'function-explorer',
    title: 'Khám phá Hàm số & Tham số',
    pillar: 'explore',
    level: 'Phổ thông',
    formatLabel: 'Đồ thị SVG',
    summary: 'Kéo biên độ, tần số và pha để hiểu ngay đồ thị hàm số phản ứng ra sao.',
    tags: ['đồ thị', 'hàm số', 'lượng giác'],
    href: '/kham-pha/kham-pha-ham-so/',
  },
  {
    id: 'tangent-derivative',
    title: 'Khám phá Tiếp tuyến & Đạo hàm',
    pillar: 'explore',
    level: 'Phổ thông',
    formatLabel: 'Mô phỏng SVG',
    summary: 'Di chuyển điểm tiếp xúc và quan sát hệ số góc tiếp tuyến chính là đạo hàm.',
    tags: ['đạo hàm', 'tiếp tuyến', 'giải tích'],
    href: '/kham-pha/tiep-tuyen-va-dao-ham/',
  },
  {
    id: 'vector-playground',
    title: 'Khám phá Vector 2D',
    pillar: 'explore',
    level: 'Cơ bản',
    formatLabel: 'Tọa độ SVG',
    summary: 'Kéo các vector trong mặt phẳng để nhìn rõ phép cộng, trừ và tích vô hướng.',
    tags: ['vector', 'hình học', 'tọa độ'],
    href: '/kham-pha/kham-pha-vector-2d/',
  },
  {
    id: 'logic-puzzle',
    title: 'Câu đố Tư duy Logic',
    pillar: 'play',
    level: 'Cơ bản',
    formatLabel: 'Trắc nghiệm 5 vòng',
    summary: 'Chuỗi câu đố suy luận ngắn giúp làm nóng tư duy quy luật, tổ hợp và mệnh đề.',
    tags: ['câu đố', 'logic', 'tư duy'],
    href: '/games/logic-puzzle/',
  },
  {
    id: 'geometry-challenge',
    title: 'Thử thách Hình học 2D',
    pillar: 'play',
    level: 'Phổ thông',
    formatLabel: 'Game Phaser 2D',
    summary: 'Đặt điểm trên lưới tọa độ 2D để giải bài toán trung điểm, đối xứng và Pytago.',
    tags: ['hình học', 'tọa độ', 'game 2d'],
    href: '/games/geometry-challenge/',
  },
  {
    id: 'co-caro',
    title: 'Cờ Caro (Gomoku)',
    pillar: 'play',
    level: 'Cơ bản',
    formatLabel: 'Giải trí · AI & 2 người',
    summary: 'Cờ Caro 10×10 và 15×15 đấu với máy 3 cấp độ hoặc 2 người trên cùng thiết bị.',
    tags: ['cờ caro', 'gomoku', 'giải trí', 'trò chơi'],
    href: '/games/?tab=giai-tri&game=caro',
  },
  {
    id: 'co-vua',
    title: 'Cờ Vua (Chess)',
    pillar: 'play',
    level: 'Phổ thông',
    formatLabel: 'Giải trí · AI & 2 người',
    summary:
      'Bàn cờ vua chuẩn 8×8 hỗ trợ nhập thành, bắt tốt qua đường, phong cấp và AI thông minh.',
    tags: ['cờ vua', 'chess', 'giải trí', 'chiến thuật'],
    href: '/games/?tab=giai-tri&game=chess',
  },
  {
    id: 'co-tuong',
    title: 'Cờ Tướng (Xiangqi)',
    pillar: 'play',
    level: 'Nâng cao',
    formatLabel: 'Giải trí · AI & 2 người',
    summary: 'Cờ Tướng 9×10 chuẩn luật Việt Nam: cản mã, cản tượng, pháo cách quân, lộ mặt tướng.',
    tags: ['cờ tướng', 'xiangqi', 'giải trí', 'chiến thuật'],
    href: '/games/?tab=giai-tri&game=xiangqi',
  },
  {
    id: 'sudoku',
    title: 'Sudoku 9×9',
    pillar: 'play',
    level: 'Phổ thông',
    formatLabel: 'Giải trí · 3 độ khó',
    summary: 'Điền số 1–9 theo hàng, cột và ô 3×3 với ghi chú nháp, gợi ý và kiểm tra trùng lặp.',
    tags: ['sudoku', 'logic', 'số học', 'giải trí'],
    href: '/games/?tab=giai-tri&game=sudoku',
  },
  {
    id: 'game-hoc-tap',
    title: 'Đấu trường Toán Game Show (Lớp 1–12)',
    pillar: 'play',
    level: 'Phổ thông',
    formatLabel: '5 Format · Chơi đơn & Đấu lớp',
    summary:
      'Sân khấu Game Show Toán học Lớp 1–12: Ai là Triệu phú, Rung Chuông Vàng, Tăng tốc 60s, Olympia 4 vòng và Đấu lớp 2–6 đội.',
    tags: ['đấu trường toán', 'học tập', 'chơi nhóm', 'chơi đơn', 'tích điểm', 'thưởng'],
    href: '/dau-truong-toan/',
  },
  {
    id: 'probability-lab',
    title: 'Phòng thí nghiệm Xác suất',
    pillar: 'explore',
    level: 'Cơ bản',
    formatLabel: 'Mô phỏng ngẫu nhiên',
    summary: 'Mô phỏng hàng trăm phép thử ngẫu nhiên để thấy tần suất hội tụ về xác suất.',
    tags: ['xác suất', 'thống kê', 'mô phỏng'],
    href: '/kham-pha/phong-thi-nghiem-xac-suat/',
  },
  {
    id: 'thao-luan',
    title: 'Thảo luận & Bài tập mới',
    pillar: 'learn',
    level: 'Phổ thông',
    formatLabel: 'Cộng đồng · Hỏi đáp & Chuyên đề',
    summary:
      'Cùng Admin, Giáo viên và Học sinh đăng bài tập mới, hỏi bài khó, chia sẻ chuyên đề và thảo luận lời giải KaTeX.',
    tags: ['thảo luận', 'bài tập mới', 'hỏi đáp', 'cộng đồng', 'chuyên đề'],
    href: '/thao-luan/',
  },
  {
    id: 'hoc-toan',
    title: 'Học Toán Lớp 1–12 (Tiểu học, THCS & THPT)',
    pillar: 'learn',
    level: 'Phổ thông',
    formatLabel: 'Lớp 1–12 · 3 cấp',
    summary:
      'Tiểu học (Toán 1–5) theo sách Kết nối tri thức; THCS (Toán 6–9) liên kết booktoan.com/toanc2/ và THPT (Toán 10–12) liên kết booktoan.com/sachtoan/.',
    tags: [
      'học toán',
      'tiểu học',
      'thcs',
      'thpt',
      'toán 1',
      'toán 2',
      'toán 3',
      'toán 4',
      'toán 5',
      'toán 6',
      'toán 7',
      'toán 8',
      'toán 9',
      'toán 10',
      'toán 11',
      'toán 12',
    ],
    href: '/hoc-toan/',
  },
  {
    id: 'fibonacci-golden-ratio',
    title: 'Fibonacci & Tỷ lệ vàng',
    pillar: 'learn',
    level: 'Nâng cao',
    formatLabel: 'Bài học trực quan',
    summary: 'Khám phá tỷ lệ giữa hai số Fibonacci liên tiếp tiến dần tới hằng số vàng φ.',
    tags: ['dãy số', 'fibonacci', 'tỷ lệ vàng'],
    href: '/hoc-toan/?cap=thpt&lop=11',
  },
  {
    id: 'graph-studio',
    title: 'Vẽ Đồ thị hàm số 2D',
    pillar: 'explore',
    level: 'Phổ thông',
    formatLabel: 'Vẽ SVG',
    summary: 'Vẽ nhiều đồ thị cùng lúc, đổi màu, hoàn tác, chia sẻ URL và xuất file SVG.',
    tags: ['đồ thị', 'vẽ đồ thị', 'svg'],
    href: '/kham-pha/ve-do-thi-ham-so/',
  },
  {
    id: 'geometry-studio',
    title: 'Vẽ Hình học 2D tương tác',
    pillar: 'explore',
    level: 'Cơ bản',
    formatLabel: 'Dựng hình SVG',
    summary: 'Dựng điểm, đoạn thẳng, đường tròn, vector và xoay/tịnh tiến trực quan.',
    tags: ['hình học', 'dựng hình', 'svg'],
    href: '/kham-pha/ve-hinh-hoc-2d/',
  },
];

export const DAILY_CHALLENGES: readonly DailyChallengeItem[] = [
  {
    id: 'daily-derivative-sin',
    topic: 'Đạo hàm & Tiếp tuyến',
    prompt: 'Với hàm số f(x) = 2·sin(x), hệ số góc của tiếp tuyến tại x = 0 là bao nhiêu?',
    options: ['0', '1', '2', '-2'],
    correctIndex: 2,
    hint: "Đạo hàm của sin(x) là cos(x), và cos(0) = 1. Hãy tính f'(0).",
    explanation: "Vì f'(x) = 2·cos(x), tại x = 0 ta có f'(0) = 2·cos(0) = 2.",
    relatedHref: '/kham-pha/tiep-tuyen-va-dao-ham/',
  },
  {
    id: 'daily-vector-dot',
    topic: 'Vector trực giao',
    prompt: 'Hai vector u = (3, 4) và v = (-4, 3) tạo với nhau góc bao nhiêu độ?',
    options: ['45°', '60°', '90°', '180°'],
    correctIndex: 2,
    hint: 'Tính tích vô hướng u·v = 3·(-4) + 4·3.',
    explanation: 'Tích vô hướng u·v = -12 + 12 = 0 nên hai vector vuông góc (90°).',
    relatedHref: '/kham-pha/kham-pha-vector-2d/',
  },
  {
    id: 'daily-probability-dice',
    topic: 'Xác suất cơ bản',
    prompt: 'Tung một con xúc xắc cân đối 6 mặt. Xác suất để ra số nguyên tố (2, 3, 5) là:',
    options: ['1/6', '1/3', '1/2', '2/3'],
    correctIndex: 2,
    hint: 'Đếm số mặt có giá trị thuộc {2, 3, 5} trên tổng số 6 mặt.',
    explanation:
      'Có 3 kết quả thuận lợi {2, 3, 5} trên 6 khả năng đồng khả năng, nên P = 3/6 = 1/2.',
    relatedHref: '/kham-pha/phong-thi-nghiem-xac-suat/',
  },
  {
    id: 'daily-fibonacci-next',
    topic: 'Quy luật dãy số',
    prompt: 'Trong dãy Fibonacci 1, 1, 2, 3, 5, 8, 13, 21, ... số tiếp theo là:',
    options: ['29', '34', '35', '42'],
    correctIndex: 1,
    hint: 'Mỗi số hạng (từ số thứ 3) bằng tổng của hai số liền trước.',
    explanation: 'Số tiếp theo bằng 13 + 21 = 34.',
    relatedHref: '/hoc-toan/?cap=thpt&lop=11',
  },
  {
    id: 'daily-parabola-vertex',
    topic: 'Hàm số bậc hai',
    prompt: 'Đỉnh của parabol y = (x - 3)² + 2 nằm tại tọa độ nào?',
    options: ['(3, 2)', '(-3, 2)', '(3, -2)', '(2, 3)'],
    correctIndex: 0,
    hint: 'Biểu thức (x - 3)² >= 0 và đạt giá trị nhỏ nhất bằng 0 khi x = 3.',
    explanation: 'Khi x = 3 thì (x - 3)² = 0, nên y đạt cực tiểu y = 2. Đỉnh là (3, 2).',
    relatedHref: '/kham-pha/kham-pha-ham-so/',
  },
];

export const SEARCH_TOPIC_CHIPS: readonly string[] = [
  'Đạo hàm',
  'Đồ thị',
  'Vector',
  'Xác suất',
  'Câu đố',
];

export function formatUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Selects a deterministic daily challenge for a given UTC calendar date.
 */
export function getDailyChallenge(date: Date = new Date()): DailyChallengeItem {
  const key = formatUtcDateKey(date);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const index = hash % DAILY_CHALLENGES.length;
  const challenge = DAILY_CHALLENGES[index];
  if (!challenge) {
    return DAILY_CHALLENGES[0]!;
  }
  return challenge;
}

/**
 * Normalizes Vietnamese text (lowercase + diacritics stripped) for tolerant search.
 */
export function normalizeVietnamese(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

export function searchCatalog(query: string): SearchMatch[] {
  const normalizedQuery = normalizeVietnamese(query);

  const discoveryMatches: SearchMatch[] = DISCOVERIES.filter((item) => {
    if (!normalizedQuery) return true;
    const haystack = normalizeVietnamese(
      `${item.title} ${item.summary} ${item.pillar} ${PORTAL_META[item.pillar].label} ${item.level} ${item.tags.join(' ')}`,
    );
    return haystack.includes(normalizedQuery);
  }).map((item) => ({
    id: item.id,
    kind: 'discovery',
    title: item.title,
    subtitle: item.summary,
    badge: `${PORTAL_META[item.pillar].label} · ${item.level}`,
    href: item.href,
  }));

  const portalMatches: SearchMatch[] = PORTALS.filter((portal) => {
    if (!normalizedQuery) return false;
    const haystack = normalizeVietnamese(
      `${portal.id} ${portal.label} ${portal.title} ${portal.description}`,
    );
    return haystack.includes(normalizedQuery);
  }).map((portal) => ({
    id: `portal-${portal.id}`,
    kind: 'portal',
    title: `${portal.label} — ${portal.title}`,
    subtitle: portal.description,
    badge: 'Cổng học tập',
    href: portal.href,
  }));

  return [...portalMatches, ...discoveryMatches];
}
