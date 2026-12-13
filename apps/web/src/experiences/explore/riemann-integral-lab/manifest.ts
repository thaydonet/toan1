import { EXPERIENCE_SCHEMA_VERSION, type ExperienceManifest } from '@toan1/experience-sdk';

export const riemannIntegralLabManifest: ExperienceManifest = {
  id: 'riemann-integral-lab',
  slug: 'tich-phan-riemann-va-dien-tich-cong',
  title: 'Tích phân Riemann & Diện tích cong',
  summary:
    'Chia nhỏ miền dưới đường cong thành n hình chữ nhật hoặc hình thang để thấy tổng Riemann hội tụ về tích phân xác định và thể tích khối tròn xoay.',
  type: 'explore',
  level: 'school',
  topics: ['nguyên hàm', 'tích phân', 'tổng riemann', 'thể tích tròn xoay'],
  estimatedMinutes: 6,
  component: 'riemann-integral-lab',
  engine: ['react', 'svg'],
  thumbnail: '/favicon.svg',
  featured: true,
  status: 'published',
  schemaVersion: EXPERIENCE_SCHEMA_VERSION,
  seo: {
    title: 'Tích phân Riemann & Thể tích tròn xoay — Phòng thí nghiệm Toán 12 | TOAN1.COM',
    description:
      'Trực quan hóa ý nghĩa hình học của tích phân xác định qua tổng Riemann và công thức thể tích tròn xoay.',
    keywords: ['tích phân riemann', 'diện tích hình phẳng', 'thể tích tròn xoay', 'toán 12'],
  },
  instructions:
    'Chọn hàm số f(x), phương pháp xấp xỉ (Trái, Phải, Trung điểm, Hình thang) và tăng dần số hình chữ nhật n để xem sai số giảm về 0.',
  accessibleDescription:
    'Đồ thị đường cong y = f(x) với các hình chữ nhật Riemann tô màu bên dưới, bảng đối chiếu tổng xấp xỉ, tích phân chính xác và thể tích tròn xoay.',
  requirements: ['svg'],
  grades: [12],
  relatedVideoIds: ['g12-vid-3'],
  relatedGameIds: ['g12-daily'],
};
