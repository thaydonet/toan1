import type { SlashCategory } from './types';

export const TIEUHOC_COMMANDS: SlashCategory[] = [
  {
    id: 'tieuhoc',
    alias: ['tieuhoc', 'lop1', 'lop5', 'coban'],
    label: 'Tiểu học (1–5) — Phép tính cơ bản',
    commands: [
      { cmd: '125 + 375', desc: 'Cộng số tự nhiên' },
      { cmd: '1000 - 468', desc: 'Trừ số tự nhiên' },
      { cmd: '24 * 15', desc: 'Nhân hai số' },
      { cmd: '144 / 12', desc: 'Chia hết / phân số' },
      { cmd: '3/4 + 1/2', desc: 'Cộng hai phân số' },
      { cmd: '0.25 * 80', desc: 'Nhân số thập phân' },
      { cmd: '(18 + 12) * 5', desc: 'Tính giá trị biểu thức' },
    ],
  },
];
