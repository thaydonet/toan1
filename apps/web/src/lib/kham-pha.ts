export type EducationBandId = 'tieu-hoc' | 'thcs' | 'thpt';

export interface KhamPhaGroup {
  id: EducationBandId;
  label: string;
  gradeRange: string;
  title: string;
  description: string;
  experienceIds: readonly string[];
}

export const KHAM_PHA_GROUPS: readonly KhamPhaGroup[] = [
  {
    id: 'tieu-hoc',
    label: 'Tiểu học',
    gradeRange: 'Lớp 1–5',
    title: 'Tiện ích Toán Tiểu học (Lớp 1–5)',
    description:
      'Làm quen điểm, đoạn thẳng, hình phẳng, đường tròn trên lưới 2D và thí nghiệm xác suất tung đồng xu, xúc xắc.',
    experienceIds: ['geometry-studio', 'probability-lab'],
  },
  {
    id: 'thcs',
    label: 'Trung học cơ sở (THCS)',
    gradeRange: 'Lớp 6–9',
    title: 'Tiện ích Toán THCS (Lớp 6–9)',
    description:
      'Vẽ nhiều đồ thị hàm số bậc nhất, bậc hai, khám phá tham số a, b, c và xuất ảnh SVG trực tuyến.',
    experienceIds: ['graph-studio', 'function-explorer'],
  },
  {
    id: 'thpt',
    label: 'Trung học phổ thông (THPT)',
    gradeRange: 'Lớp 10–12',
    title: 'Tiện ích Toán THPT (Lớp 10–12)',
    description:
      'Trực quan hóa phép toán Vector 2D, tích vô hướng, tiếp tuyến đường cong và đồ thị đạo hàm giải tích.',
    experienceIds: ['vector-playground', 'tangent-derivative'],
  },
];

export const LEVEL_VI_LABELS: Record<string, string> = {
  beginner: 'Cơ bản',
  school: 'Phổ thông',
  advanced: 'Nâng cao',
  olympiad: 'Chuyên sâu',
};

export function getEducationBandForExperience(experienceId: string): KhamPhaGroup | undefined {
  return KHAM_PHA_GROUPS.find((group) => group.experienceIds.includes(experienceId));
}

export interface LegacyRedirectEntry {
  oldSlug: string;
  targetPath: string;
  title: string;
  summary: string;
}

export const LEGACY_EXPLORE_REDIRECTS: readonly LegacyRedirectEntry[] = [
  {
    oldSlug: 'function-explorer',
    targetPath: '/kham-pha/kham-pha-ham-so/',
    title: 'Khám phá Hàm số & Tham số',
    summary: 'Trang Khám phá Hàm số & Tham số đã chuyển sang đường dẫn Tiếng Việt chuẩn SEO.',
  },
  {
    oldSlug: 'tangent-derivative',
    targetPath: '/kham-pha/tiep-tuyen-va-dao-ham/',
    title: 'Khám phá Tiếp tuyến & Đạo hàm',
    summary:
      'Trang Khám phá Tiếp tuyến & Đạo hàm đã chuyển sang đường dẫn Tiếng Việt chuẩn SEO.',
  },
  {
    oldSlug: 'vector-playground',
    targetPath: '/kham-pha/kham-pha-vector-2d/',
    title: 'Khám phá Vector 2D',
    summary: 'Trang Khám phá Vector 2D đã chuyển sang đường dẫn Tiếng Việt chuẩn SEO.',
  },
  {
    oldSlug: 'harmonic-wave-fixture',
    targetPath: '/kham-pha/harmonic-wave-fixture/',
    title: 'Harmonic Wave Fixture',
    summary: 'Fixture kiểm thử trải nghiệm đã chuyển sang /kham-pha/harmonic-wave-fixture/.',
  },
];

export const LEGACY_CREATE_REDIRECTS: readonly LegacyRedirectEntry[] = [
  {
    oldSlug: 'graph-studio',
    targetPath: '/kham-pha/ve-do-thi-ham-so/',
    title: 'Vẽ Đồ thị hàm số 2D',
    summary: 'Công cụ Vẽ Đồ thị hàm số 2D đã chuyển sang mục Khám phá tiện ích Toán.',
  },
  {
    oldSlug: 'geometry-studio',
    targetPath: '/kham-pha/ve-hinh-hoc-2d/',
    title: 'Vẽ Hình học 2D tương tác',
    summary: 'Công cụ Vẽ Hình học 2D tương tác đã chuyển sang mục Khám phá tiện ích Toán.',
  },
];
