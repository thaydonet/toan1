import type { XiangqiBoard, XiangqiColor, XiangqiPieceType } from './xiangqi-engine';

export type XiangqiPuzzleTier = 'de' | 'kho' | 'rat-kho';

export interface XiangqiPuzzleTierInfo {
  id: XiangqiPuzzleTier;
  label: string;
  range: string;
  note: string;
  icon: string;
}

export interface XiangqiPuzzle {
  id: string;
  title: string;
  /** 1–5 sao, dùng để sắp xếp từ dễ đến khó. */
  stars: number;
  theme: string;
  hint: string;
  /** Bên đi trước (người chơi). */
  side: XiangqiColor;
  board: XiangqiBoard;
  /** Số nước tối đa của người chơi để chiếu hết (hoặc trụ vững với thế giang hồ). */
  mateIn: number;
  tier: XiangqiPuzzleTier;
  /**
   * Mục tiêu của thế cờ:
   * - 'mate' (mặc định): chiếu hết Tướng Đen trong tối đa `mateIn` nước.
   * - 'draw': cầm hòa hoặc thắng — chiếu hết ngay nếu có cơ hội, còn không thì
   *   trụ vững tới hết `mateIn` nước mà không bị chiếu hết.
   * Các thế cờ giang hồ kinh điển thường là hòa với lối đánh chuẩn nên dùng 'draw'.
   */
  objective?: 'mate' | 'draw';
  /** Ghi chú về nguồn gốc / cảm hứng của thế cờ. */
  origin?: string;
}

export const XIANGQI_PUZZLE_TIERS: readonly XiangqiPuzzleTierInfo[] = [
  {
    id: 'de',
    label: 'Dễ · Nhập môn',
    range: '1–3',
    note: 'Chiếu hết trong 1 nước, quân ít và đường đi rõ ràng.',
    icon: '🌱',
  },
  {
    id: 'kho',
    label: 'Khó · Tư duy 10 nước',
    range: '4–6',
    note: 'Máy đáp trả mỗi nước; bạn có tối đa 10 nước để chiếu hết.',
    icon: '🔥',
  },
  {
    id: 'rat-kho',
    label: 'Rất khó · Cờ thế giang hồ',
    range: '7–10',
    note: 'Tái hiện 4 thế cờ giang hồ kinh điển của Cờ tướng Trung Quốc; mục tiêu cầm hòa hoặc thắng trong giới hạn nước.',
    icon: '🏮',
  },
];

type Placement = [XiangqiColor, XiangqiPieceType, number, number];

function makeBoard(pieces: Placement[]): XiangqiBoard {
  const board: XiangqiBoard = Array.from({ length: 10 }, () =>
    Array.from({ length: 9 }, () => null),
  );
  for (const [color, type, r, c] of pieces) {
    board[r]![c] = { color, type };
  }
  return board;
}

/**
 * Bộ 10 thế cờ chia 3 cấp:
 * - 1–3: chiếu hết trong 1 nước (nhập môn).
 * - 4–6: tối đa 10 nước, máy đáp trả từng nước.
 * - 7–10: 4 thế cờ giang hồ kinh điển của Cờ tướng Trung Quốc, sắp quân
 *   theo đúng cổ phổ; mục tiêu là cầm hòa hoặc thắng.
 *
 * Không thế cờ nào bố trí Xe hai bên đối mặt nhau trên cùng hàng/cột thoáng.
 * Các thế 1–3 có ít nhất một nước chiếu hết ngay; các thế 4–6 là thế thắng
 * có lợi thế quân rõ ràng để người chơi luyện tập đường công sát.
 */
export const XIANGQI_PUZZLES: readonly XiangqiPuzzle[] = [
  {
    id: 'xe-quet-cot',
    title: 'Xe quét cột',
    stars: 1,
    theme: 'Xe · 1 nước',
    hint: 'Đưa Xe vào cột 5, ngay dưới Tướng đối phương.',
    side: 'r',
    mateIn: 1,
    tier: 'de',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['r', 'K', 9, 3],
      ['r', 'R', 2, 0],
      ['r', 'H', 2, 6],
      ['r', 'P', 1, 3],
    ]),
  },
  {
    id: 'phao-dau',
    title: 'Pháo đầu',
    stars: 1,
    theme: 'Pháo · 1 nước',
    hint: 'Dời Pháo sang cột 5, lấy Tốt Đen làm ngòi.',
    side: 'r',
    mateIn: 1,
    tier: 'de',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['b', 'P', 1, 4],
      ['r', 'K', 9, 3],
      ['r', 'C', 4, 3],
      ['r', 'H', 2, 2],
      ['r', 'H', 2, 6],
    ]),
  },
  {
    id: 'tot-dang',
    title: 'Tốt dâng',
    stars: 2,
    theme: 'Tốt · 1 nước',
    hint: 'Tốt tiến một bước, có hai Mã hộ vệ hai bên.',
    side: 'r',
    mateIn: 1,
    tier: 'de',
    board: makeBoard([
      ['b', 'K', 1, 4],
      ['r', 'K', 9, 3],
      ['r', 'P', 3, 4],
      ['r', 'H', 3, 2],
      ['r', 'H', 3, 6],
      ['r', 'R', 0, 8],
    ]),
  },
  {
    id: 'doi-xe-pha-thanh',
    title: 'Đôi Xe phá thành',
    stars: 3,
    theme: 'Xe đôi · tối đa 10 nước',
    hint: 'Một Xe khống chế hàng, Xe còn lại áp sát cung; đừng để Tướng Đen chạy sang cánh.',
    side: 'r',
    mateIn: 10,
    tier: 'kho',
    origin: 'Bài luyện công sát kinh điển với hai Xe.',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['b', 'A', 0, 3],
      ['b', 'A', 0, 5],
      ['b', 'E', 0, 2],
      ['b', 'E', 0, 6],
      ['b', 'P', 3, 0],
      ['b', 'P', 3, 4],
      ['b', 'P', 3, 8],
      ['r', 'K', 9, 4],
      ['r', 'R', 9, 0],
      ['r', 'R', 9, 8],
      ['r', 'C', 7, 3],
      ['r', 'H', 7, 1],
      ['r', 'P', 5, 4],
      ['r', 'P', 5, 6],
    ]),
  },
  {
    id: 'phao-ma-lien-hoan',
    title: 'Pháo Mã liên hoàn',
    stars: 3,
    theme: 'Pháo + Mã · tối đa 10 nước',
    hint: 'Dùng Pháo chiếu trước để mở đường cho Mã, rồi đưa Xe vào cung.',
    side: 'r',
    mateIn: 10,
    tier: 'kho',
    origin: 'Thế công sát Pháo – Mã – Xe thường gặp trong tàn cuộc.',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['b', 'A', 0, 3],
      ['b', 'A', 0, 5],
      ['b', 'E', 0, 2],
      ['b', 'E', 0, 6],
      ['b', 'R', 0, 8],
      ['b', 'P', 3, 2],
      ['b', 'P', 3, 6],
      ['r', 'K', 9, 4],
      ['r', 'R', 9, 0],
      ['r', 'R', 9, 7],
      ['r', 'C', 7, 1],
      ['r', 'H', 7, 4],
      ['r', 'P', 6, 2],
      ['r', 'P', 6, 6],
    ]),
  },
  {
    id: 'xe-phao-dong-cong',
    title: 'Xe Pháo đồng công',
    stars: 4,
    theme: 'Xe + Pháo · tối đa 10 nước',
    hint: 'Xe giữ cột, Pháo làm ngòi; ép Tướng Đen vào góc rồi mới kết sát.',
    side: 'r',
    mateIn: 10,
    tier: 'kho',
    origin: 'Bài luyện phối hợp Xe – Pháo – Mã.',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['b', 'A', 1, 4],
      ['b', 'E', 0, 2],
      ['b', 'E', 0, 6],
      ['b', 'R', 0, 0],
      ['b', 'P', 3, 4],
      ['r', 'K', 9, 4],
      ['r', 'R', 9, 1],
      ['r', 'R', 9, 8],
      ['r', 'C', 7, 7],
      ['r', 'H', 7, 2],
      ['r', 'H', 7, 4],
      ['r', 'P', 6, 4],
    ]),
  },
  {
    id: 'that-tinh-tu-hoi',
    title: 'Thất Tinh Tụ Hội',
    stars: 4,
    theme: 'Giang hồ · 7 quân công thành',
    hint: 'Không vội ăn quân: điều Pháo giữ nhịp rồi dùng hai Xe chiếu liên hoàn, chờ máy sơ hở.',
    side: 'r',
    mateIn: 20,
    tier: 'rat-kho',
    objective: 'draw',
    origin:
      'Thế cờ giang hồ “Thất Tinh Tụ Hội” (七星聚会) — bản 《蕉窗逸品》, đôi bên mỗi bên 7 quân, một trong tứ đại danh cục.',
    board: makeBoard([
      ['b', 'R', 0, 4],
      ['b', 'K', 0, 5],
      ['b', 'E', 2, 4],
      ['b', 'P', 7, 1],
      ['b', 'P', 7, 4],
      ['b', 'P', 8, 3],
      ['b', 'P', 8, 5],
      ['r', 'P', 1, 3],
      ['r', 'P', 2, 5],
      ['r', 'P', 6, 8],
      ['r', 'C', 7, 7],
      ['r', 'K', 9, 4],
      ['r', 'R', 9, 6],
      ['r', 'R', 9, 7],
    ]),
  },
  {
    id: 'da-ma-thao-dien',
    title: 'Dã Mã Thao Điền',
    stars: 4,
    theme: 'Giang hồ · Xe Mã phá vây',
    hint: 'Mã và hai Xe phối hợp, vừa công vừa thủ trước hai Tốt Đen đã áp sát cung.',
    side: 'r',
    mateIn: 20,
    tier: 'rat-kho',
    objective: 'draw',
    origin:
      'Thế cờ giang hồ “Dã Mã Thao Điền” (野马操田) — bản 《蕉窗逸品》, một trong tứ đại danh cục.',
    board: makeBoard([
      ['b', 'E', 0, 2],
      ['b', 'A', 0, 3],
      ['b', 'K', 0, 4],
      ['b', 'A', 1, 4],
      ['b', 'E', 2, 4],
      ['b', 'R', 6, 1],
      ['b', 'P', 7, 3],
      ['b', 'P', 8, 4],
      ['r', 'H', 4, 6],
      ['r', 'R', 4, 7],
      ['r', 'R', 4, 8],
      ['r', 'E', 5, 2],
      ['r', 'P', 6, 2],
      ['r', 'P', 6, 4],
      ['r', 'E', 7, 4],
      ['r', 'K', 9, 3],
    ]),
  },
  {
    id: 'khau-dan-hang-long',
    title: 'Khâu Dẫn Hàng Long',
    stars: 5,
    theme: 'Giang hồ · Hai Xe chống ba Tốt',
    hint: 'Hai Xe phải vừa chiếu vừa chặn ba Tốt Đen đã áp sát cung, không để Tướng bị kẹt.',
    side: 'r',
    mateIn: 25,
    tier: 'rat-kho',
    objective: 'draw',
    origin:
      'Thế cờ giang hồ “Khâu Dẫn Hàng Long” (蚯蚓降龙, còn gọi Xích Dẫn Hàng Long — 尺蚓降龙) — bản 《竹香斋》, ba Tốt Đen khống chế đôi Xe Đỏ.',
    board: makeBoard([
      ['b', 'A', 0, 3],
      ['b', 'K', 0, 4],
      ['b', 'A', 1, 4],
      ['b', 'E', 2, 4],
      ['b', 'P', 4, 2],
      ['b', 'P', 8, 4],
      ['b', 'P', 8, 6],
      ['r', 'R', 5, 5],
      ['r', 'P', 5, 8],
      ['r', 'K', 9, 5],
      ['r', 'R', 9, 8],
    ]),
  },
  {
    id: 'thien-ly-doc-hanh',
    title: 'Thiên Lý Độc Hành',
    stars: 5,
    theme: 'Giang hồ · Đơn Xe độc hành',
    hint: 'Một Xe và hai Tốt Đỏ chống bốn Tốt, Mã, Sĩ, Tượng Đen; dùng Xe chiếu giữ nhịp, không để Tướng bị dồn.',
    side: 'r',
    mateIn: 30,
    tier: 'rat-kho',
    objective: 'draw',
    origin:
      'Thế cờ giang hồ “Thiên Lý Độc Hành” (千里独行) — bản 《蕉窗逸品》, đơn Xe chống liên quân Tốt – Mã bên Đen.',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['b', 'A', 2, 3],
      ['b', 'E', 2, 8],
      ['b', 'P', 3, 0],
      ['b', 'H', 5, 6],
      ['b', 'P', 6, 6],
      ['b', 'P', 8, 3],
      ['b', 'P', 8, 5],
      ['r', 'P', 2, 4],
      ['r', 'P', 6, 2],
      ['r', 'R', 7, 4],
      ['r', 'K', 9, 4],
    ]),
  },
];

export function getXiangqiPuzzle(id: string): XiangqiPuzzle | undefined {
  return XIANGQI_PUZZLES.find((puzzle) => puzzle.id === id);
}
