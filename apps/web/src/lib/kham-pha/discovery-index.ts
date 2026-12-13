import type { DiscoveryFormat, GradeDiscoveryCatalog } from './schema';

export interface DiscoveryIndexEntry {
  grade: number;
  levelId: GradeDiscoveryCatalog['levelId'];
  headline: string;
  counts: Record<DiscoveryFormat, number>;
}

const gradeSummaries: readonly Pick<
  DiscoveryIndexEntry,
  'grade' | 'levelId' | 'headline' | 'counts'
>[] = [
  {
    grade: 1,
    levelId: 'tieu-hoc',
    headline: 'Khởi đầu tư duy số và hình khối',
    counts: { visual: 6, video: 5, lab: 1, game: 3 },
  },
  {
    grade: 2,
    levelId: 'tieu-hoc',
    headline: 'Cộng trừ qua 10 và bước đầu nhân chia',
    counts: { visual: 6, video: 5, lab: 2, game: 3 },
  },
  {
    grade: 3,
    levelId: 'tieu-hoc',
    headline: 'Bảng cửu chương, Chu vi Diện tích & Số đến 100 000',
    counts: { visual: 6, video: 5, lab: 2, game: 3 },
  },
  {
    grade: 4,
    levelId: 'tieu-hoc',
    headline: 'Số lớp triệu, Góc Song song & Thế giới Phân số',
    counts: { visual: 6, video: 5, lab: 2, game: 3 },
  },
  {
    grade: 5,
    levelId: 'tieu-hoc',
    headline: 'Số thập phân, Tỉ số %, Hình khối 3D & Chuyển động đều',
    counts: { visual: 6, video: 5, lab: 2, game: 3 },
  },
  {
    grade: 6,
    levelId: 'thcs',
    headline: 'Số nguyên, Tính chia hết, Phân số mở rộng & Hình phẳng thực tiễn',
    counts: { visual: 6, video: 5, lab: 3, game: 3 },
  },
  {
    grade: 7,
    levelId: 'thcs',
    headline: 'Số hữu tỉ, Tam giác bằng nhau, Biểu thức đại số & Hình khối',
    counts: { visual: 6, video: 5, lab: 4, game: 3 },
  },
  {
    grade: 8,
    levelId: 'thcs',
    headline: 'Hằng đẳng thức, Định lí Thales, Hàm số bậc nhất & Tam giác đồng dạng',
    counts: { visual: 6, video: 5, lab: 4, game: 3 },
  },
  {
    grade: 9,
    levelId: 'thcs',
    headline: 'Hệ phương trình, Căn thức, Đường tròn & Parabol y = ax²',
    counts: { visual: 6, video: 5, lab: 4, game: 3 },
  },
  {
    grade: 10,
    levelId: 'thpt',
    headline: 'Mệnh đề, Bất PT 2 ẩn, Vectơ, Tổ hợp & Ba đường Conic',
    counts: { visual: 6, video: 5, lab: 3, game: 3 },
  },
  {
    grade: 11,
    levelId: 'thpt',
    headline: 'Lượng giác, Dãy số, Giới hạn, Đạo hàm & Hình học Không gian',
    counts: { visual: 6, video: 5, lab: 3, game: 3 },
  },
  {
    grade: 12,
    levelId: 'thpt',
    headline: 'Ứng dụng Đạo hàm, Tích phân, Tọa độ Oxyz, Xác suất Bayes & Tài chính',
    counts: { visual: 6, video: 5, lab: 5, game: 3 },
  },
];

export const discoveryIndex: readonly DiscoveryIndexEntry[] = gradeSummaries;
