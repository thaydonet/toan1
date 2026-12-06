import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const graphStudioManifest: ExperienceManifest = {
  id: 'graph-studio',
  slug: 'graph-studio',
  title: 'Xưởng Đồ thị',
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
    title: 'Xưởng Đồ thị — Tạo & chia sẻ đồ thị | TOAN1.COM',
    description:
      'Studio vẽ nhiều đồ thị hàm số an toàn với tham số chung, hoàn tác Undo/Redo, chia sẻ cấu hình qua URL và xuất SVG.',
    keywords: ['graph studio', 'vẽ nhiều đồ thị', 'xuất svg', 'toan1'],
  },
  instructions:
    'Chỉnh sửa biểu thức ở từng đường cong hoặc nhấn "+ Thêm đường cong". Dùng thanh trượt a, b, c để đổi tham số chung, Undo/Redo để hoàn tác, và "Xuất SVG" để tải ảnh đồ thị.',
  accessibleDescription:
    'Studio đồ thị 2D hiển thị tối đa 6 đường cong hàm số với màu sắc phân biệt, hệ trục tọa độ đánh số, thanh điều khiển zoom, tham số a, b, c và công cụ xuất SVG.',
  requirements: ['svg'],
};
