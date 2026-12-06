import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const numberBalanceManifest: ExperienceManifest = {
  id: 'number-balance-fixture',
  slug: 'number-balance-fixture',
  title: 'Number Balance Fixture',
  summary:
    'Trải nghiệm mẫu Play SDK: cân bằng hai vế phương trình tuyến tính bằng các bước cộng trừ trực quan.',
  type: 'game',
  level: 'beginner',
  topics: ['đại số', 'phương trình', 'logic'],
  estimatedMinutes: 3,
  component: 'number-balance-fixture',
  engine: ['svg', 'react'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Number Balance Fixture — Play | TOAN1.COM',
    description:
      'Thử thách cân bằng hai vế phương trình x + a = b để tìm ẩn số x nhanh và chính xác.',
    keywords: ['number balance', 'giải phương trình', 'play toan1'],
  },
  instructions:
    'Chọn giá trị x phù hợp hoặc nhấn các nút điều chỉnh ±1, ±2 sao cho vế trái bằng đúng vế phải của phương trình.',
  accessibleDescription:
    'Cán cân SVG hiển thị độ nghiêng giữa vế trái và vế phải theo giá trị x hiện tại, kèm bộ nút tăng giảm và phản hồi trạng thái cân bằng.',
  requirements: ['svg'],
};
