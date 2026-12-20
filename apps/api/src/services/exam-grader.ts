import {
  generateDynamicSeed,
  hasDynamicTemplateTokens,
  normalizeMsqCorrectOption,
  processDynamicQuestion,
  type ExamQuestion,
  type ExamQuestionType,
  type ExamRandomPickConfig,
  type ExamScoringConfig,
  type PracticeQuestionMeta,
  type PublicExamQuestion,
  type SubmissionQuestionGrade,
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

function applyMcqOptionOrder(
  question: ExamQuestion,
  order: readonly ('A' | 'B' | 'C' | 'D')[],
): ExamQuestion {
  const letters = ['A', 'B', 'C', 'D'] as const;
  const original = { ...question };
  const cloned = { ...question };
  const origCorrect = (original.correct_option ?? '').trim().toUpperCase();
  let newCorrect = origCorrect;

  order.forEach((origLetter, pos) => {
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
  return cloned;
}

export function materializeExamQuestion(q: ExamQuestion, seed: number): ExamQuestion {
  const processed = processDynamicQuestion(
    {
      question: q.question,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      correct_option: q.correct_option,
      explanation: q.explanation,
      isDynamic: q.is_dynamic ?? true,
    },
    { seed },
  );

  let correctOption = processed.correct_option.trim();
  if (q.type === 'msq') {
    correctOption = normalizeMsqCorrectOption(correctOption);
  } else if (q.type === 'mcq') {
    const upper = correctOption.toUpperCase();
    correctOption = /^[ABCD]/.test(upper) ? upper.slice(0, 1) : 'A';
  }

  return {
    ...q,
    question: processed.question,
    ...(q.type === 'mcq' || q.type === 'msq'
      ? {
          option_a: processed.option_a ?? q.option_a ?? '',
          option_b: processed.option_b ?? q.option_b ?? '',
          option_c: processed.option_c ?? q.option_c ?? '',
          option_d: processed.option_d ?? q.option_d ?? '',
        }
      : {}),
    correct_option: correctOption,
    explanation: processed.explanation,
  };
}

/**
 * Freezes attempt questions with stable IDs, dynamic variable materialization,
 * optional per-type random K picking, and optional question/option shuffling.
 */
export function createAttemptSnapshotWithMeta(
  questions: readonly ExamQuestion[],
  shuffleQuestions: boolean,
  shuffleOptions: boolean,
  randomPick?: ExamRandomPickConfig,
): { snapshot: ExamQuestion[]; meta: PracticeQuestionMeta[] } {
  const indexed = questions.map((q, sourceIndex) => ({ q, sourceIndex }));
  let selected = indexed;

  if (randomPick) {
    const pickMap: Record<ExamQuestionType, number | null | undefined> = {
      mcq: randomPick.mcq,
      msq: randomPick.msq,
      sa: randomPick.sa,
      tl: randomPick.tl,
    };
    const hasAnyPick = Object.values(pickMap).some((v) => typeof v === 'number' && v > 0);
    if (hasAnyPick) {
      const pickedSet = new Set<number>();
      for (const type of ['mcq', 'msq', 'sa', 'tl'] as const) {
        const pool = indexed.filter((item) => item.q.type === type);
        const k = pickMap[type];
        if (typeof k === 'number' && k > 0) {
          const chosen = shuffleArray(pool).slice(0, Math.min(k, pool.length));
          for (const item of chosen) pickedSet.add(item.sourceIndex);
        } else {
          for (const item of pool) pickedSet.add(item.sourceIndex);
        }
      }
      selected = indexed.filter((item) => pickedSet.has(item.sourceIndex));
    }
  }

  const normalized = selected.map(({ q, sourceIndex }, index) => {
    const id = `q${index + 1}`;
    let cloned: ExamQuestion = {
      ...q,
      id,
    };
    let dynamicSeed: number | undefined;
    if (cloned.is_dynamic === true || hasDynamicTemplateTokens(cloned)) {
      dynamicSeed = generateDynamicSeed();
      cloned = materializeExamQuestion(cloned, dynamicSeed);
    }

    let optionOrder: ('A' | 'B' | 'C' | 'D')[] | undefined;

    if (shuffleOptions && cloned.type === 'mcq') {
      optionOrder = shuffleArray(['A', 'B', 'C', 'D'] as const);
      cloned = applyMcqOptionOrder(cloned, optionOrder);
    }

    return {
      question: cloned,
      meta: {
        id,
        sourceIndex,
        ...(optionOrder ? { optionOrder } : {}),
        ...(dynamicSeed !== undefined ? { dynamicSeed } : {}),
      } satisfies PracticeQuestionMeta,
    };
  });

  const finalList = shuffleQuestions ? shuffleArray(normalized) : normalized;
  return {
    snapshot: finalList.map((entry) => entry.question),
    meta: finalList.map((entry) => entry.meta),
  };
}

export function createAttemptSnapshot(
  questions: readonly ExamQuestion[],
  shuffleQuestions: boolean,
  shuffleOptions: boolean,
  randomPick?: ExamRandomPickConfig,
): ExamQuestion[] {
  return createAttemptSnapshotWithMeta(questions, shuffleQuestions, shuffleOptions, randomPick)
    .snapshot;
}

export function reconstructPracticeSnapshot(
  baseQuestions: readonly ExamQuestion[],
  meta: readonly PracticeQuestionMeta[],
): ExamQuestion[] | null {
  if (!Array.isArray(meta) || meta.length === 0 || meta.length > 300) {
    return null;
  }
  const seenIds = new Set<string>();
  const out: ExamQuestion[] = [];

  for (const item of meta) {
    if (!item || typeof item.id !== 'string' || !item.id || seenIds.has(item.id)) {
      return null;
    }
    if (
      typeof item.sourceIndex !== 'number' ||
      !Number.isInteger(item.sourceIndex) ||
      item.sourceIndex < 0 ||
      item.sourceIndex >= baseQuestions.length
    ) {
      return null;
    }
    const base = baseQuestions[item.sourceIndex];
    if (!base) return null;
    seenIds.add(item.id);
    let cloned: ExamQuestion = { ...base, id: item.id };
    if (
      item.dynamicSeed !== undefined &&
      (cloned.is_dynamic === true || hasDynamicTemplateTokens(cloned))
    ) {
      cloned = materializeExamQuestion(cloned, item.dynamicSeed);
    }
    if (item.optionOrder && cloned.type === 'mcq') {
      const allowedLetters = new Set<string>(['A', 'B', 'C', 'D']);
      if (
        item.optionOrder.length !== 4 ||
        new Set(item.optionOrder).size !== 4 ||
        item.optionOrder.some((l: string) => !allowedLetters.has(l))
      ) {
        return null;
      }
      cloned = applyMcqOptionOrder(cloned, item.optionOrder);
    }
    out.push(cloned);
  }
  return out;
}

export function stripQuestionAnswers(questions: readonly ExamQuestion[]): PublicExamQuestion[] {
  return questions.map((q) => ({
    id: q.id,
    type: q.type,
    question: q.question,
    ...(q.option_a !== undefined ? { option_a: q.option_a } : {}),
    ...(q.option_b !== undefined ? { option_b: q.option_b } : {}),
    ...(q.option_c !== undefined ? { option_c: q.option_c } : {}),
    ...(q.option_d !== undefined ? { option_d: q.option_d } : {}),
    ...(q.difficulty !== undefined ? { difficulty: q.difficulty } : {}),
    ...(q.points !== undefined ? { points: q.points } : {}),
  }));
}

export interface CompactAttemptSnapshotV2 {
  v: 2;
  meta: PracticeQuestionMeta[];
  types: Record<string, ExamQuestionType>;
  overrides?: Record<string, ExamQuestion>;
}

/**
 * Serializes an attempt's question order/option permutation and question types
 * into a compact JSON payload (~1-2 KB instead of duplicating static questions),
 * while storing exact materialized overrides for dynamic questions.
 */
export function serializeCompactAttemptSnapshot(
  meta: readonly PracticeQuestionMeta[],
  snapshot: readonly ExamQuestion[],
): string {
  const types: Record<string, ExamQuestionType> = {};
  const byId = new Map<string, ExamQuestion>();
  for (const q of snapshot) {
    types[q.id] = q.type;
    byId.set(q.id, q);
  }
  const overrides: Record<string, ExamQuestion> = {};
  let hasOverrides = false;
  for (const item of meta) {
    if (item.dynamicSeed !== undefined) {
      const q = byId.get(item.id);
      if (q) {
        overrides[item.id] = q;
        hasOverrides = true;
      }
    }
  }
  const payload: CompactAttemptSnapshotV2 = {
    v: 2,
    meta: [...meta],
    types,
    ...(hasOverrides ? { overrides } : {}),
  };
  return JSON.stringify(payload);
}

/**
 * Resolves either a legacy v1 full-question array or a v2 compact snapshot back
 * into the ordered list of ExamQuestions for this attempt.
 */
export function resolveAttemptSnapshot(
  rawSnapshotJson: string,
  examQuestionsJson?: string | null,
): ExamQuestion[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawSnapshotJson);
  } catch {
    return [];
  }

  if (Array.isArray(parsed)) {
    return parsed as ExamQuestion[];
  }

  if (
    parsed &&
    typeof parsed === 'object' &&
    (parsed as { v?: unknown }).v === 2 &&
    Array.isArray((parsed as { meta?: unknown }).meta)
  ) {
    const v2 = parsed as CompactAttemptSnapshotV2;
    let baseQuestions: ExamQuestion[] = [];
    if (examQuestionsJson) {
      try {
        const parsedBase = JSON.parse(examQuestionsJson);
        if (Array.isArray(parsedBase)) {
          baseQuestions = parsedBase as ExamQuestion[];
        }
      } catch {
        return [];
      }
    }
    const reconstructed = reconstructPracticeSnapshot(baseQuestions, v2.meta) ?? [];
    if (!v2.overrides || typeof v2.overrides !== 'object') {
      return reconstructed;
    }
    return reconstructed.map((q) => v2.overrides?.[q.id] ?? q);
  }

  return [];
}

function validateSingleExamAnswer(
  questionType: ExamQuestionType | undefined,
  id: string,
  answer: unknown,
): string | null {
  if (!questionType) {
    return `Câu trả lời "${id}" không thuộc lượt thi này.`;
  }
  if (typeof answer !== 'string' || answer.length > 10_000) {
    return `Đáp án câu ${id} không hợp lệ hoặc quá dài.`;
  }
  if (answer === '') return null;

  if (questionType === 'mcq' && !/^[ABCD]$/.test(answer)) {
    return `Đáp án trắc nghiệm câu ${id} phải là A, B, C hoặc D.`;
  }

  if (questionType === 'msq') {
    const seen = new Set<string>();
    for (const part of answer.split(',')) {
      const match = /^([a-d]):(true|false)$/.exec(part);
      if (!match || !match[1] || seen.has(match[1])) {
        return `Đáp án Đúng/Sai câu ${id} không hợp lệ.`;
      }
      seen.add(match[1]);
    }
  }

  return null;
}

/**
 * Validates answers directly from a stored v1 or v2 snapshot_questions_json
 * without needing to load or reconstruct the full exam questions.
 */
export function validateExamAnswersFromSnapshotJson(
  rawSnapshotJson: string,
  answers: Record<string, string>,
): string | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawSnapshotJson);
  } catch {
    return 'Dữ liệu lượt thi không hợp lệ.';
  }

  if (Array.isArray(parsed)) {
    return validateExamAnswers(parsed as ExamQuestion[], answers);
  }

  if (
    parsed &&
    typeof parsed === 'object' &&
    (parsed as { v?: unknown }).v === 2 &&
    (parsed as { types?: unknown }).types &&
    typeof (parsed as { types?: unknown }).types === 'object'
  ) {
    const typeMap = (parsed as CompactAttemptSnapshotV2).types;
    for (const [id, answer] of Object.entries(answers)) {
      const err = validateSingleExamAnswer(
        Object.prototype.hasOwnProperty.call(typeMap, id) ? typeMap[id] : undefined,
        id,
        answer,
      );
      if (err) return err;
    }
    return null;
  }

  return 'Dữ liệu lượt thi không hợp lệ.';
}

export function validateExamAnswers(
  questions: readonly ExamQuestion[],
  answers: Record<string, string>,
): string | null {
  const byId = new Map<string, ExamQuestion>(questions.map((q) => [q.id, q]));

  for (const [id, answer] of Object.entries(answers)) {
    const err = validateSingleExamAnswer(byId.get(id)?.type, id, answer);
    if (err) return err;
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
  scoring?: ExamScoringConfig,
): GradedSubmissionPayload {
  const results: SubmissionQuestionGrade[] = [];
  let correctCount = 0;
  let totalPoints = 0;
  let earnedPoints = 0;
  let hasPendingEssay = false;
  const defaultMcqPoints = scoring && scoring.mcqPoints > 0 ? scoring.mcqPoints : 0.25;
  const defaultSaPoints = scoring && scoring.saPoints > 0 ? scoring.saPoints : 0.5;

  for (const q of questions) {
    const rawUserAnswer = answers[q.id];
    const userAnswer =
      rawUserAnswer !== undefined && rawUserAnswer.trim() !== '' ? rawUserAnswer : null;
    const correctAnswer = q.correct_option ?? '';
    let maxPoints = 0;
    let pointsEarned = 0;
    let isCorrect: boolean | null = false;

    if (q.type === 'mcq') {
      maxPoints = typeof q.points === 'number' && q.points > 0 ? q.points : defaultMcqPoints;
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
      maxPoints = typeof q.points === 'number' && q.points > 0 ? q.points : defaultSaPoints;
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
  let score = roundScore(earnedPoints);
  let roundedTotal = roundScore(totalPoints);
  if (scoring && scoring.maxScore > 0 && roundedTotal > scoring.maxScore) {
    roundedTotal = roundScore(scoring.maxScore);
    score = roundScore(Math.min(score, roundedTotal));
  }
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
