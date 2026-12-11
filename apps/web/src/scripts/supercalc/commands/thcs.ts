import type { SlashCategory } from './types';

export const THCS_COMMANDS: SlashCategory[] = [
  {
    id: 'thcs',
    alias: ['thcs', 'sohoc', 'so-hoc', 'daiso', 'dai-so', 'algebra', 'arith'],
    label: 'THCS (6–9) — Số học & Đại số',
    commands: [
      { cmd: '2^10', desc: 'Lũy thừa 2¹⁰' },
      { cmd: 'sqrt(144)', desc: 'Căn bậc 2' },
      { cmd: 'gcd(12, 18)', desc: 'ƯCLN' },
      { cmd: 'lcm(4, 6)', desc: 'BCNN' },
      { cmd: 'mod(17, 5)', desc: 'Phần dư 17 ÷ 5' },
      { cmd: '5!', desc: 'Giai thừa' },
      { cmd: 'rút gọn (x^2-4)/(x-2)', desc: 'Rút gọn biểu thức' },
      { cmd: 'khai triển (x+1)^3', desc: 'Khai triển đa thức' },
      { cmd: 'phân tích x^2-5x+6', desc: 'Phân tích nhân tử' },
      { cmd: 'solve(x^2-5x+6=0)', desc: 'Giải phương trình' },
      { cmd: 'solve(x^2-4<=0)', desc: 'Bất phương trình' },
      { cmd: 'hệ x+y=5, x-y=1', desc: 'Hệ PT 2 ẩn' },
    ],
  },
];
