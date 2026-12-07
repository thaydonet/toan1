import { describe, expect, it } from 'vitest';
import {
  ARENA_CLASS_GRADES,
  computeArenaMedal,
  generateArenaQuestion,
  type ArenaGrade,
} from './math-arena.js';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('math-arena', () => {
  it('generates 4 unique options including exact answer for all grades', () => {
    const grades: ArenaGrade[] = [
      'grade12',
      'grade34',
      'grade56',
      ...ARENA_CLASS_GRADES.map((g) => g.id),
    ];
    const rng = createSeededRng(42);

    for (const grade of grades) {
      for (let i = 0; i < 40; i += 1) {
        const q = generateArenaQuestion(grade, rng);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(q.answer);

        if (grade === 'grade12' || grade === 'lop-1') {
          expect(q.answer).toBeGreaterThanOrEqual(0);
          for (const opt of q.options) {
            expect(opt).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });

  it('computes medals and stars fairly for both speed60 and exam10 modes', () => {
    expect(computeArenaMedal(9, 10, 'exam10').medal).toBe('gold');
    expect(computeArenaMedal(6, 10, 'exam10').medal).toBe('silver');
    expect(computeArenaMedal(2, 10, 'exam10').medal).toBe('bronze');

    expect(computeArenaMedal(14, 15, 'speed60').medal).toBe('gold');
    expect(computeArenaMedal(8, 10, 'speed60').medal).toBe('silver');
    expect(computeArenaMedal(0, 0, 'speed60')).toEqual({
      medal: 'bronze',
      label: 'Huy chương Đồng 🥉',
      starsEarned: 1,
    });
  });
});
