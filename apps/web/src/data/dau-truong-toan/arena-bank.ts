import {
  ARENA_CLASS_GRADES,
  type ArenaClassGrade,
  type ArenaGradeInfo,
} from '../../lib/math-arena.js';

export type ArenaLevelId = 'tieu-hoc' | 'thcs' | 'thpt';
export type ArenaLevelFilter = 'all' | ArenaLevelId;

export interface ArenaBankQuestion {
  id: string;
  prompt: string;
  options: readonly string[];
  answerIndex: number;
  explanation?: string;
  topic?: string;
  difficulty?: 'co-ban' | 'trung-binh' | 'nang-cao';
}

export interface ArenaLevelSection {
  id: ArenaLevelId;
  emoji: string;
  title: string;
  subtitle: string;
  grades: readonly ArenaGradeInfo[];
}

export const ARENA_LEVEL_SECTIONS: readonly ArenaLevelSection[] = [
  {
    id: 'tieu-hoc',
    emoji: '🌱',
    title: 'Tiểu học (Lớp 1 – 5)',
    subtitle: 'Rèn nền tảng tính nhẩm, phép tính cơ bản, phân số & số thập phân.',
    grades: ARENA_CLASS_GRADES.filter((g) => g.level === 'tieu-hoc'),
  },
  {
    id: 'thcs',
    emoji: '📐',
    title: 'THCS (Lớp 6 – 9)',
    subtitle: 'Số nguyên, đại số, hằng đẳng thức, căn thức & phương trình.',
    grades: ARENA_CLASS_GRADES.filter((g) => g.level === 'thcs'),
  },
  {
    id: 'thpt',
    emoji: '🎓',
    title: 'THPT (Lớp 10 – 12)',
    subtitle: 'Vectơ, hàm số, cấp số, đạo hàm, logarit & tích phân.',
    grades: ARENA_CLASS_GRADES.filter((g) => g.level === 'thpt'),
  },
];

/**
 * Ngân hàng câu hỏi Đấu trường Toán theo từng lớp (Lớp 1–12).
 * Hiện để trống theo yêu cầu để đưa câu hỏi vào từng lớp sau, ví dụ:
 * `'lop-1': [{ id: 'l1-1', prompt: '3 + 5 = ?', options: ['6', '7', '8', '9'], answerIndex: 2 }]`
 */
export const DAU_TRUONG_QUESTION_BANK: Record<ArenaClassGrade, readonly ArenaBankQuestion[]> = {
  'lop-1': [],
  'lop-2': [],
  'lop-3': [],
  'lop-4': [],
  'lop-5': [],
  'lop-6': [],
  'lop-7': [],
  'lop-8': [],
  'lop-9': [],
  'lop-10': [],
  'lop-11': [],
  'lop-12': [],
};

export function getArenaQuestionsForGrade(gradeId: ArenaClassGrade): readonly ArenaBankQuestion[] {
  return DAU_TRUONG_QUESTION_BANK[gradeId] ?? [];
}

export function getArenaGradeById(gradeId: string | null | undefined): ArenaGradeInfo | undefined {
  if (!gradeId) return undefined;
  return ARENA_CLASS_GRADES.find((item) => item.id === gradeId);
}

export function getArenaLevelSections(
  filter: ArenaLevelFilter = 'all',
): readonly ArenaLevelSection[] {
  if (filter === 'all') return ARENA_LEVEL_SECTIONS;
  return ARENA_LEVEL_SECTIONS.filter((section) => section.id === filter);
}
