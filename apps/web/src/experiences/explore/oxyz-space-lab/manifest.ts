import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const oxyzSpaceLabManifest: ExperienceManifest = {
  id: 'oxyz-space-lab',
  slug: 'khong-gian-3d-oxyz',
  title: 'Không gian 3D Oxyz',
  summary:
    'Xoay góc nhìn 3D hệ trục tọa độ Oxyz để quan sát vectơ u, v, tích có hướng u × v, mặt cầu tâm I bán kính R và khoảng cách từ điểm M đến mặt phẳng (P).',
  type: 'explore',
  level: 'school',
  topics: ['tọa độ oxyz', 'vectơ không gian', 'tích có hướng', 'mặt cầu', 'mặt phẳng'],
  estimatedMinutes: 6,
  component: 'oxyz-space-lab',
  engine: ['react', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Không gian 3D Oxyz — Phòng thí nghiệm Toán 12 | TOAN1.COM',
    description:
      'Trực quan hóa hệ trục Oxyz, phép toán vectơ không gian, tích có hướng và khoảng cách từ điểm đến mặt phẳng.',
    keywords: ['không gian oxyz', 'tọa độ không gian', 'tích có hướng', 'toán 12'],
  },
  instructions:
    'Kéo thanh trượt Góc xoay (Yaw / Pitch) để quan sát hình không gian 3D Oxyz từ nhiều hướng, chỉnh tọa độ u, v và điểm M để cập nhật tích có hướng và khoảng cách.',
  accessibleDescription:
    'Hệ trục không gian Oxyz chiếu 3D lên SVG với ba trục Ox, Oy, Oz, hai vectơ u, v, vectơ pháp tuyến u × v và mặt phẳng tham chiếu.',
  requirements: ['svg'],
  grades: [12],
  relatedVideoIds: ['g12-vid-4'],
  relatedGameIds: ['g12-oxyz'],
};
