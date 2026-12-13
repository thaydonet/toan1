import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const trigUnitCircleLabManifest: ExperienceManifest = {
  id: 'trig-unit-circle-lab',
  slug: 'vong-tron-luong-giac-va-song-sin-cos',
  title: 'Vòng tròn lượng giác & Sóng sin/cos',
  summary:
    'Kéo góc quay α trên đường tròn đơn vị và xem đồng thời giá trị sin α, cos α, tan α vẽ thành đồ thị hình sin liên tục.',
  type: 'explore',
  level: 'school',
  topics: ['vòng tròn lượng giác', 'hàm số lượng giác', 'sóng sin cos', 'radian'],
  estimatedMinutes: 6,
  component: 'trig-unit-circle-lab',
  engine: ['react', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Vòng tròn lượng giác & Sóng sin/cos — Phòng thí nghiệm Toán 11 | TOAN1.COM',
    description:
      'Liên kết trực tiếp điểm quay trên vòng tròn lượng giác với đồ thị hàm số y = sin x và y = cos x.',
    keywords: ['vòng tròn lượng giác', 'đồ thị sin cos', 'toán 11', 'lượng giác'],
  },
  instructions:
    'Kéo thanh trượt góc α từ 0° đến 360° hoặc nhấn Tự động quay để thấy hình chiếu tung độ (sin) và hoành độ (cos) trải ra thành đồ thị sóng.',
  accessibleDescription:
    'Đường tròn lượng giác bên trái nối sang đồ thị sóng sin và cos bên phải, hiển thị độ, radian và giá trị lượng giác tại góc đang chọn.',
  requirements: ['svg'],
  grades: [11],
  relatedVideoIds: ['g11-vid-1'],
  relatedGameIds: ['g11-edu'],
};
