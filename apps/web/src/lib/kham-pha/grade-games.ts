export interface GradeGameRoute {
  grade: number;
  title: string;
  href: string;
  kind: 'edu-game' | 'play-experience' | 'board-game';
}

export const GRADE_GAME_ROUTES: readonly GradeGameRoute[] = [
  { grade: 1, title: 'Ghép cặp số vui', href: '/games/?tab=hoc-tap&lop=1', kind: 'edu-game' },
  { grade: 2, title: 'Đua xe làm tròn 10', href: '/games/?tab=hoc-tap&lop=2', kind: 'edu-game' },
  { grade: 3, title: 'Đấu trường cửu chương', href: '/games/?tab=hoc-tap&lop=3', kind: 'edu-game' },
  { grade: 4, title: 'Đầu bếp cắt bánh phân số', href: '/games/?tab=hoc-tap&lop=4', kind: 'edu-game' },
  { grade: 5, title: 'Nhảy cầu dấu phẩy', href: '/games/?tab=hoc-tap&lop=5', kind: 'edu-game' },
  { grade: 6, title: 'Săn số nguyên tố', href: '/play/logic-puzzle/', kind: 'play-experience' },
  { grade: 7, title: 'Khóa chặt tam giác', href: '/games/?tab=hoc-tap&lop=7', kind: 'edu-game' },
  { grade: 8, title: 'Lái tàu qua cổng tọa độ', href: '/games/?tab=hoc-tap&lop=8', kind: 'edu-game' },
  { grade: 9, title: 'Bắn bóng parabol', href: '/play/daily-challenge/', kind: 'play-experience' },
  { grade: 10, title: 'Chiến thuật vector', href: '/games/?tab=hoc-tap&lop=10', kind: 'edu-game' },
  { grade: 11, title: 'Săn hệ số góc tiếp tuyến', href: '/games/?tab=hoc-tap&lop=11', kind: 'edu-game' },
  { grade: 12, title: 'Tính nhanh diện tích cong', href: '/play/daily-challenge/', kind: 'play-experience' },
];

export function getGradeGameRoutes(grade: number): readonly GradeGameRoute[] {
  return GRADE_GAME_ROUTES.filter((game) => game.grade === grade);
}
