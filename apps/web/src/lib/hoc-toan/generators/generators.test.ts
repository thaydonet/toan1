import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../games/edu-games-engine';
import { primaryLearningCatalogs } from '../service';
import { getQuestionGenerator, questionGenerators } from './registry';

for (const generator of questionGenerators) {
  describe(generator.id, () => {
    it('sinh câu hỏi hợp lệ ở cả 3 mức độ, đáp án không trùng trong 50 seed', () => {
      for (const difficulty of ['basic', 'standard', 'challenge'] as const) {
        for (let seed = 0; seed < 50; seed += 1) {
          const question = generator.generate(
            difficulty,
            createSeededRng(`${generator.id}-${difficulty}-${seed}`),
          );
          expect(question.options.length).toBeGreaterThanOrEqual(2);
          expect(new Set(question.options).size).toBe(question.options.length);
          expect(question.correct).toBeGreaterThanOrEqual(0);
          expect(question.correct).toBeLessThan(question.options.length);
        }
      }
    });
  });
}

describe('generator registry coverage', () => {
  it('resolves every generatorId referenced in math1..5.json', () => {
    for (const catalog of primaryLearningCatalogs) {
      for (const chapter of catalog.chapters) {
        for (const lesson of chapter.lessons) {
          for (const id of lesson.generatorIds ?? []) {
            expect(getQuestionGenerator(id)).toBeDefined();
          }
        }
      }
    }
  });
});
