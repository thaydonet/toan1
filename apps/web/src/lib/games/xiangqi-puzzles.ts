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
  /** Số nước tối đa của người chơi để chiếu hết. */
  mateIn: number;
  tier: XiangqiPuzzleTier;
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
    note: 'Những thế cờ nhiều quân, nhiều nước, lấy cảm hứng từ các ván cờ thế nổi tiếng.',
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
 * - 7–10: thế cờ nhiều quân, nhiều nước, phỏng theo các thế cờ giang hồ nổi tiếng.
 *
 * Các thế 1–3 có ít nhất một nước chiếu hết ngay; các thế còn lại là thế thắng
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
      ['r', 'P', 6, 4],
      ['r', 'P', 6, 6],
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
      ['r', 'R', 9, 8],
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
      ['r', 'R', 9, 0],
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
    hint: 'Bảy quân cùng dồn: Pháo chiếu trước, Xe khóa hàng, Mã bịt các ô thoát.',
    side: 'r',
    mateIn: 20,
    tier: 'rat-kho',
    origin:
      'Phỏng theo thế cờ giang hồ nổi tiếng “Thất Tinh Tụ Hội”, rút gọn cho bàn cờ tương tác.',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['b', 'A', 0, 3],
      ['b', 'A', 0, 5],
      ['b', 'E', 0, 2],
      ['b', 'E', 0, 6],
      ['b', 'R', 0, 0],
      ['b', 'C', 2, 1],
      ['b', 'P', 3, 4],
      ['r', 'K', 9, 4],
      ['r', 'R', 9, 0],
      ['r', 'R', 9, 8],
      ['r', 'C', 7, 1],
      ['r', 'C', 7, 7],
      ['r', 'H', 7, 2],
      ['r', 'H', 7, 6],
      ['r', 'P', 6, 4],
    ]),
  },
  {
    id: 'da-ma-thao-dien',
    title: 'Dã Mã Thao Điền',
    stars: 4,
    theme: 'Giang hồ · Mã đàn',
    hint: 'Bốn Mã liên hoàn, dùng Xe yểm trợ để ép Tướng Đen vào cung hẹp.',
    side: 'r',
    mateIn: 20,
    tier: 'rat-kho',
    origin: 'Phỏng theo thế cờ giang hồ “Dã Mã Thao Điền”, tập trung vào sức mạnh của Mã.',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['b', 'A', 0, 3],
      ['b', 'A', 0, 5],
      ['b', 'E', 0, 2],
      ['b', 'E', 0, 6],
      ['b', 'R', 0, 8],
      ['b', 'C', 2, 7],
      ['b', 'P', 3, 4],
      ['r', 'K', 9, 4],
      ['r', 'R', 9, 0],
      ['r', 'R', 9, 8],
      ['r', 'H', 7, 1],
      ['r', 'H', 7, 3],
      ['r', 'H', 7, 5],
      ['r', 'H', 7, 7],
      ['r', 'P', 6, 4],
    ]),
  },
  {
    id: 'khau-dan-hang-long',
    title: 'Khâu Dẫn Hàng Long',
    stars: 5,
    theme: 'Giang hồ · Pháo Xe hai cánh',
    hint: 'Pháo ở cột 3, Xe ở cột 7 — phối hợp hai cánh rồi bất ngờ đổi cánh.',
    side: 'r',
    mateIn: 25,
    tier: 'rat-kho',
    origin: 'Phỏng theo thế cờ giang hồ “Khâu Dẫn Hàng Long”, nhấn vào phối hợp Pháo – Xe.',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['b', 'A', 0, 3],
      ['b', 'A', 0, 5],
      ['b', 'E', 0, 2],
      ['b', 'E', 0, 6],
      ['b', 'R', 0, 8],
      ['b', 'C', 2, 1],
      ['b', 'P', 3, 4],
      ['r', 'K', 9, 4],
      ['r', 'R', 9, 0],
      ['r', 'R', 9, 8],
      ['r', 'C', 7, 1],
      ['r', 'C', 7, 7],
      ['r', 'H', 7, 4],
      ['r', 'P', 6, 4],
    ]),
  },
  {
    id: 'thien-ly-doc-hanh',
    title: 'Thiên Lý Độc Hành',
    stars: 5,
    theme: 'Giang hồ · kỳ công bền bỉ',
    hint: 'Một Xe, một Mã, một Pháo — đi chậm mà chắc, hạn chế đổi quân và giữ Tướng an toàn.',
    side: 'r',
    mateIn: 30,
    tier: 'rat-kho',
    origin: 'Phỏng theo thế cờ giang hồ “Thiên Lý Độc Hành”, bài luyện công sát dài hơi.',
    board: makeBoard([
      ['b', 'K', 0, 4],
      ['b', 'A', 0, 3],
      ['b', 'A', 0, 5],
      ['b', 'E', 0, 2],
      ['b', 'E', 0, 6],
      ['b', 'R', 0, 0],
      ['b', 'C', 0, 8],
      ['b', 'P', 3, 4],
      ['r', 'K', 9, 4],
      ['r', 'R', 9, 0],
      ['r', 'H', 7, 2],
      ['r', 'C', 7, 6],
      ['r', 'P', 6, 4],
      ['r', 'P', 6, 6],
    ]),
  },
];

export function getXiangqiPuzzle(id: string): XiangqiPuzzle | undefined {
  return XIANGQI_PUZZLES.find((puzzle) => puzzle.id === id);
}
