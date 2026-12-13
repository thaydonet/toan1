import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const tangentDerivativeManifest: ExperienceManifest = {
  id: 'tangent-derivative',
  slug: 'tiep-tuyen-va-dao-ham',
  title: 'Khám phá Tiếp tuyến & Đạo hàm',
  summary:
    "Kéo trực tiếp điểm tiếp xúc (x₀, f(x₀)) trên đường cong để thấy tiếp tuyến xoay theo độ dốc f'(x₀) và đối chiếu đồ thị đạo hàm.",
  type: 'explore',
  level: 'school',
  topics: ['đạo hàm', 'tiếp tuyến', 'giải tích', 'cực trị'],
  estimatedMinutes: 5,
  component: 'tangent-derivative',
  engine: ['math-engine', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Khám phá Tiếp tuyến & Đạo hàm — Trực quan hóa giải tích | TOAN1.COM',
    description:
      "Trực quan hóa ý nghĩa hình học của đạo hàm f'(x₀): kéo điểm tiếp xúc và quan sát hệ số góc tiếp tuyến thay đổi.",
    keywords: ['tiếp tuyến đạo hàm', 'đạo hàm', 'hệ số góc', 'giải tích 11 12'],
  },
  instructions:
    'Kéo trực tiếp chấm tròn xanh lá trên đồ thị hoặc dùng thanh trượt x₀. Bật "Hiện đồ thị f\'(x)" để đối chiếu điểm cực trị (nơi f\'(x₀) = 0).',
  accessibleDescription:
    "Hệ trục tọa độ SVG hiển thị đường cong f(x), tiếp tuyến nét đứt màu tím tại (x₀, f(x₀)) và tùy chọn đường cong đạo hàm f'(x), kèm hệ số góc và trạng thái đồng biến/nghịch biến.",
  requirements: ['svg'],
  grades: [11, 12],
  relatedVideoIds: ['g11-vid-3', 'g12-vid-1'],
  relatedGameIds: ['g11-edu', 'g12-edu'],
};
