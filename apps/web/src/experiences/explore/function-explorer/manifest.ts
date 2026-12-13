import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const functionExplorerManifest: ExperienceManifest = {
  id: 'function-explorer',
  slug: 'kham-pha-ham-so',
  title: 'Khám phá Hàm số & Tham số',
  summary:
    'Nhập biểu thức hoặc chọn mẫu hàm số, kéo thanh trượt tham số a, b, c và điểm dò x để quan sát đồ thị thay đổi tức thì.',
  type: 'explore',
  level: 'school',
  topics: ['hàm số', 'đồ thị', 'tham số', 'miền xác định'],
  estimatedMinutes: 5,
  component: 'function-explorer',
  engine: ['math-engine', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Khám phá Hàm số & Tham số — Trực quan hóa đồ thị hàm số | TOAN1.COM',
    description:
      'Vẽ đồ thị hàm số an toàn theo thời gian thực, thay đổi tham số a, b, c, quan sát tiệm cận và miền xác định.',
    keywords: ['khám phá hàm số', 'đồ thị hàm số', 'tham số a b c', 'toán phổ thông'],
  },
  instructions:
    'Chọn một hàm mẫu hoặc tự nhập biểu thức chứa biến x và các tham số a, b, c (ví dụ: a*sin(b*x) + c hoặc a/(x - b) + c). Kéo điểm xanh trên đồ thị hoặc thanh trượt bên dưới.',
  accessibleDescription:
    'Hệ trục tọa độ SVG vẽ đồ thị hàm số f(x) theo biểu thức an toàn, tự động tách đoạn qua tiệm cận đứng hoặc khoảng ngoài miền xác định, kèm bảng tọa độ điểm dò.',
  requirements: ['svg'],
  grades: [8, 9, 10],
  relatedVideoIds: ['g8-vid-4', 'g9-vid-4'],
  relatedGameIds: ['g8-edu', 'g9-daily'],
};
