import type { SlashCategory } from './types';

export const LOP10_COMMANDS: SlashCategory[] = [
  {
    id: 't10hs',
    alias: ['t10hs', 't10', 'lop10', 'hamso', 'dothi', 'vecto', 'oxy'],
    label: 'Toán 10 — Hàm số & Đồ thị · Vectơ Oxy',
    commands: [
      { cmd: 'tính x^2+1 tại x=2', desc: 'Tính giá trị f(x₀)' },
      { cmd: 'lập bảng x^2-x-2 từ 1 đến 20 bước 1', desc: 'Bảng giá trị hàm số' },
      { cmd: 'A(1,2) + B(3,4)', desc: 'Cộng vectơ / điểm 2D' },
      { cmd: 'vecto A(1,2), B(3,4)', desc: 'Vectơ AB = B − A' },
      { cmd: 'dot(a(1,2), b(3,4))', desc: 'Tích vô hướng a·b' },
      { cmd: 'góc giữa a(1,2) và b(3,4)', desc: 'Góc giữa 2 vectơ (độ)' },
      { cmd: 'norm(w(1,2))', desc: 'Độ dài vectơ |v|' },
      { cmd: 'distance(A(1,2), B(4,6))', desc: 'Khoảng cách AB' },
      { cmd: 'trung điểm A(1,2), B(3,4)', desc: 'Trung điểm đoạn AB' },
      { cmd: 'trọng tâm A(1,2), B(3,4), C(5,6)', desc: 'Trọng tâm tam giác' },
    ],
  },
  {
    id: 't10xs',
    alias: ['t10xs', 'thongke', 'thong-ke', 'stat', 'xacsuat', 'tohop', 'prob'],
    label: 'Toán 10 — Thống kê · Tổ hợp & Xác suất',
    commands: [
      {
        cmd: 'thống kê 2 3 4 tần số 2 4 6',
        desc: 'Báo cáo đầy đủ: x̄, Me, Q1–Q3, mốt, s, R, ΔQ, giá trị bất thường',
      },
      { cmd: 'trung bình 1; 2; 3; 4; 6', desc: 'Giá trị trung bình' },
      { cmd: 'trung vị 1; 2; 3; 4; 6', desc: 'Trung vị' },
      { cmd: 'phương sai 1; 2; 3; 4', desc: 'Phương sai S²' },
      { cmd: 'độ lệch chuẩn 1; 2; 3; 4', desc: 'Độ lệch chuẩn S' },
      { cmd: 'C(5;2)', desc: 'Tổ hợp chập k của n' },
      { cmd: 'P(5;2)', desc: 'Chỉnh hợp chập k của n' },
      { cmd: 'hoán vị 5', desc: 'Hoán vị P₅ = 5!' },
      { cmd: 'chỉnh hợp 5 chập 3', desc: 'A₅³ = 60' },
      { cmd: 'tổ hợp 5 chập 3', desc: 'C₅³ = 10' },
      { cmd: 'xác suất 2/8', desc: 'Xác suất cổ điển · rút gọn · %' },
    ],
  },
];
