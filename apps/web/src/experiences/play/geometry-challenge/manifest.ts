import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const geometryChallengeManifest: ExperienceManifest = {
  id: 'geometry-challenge',
  slug: 'geometry-challenge',
  title: 'Thử thách Hình học 2D',
  summary:
    'Trò chơi tọa độ 2D chạy trên Phaser: tìm trung điểm, đỉnh hình chữ nhật, phép đối xứng, tam giác vuông cân và khoảng cách Pytago.',
  type: 'game',
  level: 'school',
  topics: ['hình học', 'tọa độ', 'phaser', 'pytago'],
  estimatedMinutes: 5,
  component: 'geometry-challenge',
  engine: ['game-engine', 'phaser'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Thử thách Hình học 2D — Trò chơi tọa độ | TOAN1.COM',
    description:
      'Thử thách 5 màn hình học tọa độ 2D trên canvas Phaser: chạm lưới hoặc dùng phím mũi tên để đặt điểm chính xác.',
    keywords: ['geometry challenge', 'game hình học 2d', 'phaser toán', 'tọa độ'],
  },
  instructions:
    'Chạm trực tiếp vào lưới tọa độ trên màn hình Phaser (hoặc dùng phím Mũi tên / nút điều hướng bên dưới) để đặt con trỏ tới điểm đáp án, rồi nhấn Xác nhận (Enter).',
  accessibleDescription:
    'Sân chơi tọa độ 2D Phaser gồm lưới x từ -5 đến 5 và y từ -4 đến 4, hiển thị các điểm mốc, con trỏ chọn điểm, bảng tọa độ hiện tại và nút điều hướng cảm ứng.',
  requirements: ['canvas2d'],
};
