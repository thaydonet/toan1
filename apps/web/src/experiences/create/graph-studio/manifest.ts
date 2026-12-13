import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const graphStudioManifest: ExperienceManifest = {
  id: 'graph-studio',
  slug: 've-do-thi-ham-so',
  title: 'Vẽ Đồ thị hàm số 2D',
  summary:
    'Vẽ nhiều đồ thị hàm số cùng lúc, tùy chỉnh màu sắc, tham số a/b/c, zoom hệ trục, hoàn tác (Undo/Redo), chia sẻ URL và xuất file SVG.',
  type: 'studio',
  level: 'school',
  topics: ['đồ thị', 'hàm số', 'studio', 'chia sẻ url'],
  estimatedMinutes: 6,
  component: 'graph-studio',
  engine: ['math-engine', 'visualization', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Vẽ Đồ thị hàm số 2D — Vẽ nhiều đồ thị & xuất SVG trực tuyến | TOAN1.COM',
    description:
      'Studio vẽ nhiều đồ thị hàm số an toàn với tham số chung, hoàn tác Undo/Redo, chia sẻ cấu hình qua URL và xuất SVG.',
    keywords: ['vẽ đồ thị hàm số', 'đồ thị 2d', 'xuất svg', 'tiện ích toán'],
  },
  instructions:
    'Chỉnh sửa biểu thức ở từng đường cong hoặc nhấn "+ Thêm đường cong". Dùng thanh trượt a, b, c để đổi tham số chung, Undo/Redo để hoàn tác, và "Xuất SVG" để tải ảnh đồ thị.',
  accessibleDescription:
    'Studio đồ thị 2D hiển thị tối đa 6 đường cong hàm số với màu sắc phân biệt, hệ trục tọa độ đánh số, thanh điều khiển zoom, tham số a, b, c và công cụ xuất SVG.',
  requirements: ['svg'],
  grades: [8, 9, 10, 11, 12],
  relatedVideoIds: ['g8-vid-4', 'g9-vid-1', 'g10-vid-1'],
  relatedGameIds: ['g8-edu', 'g9-line'],
};
