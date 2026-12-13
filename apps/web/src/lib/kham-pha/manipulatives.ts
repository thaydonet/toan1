import type { LessonManipulativeSpec } from '../hoc-toan/service';

export interface GradeManipulativeEntry {
  grade: number;
  chapterTitle: string;
  spec: LessonManipulativeSpec;
}

export const GRADE_MANIPULATIVES: readonly GradeManipulativeEntry[] = [
  {
    grade: 1,
    chapterTitle: 'Số và phép tính',
    spec: {
      id: 'counting-board',
      title: 'Khung 10 ô đếm & tách gộp số',
      prompt: 'Chạm vào từng ô tròn để đếm số lượng từ 0 đến 10 và tìm các cặp cộng bằng 10.',
      initialConfig: { count: 6, max: 10 },
      tasks: ['Biểu diễn số 6 trên khung 10 ô', 'Thêm chấm để đủ 10'],
    },
  },
  {
    grade: 1,
    chapterTitle: 'Số và phép tính',
    spec: {
      id: 'number-line',
      title: 'Tia số nhảy bước (0–20)',
      prompt: 'Kéo điểm đánh dấu trên tia số để quan sát cộng (tiến phải) và trừ (lùi trái).',
      initialConfig: { min: 0, max: 20, value: 8 },
      tasks: ['Nhảy từ 5 tiến thêm 4 bước'],
    },
  },
  {
    grade: 1,
    chapterTitle: 'Số và phép tính',
    spec: {
      id: 'base-ten-blocks',
      title: 'Bó chục & que tính (Khối 10)',
      prompt: 'Ghép 10 đơn vị thành 1 thanh chục để hiểu cấu tạo số có hai chữ số.',
      initialConfig: { value: 24, maxTens: 9, maxOnes: 9 },
      tasks: ['Tạo số 24 gồm 2 chục và 4 đơn vị'],
    },
  },
  {
    grade: 1,
    chapterTitle: 'Hình học & Đo lường',
    spec: {
      id: 'clock-calendar',
      title: 'Đồng hồ giờ đúng',
      prompt: 'Xoay kim giờ và kim phút để đọc giờ đúng trên đồng hồ mặt tròn.',
      initialConfig: { hour: 8, minute: 0 },
      tasks: ['Đặt đồng hồ chỉ 8 giờ đúng'],
    },
  },
  {
    grade: 2,
    chapterTitle: 'Cộng trừ qua 10',
    spec: {
      id: 'counting-board',
      title: 'Hai khung 10 ô (Cộng qua 10)',
      prompt: 'Tách số thứ hai để lấp đầy khung 10 đầu tiên trước khi cộng phần còn lại.',
      initialConfig: { count: 13, max: 20 },
      tasks: ['Thử tách 8 + 5 thành 8 + 2 + 3'],
    },
  },
  {
    grade: 2,
    chapterTitle: 'Cộng trừ qua 10',
    spec: {
      id: 'vertical-arithmetic',
      title: 'Đặt tính thẳng cột có nhớ',
      prompt: 'Nhập hai số và quan sát quy tắc thẳng cột hàng đơn vị – hàng chục khi nhớ 1.',
      initialConfig: { a: 48, b: 27, op: '+' },
      tasks: ['Tính 48 + 27 theo từng cột'],
    },
  },
  {
    grade: 2,
    chapterTitle: 'Phép nhân & Chia',
    spec: {
      id: 'multiplication-array',
      title: 'Lưới chấm tròn phép nhân a × b',
      prompt: 'Thay đổi số hàng và số cột để nhìn thấy phép nhân là phép cộng các nhóm bằng nhau.',
      initialConfig: { rows: 2, cols: 5 },
      tasks: ['Tạo lưới 2 hàng × 5 cột = 10'],
    },
  },
  {
    grade: 2,
    chapterTitle: 'Đo lường & Thời gian',
    spec: {
      id: 'measurement-scale',
      title: 'Cân thăng bằng & Ca lít đo lường',
      prompt: 'Đổi đơn vị độ dài, khối lượng (kg) và dung tích (lít) trực quan.',
      initialConfig: { mode: 'mass', value: 5, unit: 'kg' },
      tasks: ['Quan sát 5 kg trên thang đo'],
    },
  },
  {
    grade: 3,
    chapterTitle: 'Bảng cửu chương & Chia có dư',
    spec: {
      id: 'multiplication-array',
      title: 'Bảng lưới Cửu chương 3–9',
      prompt: 'Khám phá tính chất giao hoán a × b = b × a trên lưới chấm tròn.',
      initialConfig: { rows: 6, cols: 7 },
      tasks: ['So sánh 6 × 7 và 7 × 6'],
    },
  },
  {
    grade: 3,
    chapterTitle: 'Chu vi, Diện tích & Số La Mã',
    spec: {
      id: 'geometry-area',
      title: 'Lưới ô vuông Chu vi & Diện tích',
      prompt: 'Phân biệt độ dài đường viền (Chu vi) và số ô vuông phủ kín bên trong (Diện tích).',
      initialConfig: { width: 5, height: 3, unit: 'cm' },
      tasks: ['Đo chu vi và diện tích hình chữ nhật 5 × 3'],
    },
  },
  {
    grade: 3,
    chapterTitle: 'Chu vi, Diện tích & Số La Mã',
    spec: {
      id: 'roman-numeral',
      title: 'Bảng ghép Số La Mã I – XX',
      prompt: 'Thử nghiệm nguyên tắc cộng và trừ của chữ số La Mã I, V, X.',
      initialConfig: { value: 14 },
      tasks: ['Ghép số 14 = XIV và 9 = IX'],
    },
  },
  {
    grade: 4,
    chapterTitle: 'Phân số',
    spec: {
      id: 'fraction-visualizer',
      title: 'Băng giấy & Hình tròn Phân số',
      prompt: 'Chỉnh tử số, mẫu số để thấy hai phân số bằng nhau và cách quy đồng mẫu số.',
      initialConfig: {
        mode: 'compare',
        numerator: 1,
        denominator: 2,
        numerator2: 2,
        denominator2: 4,
      },
      tasks: ['Kiểm chứng 1/2 = 2/4'],
    },
  },
  {
    grade: 4,
    chapterTitle: 'Góc & Đường thẳng',
    spec: {
      id: 'angle-lines',
      title: 'Thước đo góc & Đường song song',
      prompt:
        'Xoay hai tia để nhận biết góc nhọn (< 90°), góc vuông (90°), góc tù (> 90°) và góc bẹt (180°).',
      initialConfig: { angle: 60 },
      tasks: ['Tạo góc nhọn 60° và góc tù 120°'],
    },
  },
  {
    grade: 4,
    chapterTitle: 'Thống kê & Số lớn',
    spec: {
      id: 'motion-chart',
      title: 'Biểu đồ cột số liệu thực tế',
      prompt: 'Chỉnh giá trị các cột để đọc biểu đồ và tính trung bình cộng.',
      initialConfig: { mode: 'chart', values: [12, 18, 15, 23] },
      tasks: ['Tìm cột cao nhất và tính trung bình cộng'],
    },
  },
  {
    grade: 5,
    chapterTitle: 'Số thập phân & Phần trăm',
    spec: {
      id: 'number-line',
      title: 'Tia số Thập phân (0,1 → 0,01)',
      prompt: 'Phóng đại đoạn thẳng đơn vị thành 10 phần bằng nhau để định vị số thập phân.',
      initialConfig: { min: 0, max: 10, value: 3.5, step: 0.1 },
      tasks: ['Đặt điểm tại 3,5 và 7,2'],
    },
  },
  {
    grade: 5,
    chapterTitle: 'Thể tích & Hình khối 3D',
    spec: {
      id: 'solid-3d-net',
      title: 'Mở Net 3D & Xếp khối 1 cm³',
      prompt: 'Mở tung 6 mặt hình hộp chữ nhật để hiểu công thức diện tích toàn phần và thể tích.',
      initialConfig: { mode: 'net', length: 4, width: 3, height: 2 },
      tasks: ['Kéo thanh mở hình khai triển 6 mặt'],
    },
  },
  {
    grade: 5,
    chapterTitle: 'Chuyển động đều',
    spec: {
      id: 'motion-chart',
      title: 'Mô phỏng Chuyển động đều (s = v × t)',
      prompt: 'Điều chỉnh vận tốc v và thời gian t để quan sát quãng đường s và điểm gặp nhau.',
      initialConfig: { mode: 'motion', speedA: 40, speedB: 60, distance: 200 },
      tasks: ['Tìm thời gian hai xe gặp nhau khi đi ngược chiều'],
    },
  },
  {
    grade: 7,
    chapterTitle: 'Số hữu tỉ & Hình khối',
    spec: {
      id: 'solid-3d-net',
      title: 'Khai triển Hình hộp & Hình lăng trụ đứng',
      prompt: 'Quan sát diện tích xung quanh và thể tích các hình khối lăng trụ thực tiễn.',
      initialConfig: { mode: 'net', length: 5, width: 3, height: 4 },
      tasks: ['Tính diện tích xung quanh hình hộp 5 × 3 × 4'],
    },
  },
];

export function getGradeManipulatives(grade: number): readonly GradeManipulativeEntry[] {
  return GRADE_MANIPULATIVES.filter((entry) => entry.grade === grade);
}
