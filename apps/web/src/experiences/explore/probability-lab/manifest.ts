import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const probabilityLabManifest: ExperienceManifest = {
  id: 'probability-lab',
  slug: 'phong-thi-nghiem-xac-suat',
  title: 'Phòng thí nghiệm Xác suất',
  summary:
    'Mô phỏng tung đồng xu và xúc xắc 1, 10 hoặc 100 lần để quan sát tần suất xuất hiện hội tụ về xác suất lý thuyết.',
  type: 'explore',
  level: 'beginner',
  topics: ['xác suất', 'thống kê', 'đồng xu', 'xúc xắc'],
  estimatedMinutes: 4,
  component: 'probability-lab',
  engine: ['svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Phòng thí nghiệm Xác suất — Mô phỏng tung đồng xu & xúc xắc | TOAN1.COM',
    description:
      'Mô phỏng trực quan phép thử tung đồng xu và tung xúc xắc 6 mặt, theo dõi bảng tần suất và biểu đồ hội tụ về xác suất lý thuyết.',
    keywords: ['phòng thí nghiệm xác suất', 'tung đồng xu', 'tung xúc xắc', 'xác suất thực nghiệm'],
  },
  instructions:
    'Chọn chế độ "Đồng xu (2 mặt)" hoặc "Xúc xắc (6 mặt)", sau đó nhấn Tung 1 lần, Tung 10 lần hoặc Tung 100 lần để quan sát cột tần suất tiến dần về đường nét đứt xác suất lý thuyết.',
  accessibleDescription:
    'Biểu đồ cột SVG hiển thị tần suất phần trăm của từng mặt đồng xu hoặc xúc xắc qua các phép thử ngẫu nhiên, kèm đường chuẩn xác suất lý thuyết và lịch sử 12 lần tung gần nhất.',
  requirements: ['svg'],
  grades: [2, 3, 5, 6, 7, 12],
  relatedLessonSlugs: [
    'lop-3-bai-74-kha-nang-xay-ra-cua-mot-su-kien',
    'lop-5-bai-65-ti-so-cua-so-lan-lap-lai-mot-su-kien-so-voi-tong',
  ],
  relatedVideoIds: ['g2-vid-5', 'g6-vid-5', 'g12-vid-5'],
  relatedGameIds: ['g2-luck', 'g6-dice'],
};
