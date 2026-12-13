import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const circleParabolaLabManifest: ExperienceManifest = {
  id: 'circle-parabola-lab',
  slug: 'duong-tron-va-parabol',
  title: 'Đường tròn, Góc nội tiếp & Parabol',
  summary:
    'Kéo điểm trên đường tròn để kiểm chứng góc nội tiếp bằng nửa góc ở tâm và chỉnh hệ số a, b, c của Parabol y = ax² + bx + c cùng biệt thức Δ.',
  type: 'explore',
  level: 'school',
  topics: ['đường tròn', 'góc nội tiếp', 'parabol', 'phương trình bậc hai'],
  estimatedMinutes: 6,
  component: 'circle-parabola-lab',
  engine: ['react', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Đường tròn, Góc nội tiếp & Parabol — Phòng thí nghiệm Toán 9 | TOAN1.COM',
    description:
      'Trực quan hóa định lí góc nội tiếp bằng nửa góc ở tâm và đồ thị Parabol, biệt thức Delta, hệ thức Vi-ét.',
    keywords: ['góc nội tiếp', 'góc ở tâm', 'parabol', 'toán 9'],
  },
  instructions:
    'Chỉnh góc ở tâm AOB và vị trí điểm C trên đường tròn để thấy góc ACB luôn bằng 1/2 góc AOB. Chuyển thẻ Parabol để thay đổi hệ số a, b, c.',
  accessibleDescription:
    'Đường tròn tâm O có dây cung AB và điểm C chuyển động kèm số đo góc, cùng hệ trục vẽ đồ thị Parabol và nghiệm phương trình bậc hai.',
  requirements: ['svg'],
  grades: [9],
  relatedVideoIds: ['g9-vid-2', 'g9-vid-4'],
  relatedGameIds: ['g9-daily'],
};
