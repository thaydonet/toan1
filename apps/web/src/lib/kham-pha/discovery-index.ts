import type { DiscoveryFormat, GradeDiscoveryCatalog } from './schema';

export interface DiscoveryIndexEntry {
  grade: number;
  levelId: GradeDiscoveryCatalog['levelId'];
  headline: string;
  counts: Record<DiscoveryFormat, number>;
}

const gradeSummaries: readonly Pick<DiscoveryIndexEntry, 'grade' | 'levelId' | 'headline' | 'counts'>[] = [
  { grade: 1, levelId: 'tieu-hoc', headline: 'Khởi đầu tư duy số và hình khối', counts: { visual: 1, video: 1, lab: 1, game: 1 } },
  { grade: 2, levelId: 'tieu-hoc', headline: 'Cộng trừ qua 10 và bước đầu nhân chia', counts: { visual: 0, video: 0, lab: 2, game: 1 } },
  { grade: 3, levelId: 'tieu-hoc', headline: 'Bảng cửu chương và diện tích', counts: { visual: 0, video: 0, lab: 1, game: 1 } },
  { grade: 4, levelId: 'tieu-hoc', headline: 'Góc, phân số và số lớn', counts: { visual: 0, video: 0, lab: 2, game: 1 } },
  { grade: 5, levelId: 'tieu-hoc', headline: 'Số thập phân, phần trăm và hình khối', counts: { visual: 0, video: 0, lab: 2, game: 1 } },
  { grade: 6, levelId: 'thcs', headline: 'Số nguyên và hình phẳng thực tiễn', counts: { visual: 0, video: 0, lab: 2, game: 1 } },
  { grade: 7, levelId: 'thcs', headline: 'Số hữu tỉ và tam giác', counts: { visual: 0, video: 0, lab: 2, game: 1 } },
  { grade: 8, levelId: 'thcs', headline: 'Hằng đẳng thức và hàm số', counts: { visual: 0, video: 0, lab: 2, game: 1 } },
  { grade: 9, levelId: 'thcs', headline: 'Hệ phương trình, đường tròn và parabol', counts: { visual: 0, video: 0, lab: 2, game: 1 } },
  { grade: 10, levelId: 'thpt', headline: 'Vectơ, tổ hợp và ba đường conic', counts: { visual: 0, video: 0, lab: 2, game: 1 } },
  { grade: 11, levelId: 'thpt', headline: 'Lượng giác, giới hạn và đạo hàm', counts: { visual: 0, video: 0, lab: 2, game: 1 } },
  { grade: 12, levelId: 'thpt', headline: 'Tích phân, Oxyz và xác suất Bayes', counts: { visual: 0, video: 0, lab: 3, game: 1 } },
];

export const discoveryIndex: readonly DiscoveryIndexEntry[] = gradeSummaries;
