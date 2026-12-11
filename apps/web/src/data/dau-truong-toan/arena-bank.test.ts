import { describe, expect, it } from 'vitest';
import { ARENA_CLASS_GRADES } from '../../lib/math-arena.js';
import {
  ARENA_LEVEL_SECTIONS,
  getArenaGradeById,
  getArenaLevelSections,
  getArenaQuestionsForGrade,
} from './arena-bank.js';

describe('dau-truong-toan arena-bank', () => {
  it('groups all 12 classes into 3 education levels', () => {
    expect(ARENA_LEVEL_SECTIONS).toHaveLength(3);
    expect(ARENA_LEVEL_SECTIONS.map((s) => s.id)).toEqual(['tieu-hoc', 'thcs', 'thpt']);
    expect(ARENA_LEVEL_SECTIONS[0]?.grades).toHaveLength(5);
    expect(ARENA_LEVEL_SECTIONS[1]?.grades).toHaveLength(4);
    expect(ARENA_LEVEL_SECTIONS[2]?.grades).toHaveLength(3);

    const allGradeIds = ARENA_LEVEL_SECTIONS.flatMap((s) => s.grades.map((g) => g.id));
    expect(allGradeIds).toHaveLength(12);
    expect(allGradeIds).toEqual(ARENA_CLASS_GRADES.map((g) => g.id));
  });

  it('filters sections by level and resolves grade metadata by id', () => {
    expect(getArenaLevelSections('all')).toHaveLength(3);
    expect(getArenaLevelSections('thcs').map((s) => s.id)).toEqual(['thcs']);

    const lop7 = getArenaGradeById('lop-7');
    expect(lop7?.label).toBe('Lớp 7');
    expect(lop7?.level).toBe('thcs');

    expect(getArenaGradeById('lop-99')).toBeUndefined();
    expect(getArenaGradeById(null)).toBeUndefined();
  });

  it('provides a question list slot for every grade from lop-1 to lop-12', () => {
    for (const grade of ARENA_CLASS_GRADES) {
      const questions = getArenaQuestionsForGrade(grade.id);
      expect(Array.isArray(questions)).toBe(true);
    }
  });
});
