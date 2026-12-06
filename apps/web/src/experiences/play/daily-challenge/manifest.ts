import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const dailyChallengeManifest: ExperienceManifest = {
  id: 'daily-challenge',
  slug: 'daily-challenge',
  title: 'Thử thách Toán mỗi ngày',
  summary:
    'Nhiệm vụ Toán học mỗi ngày gồm 3 câu hỏi chọn lọc theo lịch UTC, có gợi ý, giải thích và lưu kết quả trên thiết bị.',
  type: 'game',
  level: 'school',
  topics: ['daily quest', 'đạo hàm', 'vector', 'xác suất'],
  estimatedMinutes: 3,
  component: 'daily-challenge',
  engine: ['game-engine', 'react'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Thử thách Toán mỗi ngày — Nhiệm vụ tư duy | TOAN1.COM',
    description:
      'Hoàn thành 3 câu hỏi Toán học chọn lọc mỗi ngày với phản hồi tức thì, không cần đăng nhập.',
    keywords: ['daily math quest', 'thử thách toán mỗi ngày', 'play toan1'],
  },
  instructions:
    'Nhấn Bắt đầu Daily Quest và trả lời 3 câu hỏi trong ngày bằng chạm/click hoặc phím 1–4.',
  accessibleDescription:
    'Chuỗi 3 câu hỏi trắc nghiệm mỗi ngày với thanh tiến trình vòng chơi, gợi ý, giải thích tức thì và tổng kết điểm.',
  requirements: ['svg'],
};
