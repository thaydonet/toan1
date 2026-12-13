import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const identitiesThalesLabManifest: ExperienceManifest = {
  id: 'identities-thales-lab',
  slug: 'hang-dang-thuc-va-dinh-li-thales',
  title: 'Hằng đẳng thức bằng Diện tích & Định lí Thales',
  summary:
    'Nhìn thấy (a+b)², (a−b)², a²−b² qua mảnh ghép diện tích hình vuông và kéo đường thẳng song song trong tam giác để kiểm chứng Định lí Thales.',
  type: 'explore',
  level: 'school',
  topics: ['hằng đẳng thức', 'định lí thales', 'tam giác đồng dạng', 'diện tích'],
  estimatedMinutes: 6,
  component: 'identities-thales-lab',
  engine: ['react', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Hằng đẳng thức bằng Diện tích & Định lí Thales — Toán 8 | TOAN1.COM',
    description:
      'Trực quan hóa 7 hằng đẳng thức đáng nhớ bằng diện tích và khám phá tỉ số đoạn thẳng trong Định lí Thales.',
    keywords: ['hằng đẳng thức đáng nhớ', 'định lí thales', 'toán 8', 'tam giác đồng dạng'],
  },
  instructions:
    'Kéo thanh trượt a, b để thấy các mảnh diện tích hợp thành hằng đẳng thức. Chuyển sang thẻ Thales và kéo tỉ lệ t để thấy AD/AB = AE/AC = DE/BC luôn bằng nhau.',
  accessibleDescription:
    'Hình vuông chia mảnh màu cho (a+b)² và a²−b², cùng tam giác ABC có đoạn DE song song đáy BC hiển thị bảng tỉ số Định lí Thales.',
  requirements: ['svg'],
  grades: [8],
  relatedVideoIds: ['g8-vid-1', 'g8-vid-3'],
  relatedGameIds: ['g8-edu'],
};
