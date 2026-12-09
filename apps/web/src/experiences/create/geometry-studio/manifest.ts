import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const geometryStudioManifest: ExperienceManifest = {
  id: 'geometry-studio',
  slug: 've-hinh-hoc-2d',
  title: 'Vẽ Hình học 2D tương tác',
  summary:
    'Dựng điểm, đoạn thẳng, đường tròn, vector; kéo điểm trực tiếp trên mặt phẳng, xoay/tịnh tiến, hoàn tác Undo/Redo, chia sẻ URL và xuất SVG.',
  type: 'studio',
  level: 'beginner',
  topics: ['hình học', 'dựng hình', 'vector', 'đường tròn'],
  estimatedMinutes: 6,
  component: 'geometry-studio',
  engine: ['math-engine', 'visualization', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Vẽ Hình học 2D tương tác — Dựng điểm, đoạn thẳng, đường tròn & xuất SVG | TOAN1.COM',
    description:
      'Dựng điểm, đoạn thẳng, đường tròn, vector trên hệ tọa độ 2D với Undo/Redo, phép biến hình, chia sẻ URL và xuất SVG.',
    keywords: ['vẽ hình học 2d', 'dựng hình 2d', 'đường tròn', 'xuất svg', 'tiện ích toán'],
  },
  instructions:
    'Ở chế độ "Kéo điểm", chạm và kéo bất kỳ điểm nào. Chọn "Thêm điểm" rồi chạm vào lưới để đặt điểm mới; chọn "Đoạn thẳng", "Đường tròn" hoặc "Vector" rồi chạm lần lượt 2 điểm để nối hình.',
  accessibleDescription:
    'Bảng dựng hình học SVG 2D chứa các điểm A, B, C, đoạn thẳng, đường tròn, vector cùng bảng đo độ dài cạnh, bán kính, công cụ xoay/tịnh tiến, Undo/Redo và xuất SVG.',
  requirements: ['svg'],
};
