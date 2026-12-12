import { arithmeticGenerator, type QuestionGenerator } from './types';

export const grade1Generators: QuestionGenerator[] = [
  arithmeticGenerator('g1-add-10', 1, 'grade1-arithmetic', '+', 10),
  arithmeticGenerator('g1-sub-10', 1, 'grade1-arithmetic', '-', 10),
];
