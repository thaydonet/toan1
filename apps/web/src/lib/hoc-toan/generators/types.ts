import type { LearningQuestion, QuestionDifficulty } from '../catalog-helpers';

export type GeneratorRng = () => number;

export interface QuestionGenerator {
  id: string;
  grade: 1 | 2 | 3 | 4 | 5;
  skillId: string;
  generate: (difficulty: QuestionDifficulty, rng: GeneratorRng) => LearningQuestion;
}

export function randomInt(rng: GeneratorRng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function shuffled<T>(items: T[], rng: GeneratorRng): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

export function arithmeticGenerator(
  id: string,
  grade: 1 | 2 | 3 | 4 | 5,
  skillId: string,
  operation: '+' | '-' | '×',
  max: number,
): QuestionGenerator {
  return {
    id,
    grade,
    skillId,
    generate(difficulty, rng) {
      const limit =
        difficulty === 'basic'
          ? Math.max(10, Math.floor(max / 3))
          : difficulty === 'challenge'
            ? max
            : Math.floor((max * 2) / 3);
      let a = randomInt(rng, 1, limit);
      let b = randomInt(rng, 1, limit);
      if (operation === '-' && b > a) [a, b] = [b, a];
      const answer = operation === '+' ? a + b : operation === '-' ? a - b : a * b;
      const rawOptions = [answer, answer + 1, Math.max(0, answer - 1), answer + 2];
      const options = shuffled([...new Set(rawOptions)], rng);
      return {
        id: `${id}-${Math.floor(rng() * 1_000_000)}`,
        skillId,
        prompt: `${a} ${operation} ${b} = ?`,
        options: options.map(String),
        correct: options.indexOf(answer),
        explanation: `${a} ${operation} ${b} = ${answer}.`,
        questionType: 'mcq',
        difficulty,
        role: 'both',
      };
    },
  };
}
