import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const conicSectionsLabManifest: ExperienceManifest = {
  id: 'conic-sections-lab',
  slug: 'ba-duong-conic-va-tieu-diem',
  title: 'Ba đường Conic & Tiêu điểm',
  summary:
    'Chuyển đổi giữa Elip, Hypebol, Parabol, thay đổi bán trục a, b và điểm P trên đường cong để quan sát tiêu điểm F₁, F₂, tâm sai e và tính chất quỹ tích.',
  type: 'explore',
  level: 'school',
  topics: ['elip', 'hypebol', 'parabol', 'ba đường conic', 'tiêu điểm'],
  estimatedMinutes: 6,
  component: 'conic-sections-lab',
  engine: ['react', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Ba đường Conic & Tiêu điểm — Phòng thí nghiệm Toán 10 | TOAN1.COM',
    description:
      'Khám phá phương trình chính tắc, tiêu điểm, tâm sai của Elip, Hypebol và Parabol trực quan.',
    keywords: ['ba đường conic', 'elip', 'hypebol', 'parabol', 'toán 10'],
  },
  instructions:
    'Chọn loại đường Conic (Elip, Hypebol hoặc Parabol), kéo thanh trượt bán trục a, b và góc tham số để di chuyển điểm P và quan sát PF₁, PF₂.',
  accessibleDescription:
    'Đồ thị SVG vẽ đường Elip, Hypebol hoặc Parabol kèm hai tiêu điểm F1, F2, điểm di động P và bảng tính khoảng cách PF1, PF2 cùng tâm sai e.',
  requirements: ['svg'],
  grades: [10],
  relatedVideoIds: ['g10-vid-4'],
  relatedGameIds: ['g10-daily'],
};
