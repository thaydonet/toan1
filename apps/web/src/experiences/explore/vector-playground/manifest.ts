import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const vectorPlaygroundManifest: ExperienceManifest = {
  id: 'vector-playground',
  slug: 'vector-playground',
  title: 'Sân chơi Vector 2D',
  summary:
    'Kéo trực tiếp hai vector u và v trên mặt phẳng tọa độ để quan sát phép cộng hình bình hành, phép trừ, tích vô hướng và góc giữa hai vector.',
  type: 'explore',
  level: 'beginner',
  topics: ['vector', 'hình học', 'tọa độ', 'tích vô hướng'],
  estimatedMinutes: 4,
  component: 'vector-playground',
  engine: ['math-engine', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Sân chơi Vector 2D — Tương tác mặt phẳng tọa độ | TOAN1.COM',
    description:
      'Kéo hai vector u và v trên mặt phẳng 2D để khám phá quy tắc hình bình hành, hiệu vector, độ dài và tích vô hướng.',
    keywords: ['vector playground', 'cộng trừ vector', 'tích vô hướng', 'hình học 10'],
  },
  instructions:
    'Kéo trực tiếp hai đầu mũi tên màu xanh dương (u) và màu tím (v) hoặc chỉnh thanh trượt bên dưới. Chọn chế độ u + v để xem quy tắc hình bình hành.',
  accessibleDescription:
    'Mặt phẳng tọa độ SVG biểu diễn hai vector xuất phát từ gốc O là u và v, kèm vector tổng u + v hoặc hiệu u - v, bảng độ dài, tích vô hướng và góc giữa hai vector.',
  requirements: ['svg'],
};
