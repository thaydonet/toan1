import type { PublicExamSummary } from '@toan1/shared';

export const DEFAULT_RECENT_EXAMS_LIMIT = 10;

export interface SelectRecentExamsOptions {
  gradeFilter?: string;
  search?: string;
  limit?: number;
  showAll?: boolean;
}

export interface SelectRecentExamsResult {
  items: PublicExamSummary[];
  totalMatched: number;
}

/**
 * Sorts published teacher/admin exams newest-first by creation date, applies
 * grade/search filters, and caps to the latest N items unless expanded.
 */
export function selectRecentExams(
  exams: readonly PublicExamSummary[],
  options: SelectRecentExamsOptions = {},
): SelectRecentExamsResult {
  const {
    gradeFilter = 'all',
    search = '',
    limit = DEFAULT_RECENT_EXAMS_LIMIT,
    showAll = false,
  } = options;

  const sorted = [...exams].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  const query = search.trim().toLowerCase();

  const filtered = sorted.filter((exam) => {
    if (gradeFilter && gradeFilter !== 'all' && exam.grade !== gradeFilter) {
      return false;
    }
    if (!query) return true;
    return (
      exam.title.toLowerCase().includes(query) ||
      (exam.description ?? '').toLowerCase().includes(query) ||
      exam.grade.toLowerCase().includes(query) ||
      (exam.createdByName ?? '').toLowerCase().includes(query)
    );
  });

  const safeLimit = Math.max(1, limit);
  const items = showAll ? filtered : filtered.slice(0, safeLimit);

  return {
    items,
    totalMatched: filtered.length,
  };
}
