import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../games/edu-games-engine';
import { questionGenerators } from './registry';

for (const generator of questionGenerators) {
  describe(generator.id, () => {
    it('sinh câu hỏi hợp lệ, đáp án không trùng trong 50 seed', () => {
      for (let seed = 0; seed < 50; seed += 1) {
        const question = generator.generate('standard', createSeededRng(`${generator.id}-${seed}`));
        expect(question.options.length).toBeGreaterThanOrEqual(2);
        expect(new Set(question.options).size).toBe(question.options.length);
        expect(question.correct).toBeGreaterThanOrEqual(0);
        expect(question.correct).toBeLessThan(question.options.length);
      }
    });
  });
}
