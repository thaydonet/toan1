import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const harmonicWaveManifest: ExperienceManifest = {
  id: 'harmonic-wave-fixture',
  slug: 'harmonic-wave-fixture',
  title: 'Harmonic Wave Fixture',
  summary:
    'Trải nghiệm mẫu Explore SDK: thay đổi biên độ và tần số để quan sát hai sóng giao thoa theo thời gian thực.',
  type: 'explore',
  level: 'school',
  topics: ['hàm số', 'lượng giác', 'giao thoa'],
  estimatedMinutes: 3,
  component: 'harmonic-wave-fixture',
  engine: ['svg', 'react'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Harmonic Wave Fixture — Explore | TOAN1.COM',
    description:
      'Khám phá sóng điều hòa f(x) = a·sin(b·x) và tổng hợp sóng bằng mô hình SVG tương tác.',
    keywords: ['harmonic wave', 'đồ thị hàm sin', 'explore toan1'],
  },
  instructions:
    'Kéo hai thanh trượt Biên độ (a) và Tần số (b) để quan sát sự thay đổi của sóng chính (xanh lam) và sóng tổng hợp f(x) + 0.5·sin(2x) (tím).',
  accessibleDescription:
    'Mặt phẳng tọa độ SVG hiển thị đường cong f(x) = a·sin(b·x) và sóng tổng hợp kèm thông số biên độ, tần số và cực đại tức thời.',
  requirements: ['svg'],
};
