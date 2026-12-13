import { grade1Generators } from './grade1';
import { grade2Generators } from './grade2';
import { grade3Generators } from './grade3';
import { grade4Generators } from './grade4';
import { grade5Generators } from './grade5';
import type { QuestionGenerator } from './types';

export const questionGenerators: readonly QuestionGenerator[] = [
  ...grade1Generators,
  ...grade2Generators,
  ...grade3Generators,
  ...grade4Generators,
  ...grade5Generators,
];

export const generatorRegistry = new Map(
  questionGenerators.map((generator) => [generator.id, generator]),
);

export function getQuestionGenerator(id: string): QuestionGenerator | undefined {
  return generatorRegistry.get(id);
}
