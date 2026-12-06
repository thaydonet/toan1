import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const logicPuzzleManifest: ExperienceManifest = {
  id: 'logic-puzzle',
  slug: 'logic-puzzle',
  title: 'Câu đố Tư duy Logic',
  summary:
    '5 câu đố suy luận logic tăng dần độ khó: quy luật dãy số, chẵn lẻ, mệnh đề, tổ hợp và tư duy đại số — phản hồi ngay, không giới hạn thời gian.',
  type: 'game',
  level: 'beginner',
  topics: ['logic', 'câu đố', 'suy luận', 'tổ hợp'],
  estimatedMinutes: 4,
  component: 'logic-puzzle',
  engine: ['game-engine', 'react'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Câu đố Tư duy Logic — Trò chơi suy luận Toán học | TOAN1.COM',
    description:
      'Thử thách 5 câu đố logic Toán học ngắn gọn với gợi ý từng bước, giải thích chi tiết và lưu điểm cục bộ.',
    keywords: ['logic puzzle', 'câu đố toán học', 'suy luận logic', 'play toan1'],
  },
  instructions:
    'Nhấn Bắt đầu chơi, chọn đáp án bằng chạm/click hoặc phím 1–4. Dùng phím H để mở gợi ý và Enter để sang câu tiếp theo.',
  accessibleDescription:
    'Trò chơi trắc nghiệm tư duy logic gồm 5 vòng, hiển thị câu hỏi, 4 lựa chọn đáp án, gợi ý, giải thích ngay sau khi chọn và bảng tổng kết điểm.',
  requirements: ['svg'],
};
