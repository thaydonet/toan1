export interface GradeGameRoute {
  grade: number;
  title: string;
  href: string;
  kind: 'mini-lab-game' | 'edu-game' | 'play-experience' | 'board-game';
}

export const GRADE_GAME_ROUTES: readonly GradeGameRoute[] = [
  // Lớp 1
  {
    grade: 1,
    title: 'Bắt táo vào giỏ · Đếm & tách gộp',
    href: '/dau-truong-toan/lop-1/?format=exam10',
    kind: 'edu-game',
  },
  {
    grade: 1,
    title: 'Đoàn tàu phép tính 60 giây',
    href: '/dau-truong-toan/lop-1/?format=speed60',
    kind: 'edu-game',
  },
  {
    grade: 1,
    title: 'Nối cặp phép tính (Math Match)',
    href: '/games/math-match/',
    kind: 'edu-game',
  },
  {
    grade: 1,
    title: 'Ghép cặp số (Number Match)',
    href: '/games/number-match/',
    kind: 'board-game',
  },
  {
    grade: 1,
    title: 'Thử thách Hình học 2D',
    href: '/games/geometry-challenge/',
    kind: 'play-experience',
  },
  // Lớp 2
  {
    grade: 2,
    title: 'Đua xe làm tròn 10',
    href: '/dau-truong-toan/lop-2/?format=speed60',
    kind: 'edu-game',
  },
  {
    grade: 2,
    title: 'Xếp kẹo vào hộp (Phép nhân)',
    href: '/dau-truong-toan/lop-2/?format=exam10',
    kind: 'edu-game',
  },
  {
    grade: 2,
    title: 'Nối cặp phép tính (Math Match)',
    href: '/games/math-match/',
    kind: 'edu-game',
  },
  {
    grade: 2,
    title: 'Ghép cặp số (Number Match)',
    href: '/games/number-match/',
    kind: 'board-game',
  },
  {
    grade: 2,
    title: 'Rắn săn mồi Toán học',
    href: '/games/ran-san-moi/',
    kind: 'edu-game',
  },
  { grade: 2, title: 'Câu đố Tư duy Logic', href: '/games/logic-puzzle/', kind: 'play-experience' },
  // Lớp 3
  {
    grade: 3,
    title: 'Đấu trường Cửu chương 60s',
    href: '/dau-truong-toan/lop-3/?format=speed60',
    kind: 'edu-game',
  },
  {
    grade: 3,
    title: 'Đấu nhóm Bảng nhân chia',
    href: '/dau-truong-toan/lop-3/?mode=nhom',
    kind: 'edu-game',
  },
  {
    grade: 3,
    title: 'Nối cặp phép tính (Math Match)',
    href: '/games/math-match/',
    kind: 'edu-game',
  },
  {
    grade: 3,
    title: 'Ghép cặp số (Number Match)',
    href: '/games/number-match/',
    kind: 'board-game',
  },
  {
    grade: 3,
    title: 'Rắn săn mồi Toán học',
    href: '/games/ran-san-moi/',
    kind: 'edu-game',
  },
  {
    grade: 3,
    title: '2048 Bội số lũy thừa 2',
    href: '/games/2048/',
    kind: 'board-game',
  },
  {
    grade: 3,
    title: 'Sudoku 9×9 tư duy logic',
    href: '/games/sudoku/',
    kind: 'board-game',
  },
  // Lớp 4
  {
    grade: 4,
    title: 'Đầu bếp Cắt bánh Phân số',
    href: '/kham-pha/tro-choi/cat-banh-phan-so/',
    kind: 'mini-lab-game',
  },
  {
    grade: 4,
    title: 'Bắn cung Góc độ',
    href: '/kham-pha/tro-choi/ban-cung-goc-do/',
    kind: 'mini-lab-game',
  },
  {
    grade: 4,
    title: 'Tăng tốc 4 phép tính Lớp 4',
    href: '/dau-truong-toan/lop-4/?format=speed60',
    kind: 'edu-game',
  },
  {
    grade: 4,
    title: 'Nối cặp phép tính (Math Match)',
    href: '/games/math-match/',
    kind: 'edu-game',
  },
  {
    grade: 4,
    title: 'Rắn săn mồi Toán học',
    href: '/games/ran-san-moi/',
    kind: 'edu-game',
  },
  {
    grade: 4,
    title: 'Thử thách Góc & Tọa độ 2D',
    href: '/games/geometry-challenge/',
    kind: 'play-experience',
  },
  // Lớp 5
  {
    grade: 5,
    title: 'Đầu bếp Cắt bánh Phân số',
    href: '/kham-pha/tro-choi/cat-banh-phan-so/',
    kind: 'mini-lab-game',
  },
  {
    grade: 5,
    title: 'Nhảy cầu dấu phẩy (Thập phân)',
    href: '/dau-truong-toan/lop-5/?format=speed60',
    kind: 'edu-game',
  },
  {
    grade: 5,
    title: 'Săn hàng giảm giá % & Chuyển động',
    href: '/dau-truong-toan/lop-5/?format=exam10',
    kind: 'edu-game',
  },
  {
    grade: 5,
    title: 'Ghép cặp số (Number Match)',
    href: '/games/number-match/',
    kind: 'board-game',
  },
  {
    grade: 5,
    title: 'Rắn săn mồi Toán học',
    href: '/games/ran-san-moi/',
    kind: 'edu-game',
  },
  {
    grade: 5,
    title: 'Sudoku 9×9 tư duy logic',
    href: '/games/sudoku/',
    kind: 'board-game',
  },
  {
    grade: 5,
    title: 'Cờ Caro 10×10 & 15×15',
    href: '/games/caro/',
    kind: 'board-game',
  },
  // Lớp 6
  {
    grade: 6,
    title: 'Săn số nguyên tố & Chia hết',
    href: '/games/logic-puzzle/',
    kind: 'play-experience',
  },
  {
    grade: 6,
    title: 'Đấu trường Số nguyên Lớp 6',
    href: '/dau-truong-toan/lop-6/?format=speed60',
    kind: 'edu-game',
  },
  {
    grade: 6,
    title: 'Ghép cặp số (Number Match)',
    href: '/games/number-match/',
    kind: 'board-game',
  },
  {
    grade: 6,
    title: 'Rắn săn mồi Toán học',
    href: '/games/ran-san-moi/',
    kind: 'edu-game',
  },
  {
    grade: 6,
    title: '2048 Bội số lũy thừa 2',
    href: '/games/2048/',
    kind: 'board-game',
  },
  {
    grade: 6,
    title: 'Sudoku 9×9 tư duy logic',
    href: '/games/sudoku/',
    kind: 'board-game',
  },
  {
    grade: 6,
    title: 'Vẽ gương đối xứng & Hình học 2D',
    href: '/games/geometry-challenge/',
    kind: 'play-experience',
  },
  // Lớp 7
  {
    grade: 7,
    title: 'Khóa chặt Tam giác & Tỉ lệ thức',
    href: '/dau-truong-toan/lop-7/?format=exam10',
    kind: 'edu-game',
  },
  {
    grade: 7,
    title: 'Đấu nhóm Số hữu tỉ Lớp 7',
    href: '/dau-truong-toan/lop-7/?mode=nhom',
    kind: 'edu-game',
  },
  {
    grade: 7,
    title: 'Rắn săn mồi Toán học',
    href: '/games/ran-san-moi/',
    kind: 'edu-game',
  },
  {
    grade: 7,
    title: '2048 Bội số lũy thừa 2',
    href: '/games/2048/',
    kind: 'board-game',
  },
  {
    grade: 7,
    title: 'Cờ Vua chiến lược 8×8',
    href: '/games/co-vua/',
    kind: 'board-game',
  },
  { grade: 7, title: 'Cờ thế Tư duy Logic', href: '/games/co-tuong/co-the/', kind: 'board-game' },
  // Lớp 8
  {
    grade: 8,
    title: 'Lái tàu qua Cổng tọa độ y = ax + b',
    href: '/kham-pha/tro-choi/lai-tau-toa-do/',
    kind: 'mini-lab-game',
  },
  {
    grade: 8,
    title: 'Đấu nhóm Hằng đẳng thức Lớp 8',
    href: '/dau-truong-toan/lop-8/?mode=nhom',
    kind: 'edu-game',
  },
  {
    grade: 8,
    title: 'Sudoku 9×9 tư duy logic',
    href: '/games/sudoku/',
    kind: 'board-game',
  },
  {
    grade: 8,
    title: 'Đo chiều cao Kim tự tháp (Thales)',
    href: '/games/geometry-challenge/',
    kind: 'play-experience',
  },
  // Lớp 9
  {
    grade: 9,
    title: 'Bắn bóng Parabol y = ax² trúng rổ',
    href: '/kham-pha/tro-choi/ban-bong-parabol/',
    kind: 'mini-lab-game',
  },
  {
    grade: 9,
    title: 'Tìm giao điểm Hệ phương trình',
    href: '/dau-truong-toan/lop-9/?format=exam10',
    kind: 'edu-game',
  },
  {
    grade: 9,
    title: 'Sudoku 9×9 tư duy logic',
    href: '/games/sudoku/',
    kind: 'board-game',
  },
  { grade: 9, title: 'Đấu trường Cờ Tướng 9×10', href: '/games/co-tuong/', kind: 'board-game' },
  // Lớp 10
  {
    grade: 10,
    title: 'Chiến thuật Vector 2D',
    href: '/kham-pha/tro-choi/chien-thuat-vector/',
    kind: 'mini-lab-game',
  },
  {
    grade: 10,
    title: 'Nhà hoạch định Tối ưu (BPT 2 ẩn)',
    href: '/games/logic-puzzle/',
    kind: 'play-experience',
  },
  {
    grade: 10,
    title: '2048 Bội số lũy thừa 2',
    href: '/games/2048/',
    kind: 'board-game',
  },
  {
    grade: 10,
    title: 'Đấu nhóm Hàm bậc hai & Ba đường Conic',
    href: '/dau-truong-toan/lop-10/?mode=nhom',
    kind: 'edu-game',
  },
  // Lớp 11
  {
    grade: 11,
    title: 'Săn Hệ số góc Tiếp tuyến',
    href: '/kham-pha/tro-choi/san-tiep-tuyen/',
    kind: 'mini-lab-game',
  },
  {
    grade: 11,
    title: 'Đấu nhóm Lượng giác & Giới hạn',
    href: '/dau-truong-toan/lop-11/?mode=nhom',
    kind: 'edu-game',
  },
  {
    grade: 11,
    title: 'Cờ Vua chiến lược 8×8',
    href: '/games/co-vua/',
    kind: 'board-game',
  },
  // Lớp 12
  {
    grade: 12,
    title: 'Săn Hệ số góc Tiếp tuyến',
    href: '/kham-pha/tro-choi/san-tiep-tuyen/',
    kind: 'mini-lab-game',
  },
  {
    grade: 12,
    title: 'Đề 10 câu Nguyên hàm & Tích phân',
    href: '/dau-truong-toan/lop-12/?format=exam10',
    kind: 'edu-game',
  },
  {
    grade: 12,
    title: 'Thử thách Đọc nhanh Đồ thị',
    href: '/dau-truong-toan/lop-12/?format=speed60',
    kind: 'edu-game',
  },
  {
    grade: 12,
    title: 'Sudoku 9×9 tư duy logic',
    href: '/games/sudoku/',
    kind: 'board-game',
  },
  {
    grade: 12,
    title: 'Cờ Vua chiến lược 8×8',
    href: '/games/co-vua/',
    kind: 'board-game',
  },
  {
    grade: 12,
    title: 'Đấu trường Oxyz & Xác suất Bayes',
    href: '/dau-truong-toan/lop-12/?mode=nhom',
    kind: 'edu-game',
  },
];

export function getGradeGameRoutes(grade: number): readonly GradeGameRoute[] {
  return GRADE_GAME_ROUTES.filter((game) => game.grade === grade);
}
