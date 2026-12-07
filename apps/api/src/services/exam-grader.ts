import type {
  ExamQuestion,
  ExamQuestionType,
  PublicExamQuestion,
  SubmissionQuestionGrade,
} from '@toan1/shared';

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = (buf[0] ?? 0) % (i + 1);
    const current = copy[i];
    const swap = copy[j];
    if (current !== undefined && swap !== undefined) {
      copy[i] = swap;
      copy[j] = current;
    }
  }
  return copy;
}

/**
 * Freezes attempt questions with stable IDs and optional question/option shuffling.
 */
export function createAttemptSnapshot(
  questions: readonly ExamQuestion[],
  shuffleQuestions: boolean,
  shuffleOptions: boolean,
): ExamQuestion[] {
  const normalized: ExamQuestion[] = questions.map((q, index) => {
    const cloned: ExamQuestion = {
      ...q,
      id: `q${index + 1}`,
    };

    if (shuffleOptions && cloned.type === 'mcq') {
      const letters = ['A', 'B', 'C', 'D'] as const;
      const perm = shuffleArray(letters);
      const original = { ...cloned };
      const origCorrect = (original.correct_option ?? '').trim().toUpperCase();
      let newCorrect = origCorrect;

      perm.forEach((origLetter, pos) => {
        const targetLetter = letters[pos]!;
        const sourceField = `option_${origLetter.toLowerCase()}` as
          'option_a' | 'option_b' | 'option_c' | 'option_d';
        const targetField = `option_${targetLetter.toLowerCase()}` as
          'option_a' | 'option_b' | 'option_c' | 'option_d';
        cloned[targetField] = original[sourceField] ?? '';
        if (origCorrect === origLetter) {
          newCorrect = targetLetter;
        }
      });
      cloned.correct_option = newCorrect;
    }

    return cloned;
  });

  return shuffleQuestions ? shuffleArray(normalized) : normalized;
}

export function stripQuestionAnswers(questions: readonly ExamQuestion[]): PublicExamQuestion[] {
  return questions.map(({ correct_option: _c, explanation: _e, ...rest }) => rest);
}

export function validateExamAnswers(
  questions: readonly ExamQuestion[],
  answers: Record<string, string>,
): string | null {
  const byId = new Map<string, ExamQuestion>(questions.map((q) => [q.id, q]));

  for (const [id, answer] of Object.entries(answers)) {
    const question = byId.get(id);
    if (!question) {
      return `Câu trả lời "${id}" không thuộc lượt thi này.`;
    }
    if (typeof answer !== 'string' || answer.length > 10_000) {
      return `Đáp án câu ${id} không hợp lệ hoặc quá dài.`;
    }
    if (answer === '') continue;

    if (question.type === 'mcq' && !/^[ABCD]$/.test(answer)) {
      return `Đáp án trắc nghiệm câu ${id} phải là A, B, C hoặc D.`;
    }

    if (question.type === 'msq') {
      const seen = new Set<string>();
      for (const part of answer.split(',')) {
        const match = /^([a-d]):(true|false)$/.exec(part);
        if (!match || !match[1] || seen.has(match[1])) {
          return `Đáp án Đúng/Sai câu ${id} không hợp lệ.`;
        }
        seen.add(match[1]);
      }
    }
  }

  return null;
}

function normalizeShortAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');
}

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

export interface GradedSubmissionPayload {
  score: number;
  totalPoints: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  gradingStatus: 'pending' | 'graded';
  results: SubmissionQuestionGrade[];
}

export function gradeExamSubmission(
  questions: readonly ExamQuestion[],
  answers: Record<string, string>,
): GradedSubmissionPayload {
  const results: SubmissionQuestionGrade[] = [];
  let correctCount = 0;
  let totalPoints = 0;
  let earnedPoints = 0;
  let hasPendingEssay = false;

  for (const q of questions) {
    const rawUserAnswer = answers[q.id];
    const userAnswer =
      rawUserAnswer !== undefined && rawUserAnswer.trim() !== '' ? rawUserAnswer : null;
    const correctAnswer = q.correct_option ?? '';
    let maxPoints = 0;
    let pointsEarned = 0;
    let isCorrect: boolean | null = false;

    if (q.type === 'mcq') {
      maxPoints = typeof q.points === 'number' && q.points > 0 ? q.points : 0.25;
      totalPoints += maxPoints;
      if (userAnswer !== null) {
        isCorrect = userAnswer.trim().toUpperCase() === correctAnswer.trim().toUpperCase();
        if (isCorrect) {
          pointsEarned = maxPoints;
          earnedPoints += pointsEarned;
          correctCount += 1;
        }
      }
    } else if (q.type === 'msq') {
      maxPoints = typeof q.points === 'number' && q.points > 0 ? q.points : 1.0;
      totalPoints += maxPoints;
      if (userAnswer !== null) {
        const correctSet = new Set(
          correctAnswer
            .toLowerCase()
            .split(',')
            .map((s) => s.trim())
            .filter((s) => ['a', 'b', 'c', 'd'].includes(s)),
        );

        const userMap = new Map<string, string>();
        for (const part of userAnswer.split(',')) {
          const [key, val] = part.split(':');
          if (key && val) {
            userMap.set(key.trim().toLowerCase(), val.trim().toLowerCase());
          }
        }

        let correctSubs = 0;
        for (const opt of ['a', 'b', 'c', 'd']) {
          const picked = userMap.get(opt);
          if (picked === undefined) continue;
          const isTrueStmt = correctSet.has(opt);
          if ((isTrueStmt && picked === 'true') || (!isTrueStmt && picked === 'false')) {
            correctSubs += 1;
          }
        }

        const scale =
          maxPoints === 1.0
            ? { 1: 0.1, 2: 0.25, 3: 0.5, 4: 1.0 }
            : {
                1: roundScore(maxPoints * 0.1),
                2: roundScore(maxPoints * 0.25),
                3: roundScore(maxPoints * 0.5),
                4: maxPoints,
              };

        if (correctSubs === 1) pointsEarned = scale[1];
        else if (correctSubs === 2) pointsEarned = scale[2];
        else if (correctSubs === 3) pointsEarned = scale[3];
        else if (correctSubs === 4) {
          pointsEarned = scale[4];
          isCorrect = true;
          correctCount += 1;
        }
        earnedPoints += pointsEarned;
      }
    } else if (q.type === 'sa') {
      maxPoints = typeof q.points === 'number' && q.points > 0 ? q.points : 0.5;
      totalPoints += maxPoints;
      if (userAnswer !== null) {
        const accepted = correctAnswer
          .split(';')
          .map((item) => normalizeShortAnswer(item))
          .filter(Boolean);
        const normalizedUser = normalizeShortAnswer(userAnswer);
        isCorrect = accepted.includes(normalizedUser);
        if (isCorrect) {
          pointsEarned = maxPoints;
          earnedPoints += pointsEarned;
          correctCount += 1;
        }
      }
    } else if (q.type === 'tl') {
      maxPoints = typeof q.points === 'number' && q.points > 0 ? q.points : 1.0;
      totalPoints += maxPoints;
      isCorrect = null;
      hasPendingEssay = true;
    }

    results.push({
      questionId: q.id,
      type: q.type,
      userAnswer,
      isCorrect,
      pointsEarned: roundScore(pointsEarned),
      maxPoints: roundScore(maxPoints),
      correctAnswer,
      explanation: q.explanation ?? '',
    });
  }

  const unansweredCount = results.filter((r) => r.userAnswer === null).length;
  const wrongCount = results.filter((r) => r.isCorrect === false && r.userAnswer !== null).length;
  const score = roundScore(earnedPoints);
  const roundedTotal = roundScore(totalPoints);
  const percentage = roundedTotal > 0 ? roundScore((score / roundedTotal) * 100) : 0;

  return {
    score,
    totalPoints: roundedTotal,
    percentage,
    correctCount,
    wrongCount,
    unansweredCount,
    gradingStatus: hasPendingEssay ? 'pending' : 'graded',
    results,
  };
}

export function applyEssayGrades(
  existingResults: readonly SubmissionQuestionGrade[],
  grades: Record<string, { points: number; feedback?: string }>,
): {
  results: SubmissionQuestionGrade[];
  score: number;
  totalPoints: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  gradingStatus: 'pending' | 'graded';
} {
  const updated = existingResults.map((item) => {
    if (item.type !== 'tl') return item;
    const g = grades[item.questionId];
    if (!g) return item;
    const clampedPoints = Math.max(0, Math.min(item.maxPoints, roundScore(g.points)));
    return {
      ...item,
      pointsEarned: clampedPoints,
      isCorrect: clampedPoints > 0,
      ...(g.feedback !== undefined ? { teacherFeedback: g.feedback.trim() } : {}),
    };
  });

  const score = roundScore(updated.reduce((sum, item) => sum + item.pointsEarned, 0));
  const totalPoints = roundScore(updated.reduce((sum, item) => sum + item.maxPoints, 0));
  const percentage = totalPoints > 0 ? roundScore((score / totalPoints) * 100) : 0;
  const correctCount = updated.filter((item) => item.isCorrect === true).length;
  const unansweredCount = updated.filter((item) => item.userAnswer === null).length;
  const wrongCount = updated.filter(
    (item) => item.isCorrect === false && item.userAnswer !== null,
  ).length;
  const hasPending = updated.some((item) => item.isCorrect === null);

  return {
    results: updated,
    score,
    totalPoints,
    percentage,
    correctCount,
    wrongCount,
    unansweredCount,
    gradingStatus: hasPending ? 'pending' : 'graded',
  };
}

export function formatPublicResults(
  results: readonly SubmissionQuestionGrade[],
  showCorrectAnswers: boolean,
): SubmissionQuestionGrade[] {
  if (showCorrectAnswers) {
    return [...results];
  }
  return results.map(({ correctAnswer: _c, explanation: _e, ...rest }) => rest);
}

export function countQuestionTypes(
  questions: readonly ExamQuestion[],
): Record<ExamQuestionType, number> {
  const counts: Record<ExamQuestionType, number> = { mcq: 0, msq: 0, sa: 0, tl: 0 };
  for (const q of questions) {
    counts[q.type] += 1;
  }
  return counts;
}

export function slugifyExamTitle(title: string): string {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || 'de-thi-toan';
}

export function detectExamGrade(title: string): string {
  const match = /(?:toán|toan|lớp|lop)\s*(1[0-2]|[1-9])\b/i.exec(title);
  if (match?.[1]) {
    return `Lớp ${match[1]}`;
  }
  const numMatch = /\b(1[0-2]|[1-9])\b/.exec(title);
  if (numMatch?.[1]) {
    return `Lớp ${numMatch[1]}`;
  }
  return 'Khác';
}
