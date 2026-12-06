export interface LogicPuzzleRound {
  id: string;
  level: number;
  category: string;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export const LOGIC_PUZZLES: readonly LogicPuzzleRound[] = [
  {
    id: 'lp-1',
    level: 1,
    category: 'Quy luật dãy số',
    prompt: 'Tìm số còn thiếu trong dãy: 2, 6, 12, 20, 30, ?',
    options: ['38', '40', '42', '44'],
    correctIndex: 2,
    hint: 'Xem hiệu giữa các số liên tiếp: +4, +6, +8, +10, ...',
    explanation: 'Số hạng thứ n bằng n·(n+1). Hiệu tiếp theo là +12, nên 30 + 12 = 42.',
  },
  {
    id: 'lp-2',
    level: 2,
    category: 'Tính chẵn lẻ',
    prompt:
      'Tổng của 3 số tự nhiên là một số chẵn. Trong 3 số đó, có thể có tối đa bao nhiêu số lẻ?',
    options: ['0 số lẻ', '1 số lẻ', '2 số lẻ', '3 số lẻ'],
    correctIndex: 2,
    hint: 'Tổng 2 số lẻ là chẵn; tổng 3 số lẻ luôn là số lẻ.',
    explanation: 'Để tổng 3 số là chẵn, số lượng số lẻ phải chẵn (0 hoặc 2). Tối đa là 2 số lẻ.',
  },
  {
    id: 'lp-3',
    level: 3,
    category: 'Suy luận mệnh đề',
    prompt:
      'An, Bình, Chi xếp hàng. An không đứng đầu, Chi không đứng cuối, Bình đứng ngay sau Chi. Thứ tự từ đầu tới cuối là:',
    options: ['Chi, Bình, An', 'An, Chi, Bình', 'Chi, An, Bình', 'Bình, Chi, An'],
    correctIndex: 0,
    hint: 'Bình đứng ngay sau Chi nên cặp (Chi, Bình) đi liền nhau.',
    explanation:
      'Nếu (Chi, Bình) ở vị trí 1–2 thì An ở vị trí 3 (thỏa mãn An không đầu, Chi không cuối).',
  },
  {
    id: 'lp-4',
    level: 4,
    category: 'Tổ hợp đếm nhanh',
    prompt:
      'Một giải đấu có 5 bạn thi đấu vòng tròn một lượt (mỗi cặp đấu đúng 1 trận). Có tất cả bao nhiêu trận?',
    options: ['8 trận', '10 trận', '12 trận', '20 trận'],
    correctIndex: 1,
    hint: 'Mỗi bạn đấu với 4 bạn còn lại, rồi chia 2 để không đếm trùng.',
    explanation: 'Số trận bằng C(5, 2) = 5 × 4 / 2 = 10 trận.',
  },
  {
    id: 'lp-5',
    level: 5,
    category: 'Đại số tư duy',
    prompt:
      'Một quyển sách và chiếc bút giá 110.000đ. Sách đắt hơn bút 100.000đ. Chiếc bút giá bao nhiêu?',
    options: ['10.000đ', '5.000đ', '15.000đ', '20.000đ'],
    correctIndex: 1,
    hint: 'Đừng vội lấy 110.000 - 100.000! Đặt bút = x, sách = x + 100.000.',
    explanation: 'x + (x + 100.000) = 110.000 => 2x = 10.000 => x = 5.000đ.',
  },
];

export function scoreLogicAnswer(puzzle: LogicPuzzleRound, selectedIndex: number): boolean {
  return selectedIndex === puzzle.correctIndex;
}
