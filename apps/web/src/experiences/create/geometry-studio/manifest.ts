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
  grades: [1, 2, 3, 4, 5, 6, 7, 8, 11],
  relatedLessonSlugs: [
    'lop-1-bai-7-hinh-vuong-hinh-tron-hinh-tam-giac-hinh-chu-nhat',
    'lop-2-bai-25-diem-doan-thang-duong-thang-duong-cong-ba-diem-t',
    'lop-3-bai-17-hinh-tron-tam-ban-kinh-duong-kinh-cua-hinh-tron',
    'lop-4-bai-27-hai-duong-thang-vuong-goc',
    'lop-5-bai-25-hinh-tam-giac-dien-tich-hinh-tam-giac',
  ],
  relatedVideoIds: ['g1-vid-4', 'g4-vid-3', 'g6-vid-3'],
  relatedGameIds: ['g1-tangram', 'g4-angles'],
};
