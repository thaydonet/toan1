import type { SlashCategory } from './types';

export const LOP12_COMMANDS: SlashCategory[] = [
  {
    id: 't12ks',
    alias: ['t12ks', 'kshs', 'khaosat', 'khao-sat', 'tiemcan', 'cuctri', 'logarit', 'ks', 'log'],
    label: 'Toán 12 — Chương 1: Khảo sát & Vẽ đồ thị hàm số',
    commands: [
      { cmd: 'đạo hàm cấp 2 x^3 - 3x + 1', desc: 'Đạo hàm bậc cao' },
      { cmd: 'tiệm cận (2x-1)/(x+1)', desc: 'Tiệm cận đứng/ngang' },
      { cmd: 'tiệm cận (x^2-2x-1)/(x+1)', desc: 'Tiệm cận đứng/xiên' },
      { cmd: 'đơn điệu x^3 - 3x + 1', desc: 'Đồng biến / nghịch biến' },
      { cmd: 'cực trị x^3 - 3x + 1', desc: 'Cực đại, cực tiểu' },
      { cmd: 'min(x^2 - 4x + 5, [1;4])', desc: 'GTNN trên đoạn [a;b]' },
      { cmd: 'max(x^2 - 4x + 5, [1;4])', desc: 'GTLN trên đoạn [a;b]' },
      { cmd: 'lập bảng x^3 - 3x + 1 từ -3 đến 3 bước 0.5', desc: 'Bảng giá trị · vẽ đồ thị' },
      { cmd: 'log(100, 10)', desc: 'log₁₀(100) — hàm logarit' },
      { cmd: 'log(e^3)', desc: 'ln(e³)' },
      { cmd: 'exp(2)', desc: 'e² — hàm mũ' },
    ],
  },
  {
    id: 't12xyz',
    alias: ['t12xyz', 'oxyz', 'hinhhoc', 'hinh-hoc', 'geometry', 'cross', 'vecto3d'],
    label: 'Toán 12 — Chương 2: Vectơ trong không gian (Oxyz)',
    commands: [
      { cmd: 'u(1,1,1) + v(1,-1,0)', desc: 'Cộng vectơ 3D' },
      { cmd: 'vecto A(1,2,3), B(4,5,6)', desc: 'Vectơ AB = B − A' },
      { cmd: 'cross(u(1,0,0), v(0,1,0))', desc: 'Tích có hướng [u,v]' },
      { cmd: 'norm(w(1,2,3))', desc: 'Độ dài vectơ |v|' },
      { cmd: 'distance(A(1,2,3), B(4,5,6))', desc: 'Khoảng cách 2 điểm' },
      { cmd: 'góc giữa u(1,0,0) và v(0,1,0)', desc: 'Góc giữa 2 vectơ' },
      { cmd: 'trung điểm A(1,2,3), B(4,5,6)', desc: 'Trung điểm đoạn AB' },
      { cmd: 'trọng tâm A(1,2,3), B(4,5,6), C(7,8,9)', desc: 'Trọng tâm tam giác' },
    ],
  },
  {
    id: 't12tp',
    alias: [
      't12tp',
      'tichphan',
      'tich-phan',
      'nguyenham',
      'nguyen-ham',
      'integrate',
      'calculus',
      'giaitich',
    ],
    label: 'Toán 12 — Chương 3: Nguyên hàm & Tích phân',
    commands: [
      { cmd: 'nguyên hàm x^2', desc: 'Nguyên hàm F(x) + C' },
      { cmd: 'integrate(x*sin(x), x)', desc: 'Nguyên hàm integrate(f,x)' },
      { cmd: 'integrate(x^2, x, 0, 3)', desc: 'Tích phân xác định ∫₀³' },
      { cmd: 'integrate(1/x, x, 1, e)', desc: 'Tích phân có e' },
    ],
  },
  {
    id: 't12sp',
    alias: ['t12sp', 'sophuc', 'so-phuc', 'complex', 'sp'],
    label: 'Toán 12 — Chương 4: Số phức',
    commands: [
      { cmd: '(2+3i)^2', desc: 'Lũy thừa số phức' },
      { cmd: '(1+i)*(1-i)', desc: 'Nhân 2 số phức' },
      { cmd: 'abs(3+4i)', desc: 'Mô đun |z|' },
    ],
  },
  {
    id: 't12xs',
    alias: ['t12xs', 'dieukien', 'condprob', 'bayes', 'xacsuat'],
    label: 'Toán 12 — Chương 6: Xác suất có điều kiện & Công thức Bayes',
    commands: [
      { cmd: 'điều kiện(0.3; 0.6)', desc: 'P(A|B) = P(A∩B)/P(B) = 0.3/0.6' },
      {
        cmd: 'toàn phần(0.6; 0.5; 0.2)',
        desc: 'Xác suất toàn phần P(B), với P(A)=0.6, P(B|A)=0.5, P(B|A′)=0.2',
      },
      { cmd: 'bayes(0.6; 0.5; 0.2)', desc: 'Công thức Bayes P(A|B), cùng dữ liệu trên' },
    ],
  },
];
