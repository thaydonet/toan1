import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const anglesTrianglesLabManifest: ExperienceManifest = {
  id: 'angles-triangles-lab',
  slug: 'goc-song-song-va-tam-giac-bang-nhau',
  title: 'Góc song song & Tam giác bằng nhau',
  summary:
    'Kéo góc cắt tuyến qua hai đường thẳng song song để quan sát cặp góc so le trong, đồng vị và thử dựng tam giác theo 3 trường hợp c-c-c, c-g-c, g-c-g.',
  type: 'explore',
  level: 'school',
  topics: ['góc song song', 'tiên đề euclid', 'tam giác bằng nhau', 'bất đẳng thức tam giác'],
  estimatedMinutes: 6,
  component: 'angles-triangles-lab',
  engine: ['react', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Góc song song & Tam giác bằng nhau — Phòng thí nghiệm Toán 7 | TOAN1.COM',
    description:
      'Khám phá góc so le trong, góc đồng vị, tổng 3 góc tam giác 180° và 3 trường hợp bằng nhau của tam giác.',
    keywords: ['góc song song', 'tam giác bằng nhau', 'toán 7', 'phòng thí nghiệm hình học'],
  },
  instructions:
    'Kéo thanh trượt góc cắt tuyến để xem các cặp góc bằng nhau và bù nhau. Chuyển sang thẻ Tam giác để kiểm tra bất đẳng thức tam giác và dựng hình theo c-c-c, c-g-c, g-c-g.',
  accessibleDescription:
    'Hình vẽ SVG gồm hai đường thẳng song song cắt bởi đường thẳng thứ ba kèm số đo góc cập nhật trực tiếp và mô hình tam giác kiểm tra điều kiện dựng hình.',
  requirements: ['svg'],
  grades: [7],
  relatedVideoIds: ['g7-vid-2', 'g7-vid-3'],
  relatedGameIds: ['g7-edu'],
};
