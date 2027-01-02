import type { ArenaRunRow } from '../repositories/types.js';

export function publicResult(row: ArenaRunRow) {
  const {
    nickname,
    grade,
    format,
    score,
    correct_count,
    total_count,
    best_combo,
    duration_seconds,
  } = row;
  return {
    nickname,
    grade,
    format,
    score,
    correct_count,
    total_count,
    best_combo,
    duration_seconds,
  };
}

function problem(grade: number, a: number, b: number): [string, number] {
  switch (grade) {
    case 1:
      return [`${a} + ${b}`, a + b];
    case 2:
      return [`${a * 10} − ${b}`, a * 10 - b];
    case 3:
      return [`${a} × ${b}`, a * b];
    case 4:
      return [`${a * 12} + ${b} × 5`, a * 12 + b * 5];
    case 5:
      return [`${a * 10}% của ${b * 10}`, a * b];
    case 6:
      return [`${a}² − ${b}`, a * a - b];
    case 7:
      return [`Tìm x biết ${a}x + 5 = ${a * b + 5}`, b];
    case 8:
      return [`Tính x² − ${b}x khi x = ${a}`, a * a - a * b];
    case 9:
      return [`√${a * a} + √${b * b}`, a + b];
    case 10:
      return [`Tìm đỉnh parabol y = x² − ${2 * a}x + ${b}. Hoành độ bằng bao nhiêu?`, a];
    case 11:
      return [`Cấp số cộng có u₁ = ${a}, công sai ${b}. Tính u₅.`, a + 4 * b];
    default:
      return [`Cho f(x) = ${a}x² + ${b}x. Tính f′(2).`, 4 * a + b];
  }
}

export function createRankedQuestions(grade: number) {
  const pool = Array.from({ length: 64 }, (_, i) =>
    problem(grade, 2 + Math.floor(i / 8), 2 + (i % 8)),
  );
  return Array.from({ length: 10 }, () => {
    const [prompt, value] = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!;
    const offset = value < 0 ? 5 : Math.min(value, 5);
    const distractors = Array.from({ length: 11 }, (_, n) => value + n - offset).filter(
      (n) => n !== value,
    );
    const options = [value];
    for (let i = 0; i < 3; i++)
      options.push(distractors.splice(Math.floor(Math.random() * distractors.length), 1)[0]!);
    for (let i = 3; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j]!, options[i]!];
    }
    const answer = options.indexOf(value);
    return { prompt, options, answer };
  });
}
