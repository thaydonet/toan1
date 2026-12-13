import { describe, expect, it } from 'vitest';
import { ARENA_CLASS_GRADES } from '../math-arena.js';
import {
  getArenaQuestionSet,
  getArenaQuestionSetForGrade,
  loadArenaQuestionSet,
  loadArenaTopicsForGrade,
} from './question-provider.js';

describe('arena question provider', () => {
  it('returns playable 4-option unique questions for all 12 grades across difficulties', async () => {
    const difficulties = ['co-ban', 'trung-binh', 'nang-cao'] as const;
    for (const grade of ARENA_CLASS_GRADES) {
      for (const difficulty of difficulties) {
        const result = await loadArenaQuestionSet({
          grade: grade.id,
          count: 15,
          seed: 'test-seed',
          difficulty,
        });
        expect(result.questions).toHaveLength(15);
        for (const question of result.questions) {
          expect(question.options).toHaveLength(4);
          expect(new Set(question.options).size).toBe(4);
          expect(question.answerIndex).toBeGreaterThanOrEqual(0);
          expect(question.answerIndex).toBeLessThan(4);
        }
      }
    }
  });

  it('filters out non-4-option questions from math2/math3 and supports topic filtering', async () => {
    for (const g of ['lop-2', 'lop-3'] as const) {
      const topics = await loadArenaTopicsForGrade(g);
      expect(topics.length).toBeGreaterThan(0);
      const result = await loadArenaQuestionSet({
        grade: g,
        count: 10,
        seed: 'topic-check',
        topic: topics[0]!.id,
      });
      expect(result.source).toBe('learning-catalog');
      expect(result.questions).toHaveLength(10);
      for (const q of result.questions) {
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
      }
    }
  });

  it('loads THCS bank questions and topics for Grades 6-9', async () => {
    for (const g of ['lop-6', 'lop-7', 'lop-8', 'lop-9'] as const) {
      const topics = await loadArenaTopicsForGrade(g);
      expect(topics.length).toBeGreaterThanOrEqual(3);
      const res = await loadArenaQuestionSet({
        grade: g,
        count: 12,
        seed: 'thcs-seed',
        topic: topics[0]!.id,
      });
      expect(res.source).toBe('thcs-bank');
      expect(res.questions).toHaveLength(12);
    }
  });

  it('reproduces identical question and option order with the same seed', async () => {
    const a = await loadArenaQuestionSet({ grade: 'lop-8', count: 12, seed: 'shared' });
    const b = await loadArenaQuestionSet({ grade: 'lop-8', count: 12, seed: 'shared' });
    const c = await loadArenaQuestionSet({ grade: 'lop-8', count: 12, seed: 'other' });
    expect(a.questions).toEqual(b.questions);
    expect(a.questions).not.toEqual(c.questions);

    expect(getArenaQuestionSetForGrade('lop-10', 10, 'sync-seed')).toEqual(
      getArenaQuestionSet({ grade: 'lop-10', count: 10, seed: 'sync-seed' }).questions,
    );
  });
});
