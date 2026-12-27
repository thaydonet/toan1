import type { BankQuestionRecord, ExamQuestion, ExamQuestionType } from '@toan1/shared';

export type QuestionMode = ExamQuestionType;

export type SelectionState = Record<QuestionMode, number>;

export interface BankReplacementGroup {
  key: string;
  label: string;
  items: ExamQuestion[];
}

export interface BankReplacementContext {
  groupsByKey: Record<string, BankReplacementGroup>;
  questionGroupById: Record<string, string>;
}

export interface ReplacementCandidatesInfo {
  groupKey: string;
  groupLabel: string;
  candidates: ExamQuestion[];
}

export interface PickedReplacementResult {
  groupKey: string;
  groupLabel: string;
  replacement: ExamQuestion;
}

export const QUESTION_MODES: readonly QuestionMode[] = ['mcq', 'msq', 'sa', 'tl'];

export const EMPTY_SELECTION: SelectionState = { mcq: 0, msq: 0, sa: 0, tl: 0 };

export interface D1QuestionGroup {
  key: string;
  title: string;
  subtitle: string;
  grade: string;
  chapter: string;
  counts: SelectionState;
  items: BankQuestionRecord[];
}

export function createEmptySelection(): SelectionState {
  return { mcq: 0, msq: 0, sa: 0, tl: 0 };
}

export function hasSelection(s?: SelectionState): boolean {
  return Boolean(s && (s.mcq > 0 || s.msq > 0 || s.sa > 0 || s.tl > 0));
}

export function sumSelection(s?: SelectionState): number {
  return s ? s.mcq + s.msq + s.sa + s.tl : 0;
}

export function computeTotalStats(
  config: Record<string, SelectionState>,
): SelectionState & { total: number } {
  const stats = { mcq: 0, msq: 0, sa: 0, tl: 0, total: 0 };
  for (const s of Object.values(config)) {
    stats.mcq += s.mcq;
    stats.msq += s.msq;
    stats.sa += s.sa;
    stats.tl += s.tl;
    stats.total += s.mcq + s.msq + s.sa + s.tl;
  }
  return stats;
}

const MODE_ERROR_LABELS: Record<QuestionMode, string> = {
  mcq: 'Trắc nghiệm (MCQ)',
  msq: 'Đúng - Sai (MSQ)',
  sa: 'Trả lời ngắn (SA)',
  tl: 'Tự luận (TL)',
};

export function validateSelectionConfig(
  config: Record<string, SelectionState>,
  availableCounts: Record<string, SelectionState>,
  nameMap?: Record<string, string>,
): string | null {
  for (const [key, state] of Object.entries(config)) {
    if (!hasSelection(state)) continue;
    const available = availableCounts[key];
    if (!available) continue;
    const topicLabel = nameMap?.[key] ? ` tại "${nameMap[key]}"` : '';
    for (const mode of QUESTION_MODES) {
      if (state[mode] > available[mode]) {
        return `Số lượng câu ${MODE_ERROR_LABELS[mode]}${topicLabel} vượt quá số có sẵn (${available[mode]}).`;
      }
    }
  }
  return null;
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = arr[i];
    const b = arr[j];
    if (a !== undefined && b !== undefined) {
      arr[i] = b;
      arr[j] = a;
    }
  }
  return arr;
}

export function sortQuestionsByMode<T extends { type: ExamQuestionType }>(
  questions: readonly T[],
): T[] {
  const buckets: Record<QuestionMode, T[]> = { mcq: [], msq: [], sa: [], tl: [] };
  const other: T[] = [];
  for (const q of questions) {
    if (q.type in buckets) {
      buckets[q.type].push(q);
    } else {
      other.push(q);
    }
  }
  return [...buckets.mcq, ...buckets.msq, ...buckets.sa, ...buckets.tl, ...other];
}

export function pickRandomQuestionsByMode<T extends { type: ExamQuestionType }>(
  pool: readonly T[],
  wanted: SelectionState,
  rng: () => number = Math.random,
): T[] {
  const buckets: Record<QuestionMode, T[]> = { mcq: [], msq: [], sa: [], tl: [] };
  for (const item of pool) {
    buckets[item.type].push(item);
  }

  const picked: T[] = [];
  for (const mode of QUESTION_MODES) {
    const count = wanted[mode];
    if (count <= 0) continue;
    const shuffled = shuffleWithRng(buckets[mode], rng);
    picked.push(...shuffled.slice(0, count));
  }
  return picked;
}

export function groupD1BankQuestions(
  items: readonly BankQuestionRecord[],
  filters: { grade: string; term: string },
): D1QuestionGroup[] {
  const map = new Map<string, D1QuestionGroup>();

  for (const item of items) {
    if (filters.grade !== 'all' && item.grade !== filters.grade) continue;
    if (filters.term !== 'all' && item.chapter !== filters.term) continue;

    const lessonPart = item.lesson.trim();
    const typePart = (item.questionType ?? '').trim();
    const key = `${item.grade}||${item.chapter}||${lessonPart || '__general__'}||${typePart || '__all__'}`;

    let group = map.get(key);
    if (!group) {
      let title: string;
      if (lessonPart && typePart) {
        title = `${lessonPart} — ${typePart}`;
      } else {
        title = lessonPart || typePart || `${item.grade} · ${item.chapter} (Tổng hợp)`;
      }

      group = {
        key,
        title,
        subtitle: `${item.grade} · ${item.chapter}`,
        grade: item.grade,
        chapter: item.chapter,
        counts: createEmptySelection(),
        items: [],
      };
      map.set(key, group);
    }

    group.counts[item.type] += 1;
    group.items.push(item);
  }

  return [...map.values()].sort(
    (a, b) =>
      a.grade.localeCompare(b.grade, 'vi') ||
      a.chapter.localeCompare(b.chapter, 'vi') ||
      a.title.localeCompare(b.title, 'vi'),
  );
}

export function getReplacementCandidates(
  question: ExamQuestion,
  currentQuestions: readonly ExamQuestion[],
  context: BankReplacementContext,
): ReplacementCandidatesInfo | null {
  const groupKey = context.questionGroupById[question.id];
  if (!groupKey) return null;
  const group = context.groupsByKey[groupKey];
  if (!group) return null;

  const usedIds = new Set<string>();
  for (const item of currentQuestions) {
    usedIds.add(item.id);
  }

  const candidates = group.items.filter(
    (item) => item.type === question.type && !usedIds.has(item.id),
  );

  return {
    groupKey,
    groupLabel: group.label,
    candidates,
  };
}

export function pickRandomReplacementQuestion(
  question: ExamQuestion,
  currentQuestions: readonly ExamQuestion[],
  context: BankReplacementContext,
  rng: () => number = Math.random,
): PickedReplacementResult | null {
  const info = getReplacementCandidates(question, currentQuestions, context);
  if (!info || info.candidates.length === 0) return null;

  const pickedIdx = Math.min(
    info.candidates.length - 1,
    Math.floor(rng() * info.candidates.length),
  );
  const replacement = info.candidates[pickedIdx];
  if (!replacement) return null;

  return {
    groupKey: info.groupKey,
    groupLabel: info.groupLabel,
    replacement,
  };
}
