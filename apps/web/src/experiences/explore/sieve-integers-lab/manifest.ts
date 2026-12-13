import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const sieveIntegersLabManifest: ExperienceManifest = {
  id: 'sieve-integers-lab',
  slug: 'sang-eratosthenes-va-truc-so-nguyen',
  title: 'Sàng Eratosthenes & Trục số nguyên',
  summary:
    'Tương tác lọc 25 số nguyên tố đầu tiên bằng Sàng Eratosthenes 1–100 và thực hành cộng, trừ, nhân số nguyên âm trên trục số trực quan.',
  type: 'explore',
  level: 'school',
  topics: ['số nguyên tố', 'sàng eratosthenes', 'số nguyên', 'trục số'],
  estimatedMinutes: 5,
  component: 'sieve-integers-lab',
  engine: ['react', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Sàng Eratosthenes & Trục số nguyên — Phòng thí nghiệm Toán 6 | TOAN1.COM',
    description:
      'Khám phá Sàng Eratosthenes 1–100 tìm số nguyên tố và quan sát phép cộng, trừ, nhân số nguyên trên trục số trực quan.',
    keywords: ['sàng eratosthenes', 'số nguyên tố', 'trục số nguyên', 'toán 6'],
  },
  instructions:
    'Ở thẻ Sàng Eratosthenes, bấm từng số nguyên tố (2, 3, 5, 7) để gạch bội của nó hoặc chọn Lọc toàn bộ. Ở thẻ Trục số nguyên, chọn hai số nguyên a, b và phép tính (+, −, ×) để xem bước nhảy trên trục số.',
  accessibleDescription:
    'Bảng số từ 1 đến 100 tô màu phân biệt số nguyên tố và hợp số theo từng bước sàng Eratosthenes, cùng trục số nguyên từ -20 đến 20 minh họa phép tính số âm và số dương.',
  requirements: ['svg'],
  grades: [6],
  relatedVideoIds: ['g6-vid-1', 'g6-vid-2'],
  relatedGameIds: ['g6-logic'],
};
