import type { ComputeResult } from './types';

export interface MathTopicMeta {
  topic: string;
  label: string;
  grade: number;
  practiceUrl: string;
  forumGrade: string;
}

/**
 * Phân loại bài toán để gợi ý đúng chuyên mục luyện tập & lớp tương ứng trên TOAN1.COM.
 */
export function classifyMathTopic(query: string, result?: ComputeResult): MathTopicMeta {
  const q = `${query} ${result?.interpretedAs ?? ''} ${result?.detail ?? ''}`.toLowerCase();

  if (/khảo sát|kshs|tiệm cận|đơn điệu|cực trị|gtln|gtnn|đồ thị|graph|plot/.test(q)) {
    return {
      topic: 'kshs',
      label: 'Khảo sát hàm số (Lớp 12)',
      grade: 12,
      practiceUrl: '/hoc-toan/lop-12/',
      forumGrade: 'Lớp 12',
    };
  }
  if (/nguyên hàm|tích phân|integrate/.test(q)) {
    return {
      topic: 'integral',
      label: 'Nguyên hàm & Tích phân (Lớp 12)',
      grade: 12,
      practiceUrl: '/hoc-toan/lop-12/',
      forumGrade: 'Lớp 12',
    };
  }
  if (
    /oxyz|cross\s*\(|không gian/.test(q) ||
    (result?.visual?.kind === 'geometry' && result.visual.dim === 3)
  ) {
    return {
      topic: 'oxyz',
      label: 'Hình học Oxyz (Lớp 12)',
      grade: 12,
      practiceUrl: '/hoc-toan/lop-12/',
      forumGrade: 'Lớp 12',
    };
  }
  if (/bayes|điều kiện\s*\(|toàn phần\s*\(|ghép nhóm/.test(q)) {
    return {
      topic: 'stats12',
      label: 'Xác suất & Thống kê (Lớp 12)',
      grade: 12,
      practiceUrl: '/hoc-toan/lop-12/',
      forumGrade: 'Lớp 12',
    };
  }
  if (/đạo hàm|derivative|giới hạn|\blim\b|cấp số|tổng\s+/.test(q)) {
    return {
      topic: 'calculus11',
      label: 'Giải tích & Dãy số (Lớp 11)',
      grade: 11,
      practiceUrl: '/hoc-toan/lop-11/',
      forumGrade: 'Lớp 11',
    };
  }
  if (/vecto|vector|trung điểm|trọng tâm|dot\s*\(|distance\s*\(|angle\s*\(|góc giữa/.test(q)) {
    return {
      topic: 'oxy',
      label: 'Vectơ & Tọa độ Oxy (Lớp 10)',
      grade: 10,
      practiceUrl: '/hoc-toan/lop-10/',
      forumGrade: 'Lớp 10',
    };
  }
  if (/hoán vị|chỉnh hợp|tổ hợp|xác suất|thống kê|mean|median|variance|std/.test(q)) {
    return {
      topic: 'combo10',
      label: 'Tổ hợp & Xác suất (Lớp 10)',
      grade: 10,
      practiceUrl: '/hoc-toan/lop-10/',
      forumGrade: 'Lớp 10',
    };
  }
  if (/hệ\s+|solve\s*\(|bất phương trình|bpt|phương trình|khai triển|phân tích|rút gọn/.test(q)) {
    return {
      topic: 'algebra9',
      label: 'Đại số & Phương trình (Lớp 9)',
      grade: 9,
      practiceUrl: '/hoc-toan/lop-9/',
      forumGrade: 'Lớp 9',
    };
  }
  return {
    topic: 'general',
    label: 'Luyện tập Toán',
    grade: 9,
    practiceUrl: '/hoc-toan/',
    forumGrade: 'Chung',
  };
}

/**
 * Tạo liên kết chia sẻ bài toán dạng `/giai-toan/?q=...` (kèm `&mode=steps` nếu đang xem từng bước).
 */
export function buildShareUrl(
  query: string,
  opts: { origin?: string; stepsFirst?: boolean } = {},
): string {
  const sp = new URLSearchParams();
  sp.set('q', query.trim());
  if (opts.stepsFirst) {
    sp.set('mode', 'steps');
  }
  const path = `/giai-toan/?${sp.toString()}`;
  const origin = opts.origin?.replace(/\/+$/, '');
  return origin ? `${origin}${path}` : path;
}

/**
 * Tạo liên kết mở khung đăng câu hỏi trên diễn đàn `/thao-luan/` điền sẵn đề, đáp án và link Giải Toán.
 */
export function buildForumAskUrl(query: string, result: ComputeResult, origin?: string): string {
  const meta = classifyMathTopic(query, result);
  const shareUrl = buildShareUrl(query, { origin });
  const title = `Hỏi cách giải: ${query.trim()}`.slice(0, 140);
  const answerLine = result.latex ? `$$${result.latex}$$` : result.value;
  const body = [
    `Em đang giải bài toán: \`${query.trim()}\``,
    '',
    `Kết quả từ Máy tính Super:`,
    answerLine,
    '',
    `Link bài giải: ${shareUrl}`,
    '',
    `Nhờ thầy cô và các bạn giải thích thêm giúp em ạ!`,
  ]
    .join('\n')
    .slice(0, 1900);

  const sp = new URLSearchParams();
  sp.set('compose', '1');
  sp.set('type', 'question');
  sp.set('grade', meta.forumGrade);
  sp.set('prefillTitle', title);
  sp.set('prefillBody', body);
  return `/thao-luan/?${sp.toString()}`;
}
