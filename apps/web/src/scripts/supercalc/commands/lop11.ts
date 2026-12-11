import type { SlashCategory } from './types';

export const LOP11_COMMANDS: SlashCategory[] = [
  {
    id: 't11',
    alias: [
      't11',
      'lop11',
      'luonggiac',
      'luong-giac',
      'trig',
      'dayso',
      'gioihan',
      'lim',
      'dao-ham',
    ],
    label: 'Toán 11 — Lượng giác · Dãy số · Giới hạn & Đạo hàm',
    commands: [
      { cmd: 'sin(30 deg)', desc: 'sin 30°' },
      { cmd: 'cos(pi/3)', desc: 'cos π/3' },
      { cmd: 'tan(45 deg)', desc: 'tan 45°' },
      { cmd: 'asin(0.5)', desc: 'arcsin (rad)' },
      { cmd: '30 độ ra rad', desc: 'Đổi độ sang radian: 30° = π/6 rad' },
      { cmd: 'pi/6 rad ra độ', desc: 'Đổi radian sang độ: π/6 rad = 30°' },
      { cmd: 'cấp số cộng u1=3 d=5 k=10', desc: 'Số hạng thứ k: u₁₀ = u₁ + 9d' },
      { cmd: 'cấp số nhân u1=3 q=2 k=8', desc: 'Số hạng thứ k: u₈ = u₁·q⁷' },
      { cmd: 'tổng k^2 từ k=1 đến 10', desc: 'Tổng chuỗi Σ' },
      { cmd: 'lim sin(x)/x khi x->0', desc: 'Giới hạn hàm số' },
      { cmd: 'lim (2x+1)/(x-3) khi x->vô cực', desc: 'Lim tại vô cực' },
      { cmd: 'đạo hàm x^3 - 3x + 1 tại 2', desc: 'Đạo hàm tại điểm' },
      { cmd: 'derivative(sin(x)*x, x)', desc: 'Đạo hàm Derivative(f,x)' },
    ],
  },
  {
    id: 't11tk',
    alias: ['t11tk', 'ghepnhom', 'thongkeghepnhom', 'thongke', 'nhom'],
    label: 'Toán 11 & 12 — Thống kê: Mẫu số liệu ghép nhóm',
    commands: [
      {
        cmd: 'thống kê ghép nhóm từ 10 khoảng cách 5 số khoảng 5 tần số 2 4 6 8 5',
        desc: 'Bảng nhóm + n, x̄, S², S, Q1–Q3, ΔQ, Me, Mo',
      },
      {
        cmd: 'tứ phân vị ghép nhóm từ 10 khoảng cách 5 số khoảng 5 tần số 2 4 6 8 5',
        desc: 'Tứ phân vị Q1, Q2, Q3 và khoảng tứ phân vị ΔQ',
      },
      {
        cmd: 'trung bình ghép nhóm từ 10 khoảng cách 5 số khoảng 5 tần số 2 4 6 8 5',
        desc: 'Chỉ trung bình ghép nhóm',
      },
      {
        cmd: 'trung vị ghép nhóm (2;4) (4;6) (6;8) (8;10)',
        desc: 'Trung vị ghép nhóm (công thức nội suy)',
      },
      { cmd: 'phương sai ghép nhóm (2;4) (4;6) tần số 5 3', desc: 'Phương sai S² có bảng tần số' },
      {
        cmd: 'độ lệch chuẩn ghép nhóm (2;4) (4;6) tần số 5 3',
        desc: 'Độ lệch chuẩn S có bảng tần số',
      },
    ],
  },
];
