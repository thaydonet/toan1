import {
  TEACHER_PRIVATE_BANK_SOURCE,
  type BankQuestionRecord,
  type ExamDifficulty,
  type ExamQuestionType,
} from '@toan1/shared';
import { isDynamicQuestionTemplate } from './dynamicQuestionEngine';
import { parseLenientQuizJson } from './lenientQuizParser';
import { normalizeMsqCorrectOption, type QuizBankQuestion } from './quizbankApi';

export const D1_BANK_GRADES = [
  'Toán 1',
  'Toán 2',
  'Toán 3',
  'Toán 4',
  'Toán 5',
  'Toán 6',
  'Toán 7',
  'Toán 8',
  'Toán 9',
  'Toán 10',
  'Toán 11',
  'Toán 12',
  'Đề Toán TN THPT',
] as const;

export const D1_BANK_TERMS = [
  'Học kỳ 1',
  'Học kỳ 2',
  'Giữa học kỳ 1',
  'Giữa học kỳ 2',
  'Ôn tập / Chuyên đề',
] as const;

export const D1_SAMPLE_JSON_TEMPLATE = JSON.stringify(
  {
    title: 'Đề thi Toán 9 Cuối học kỳ I 2026',
    questions: [
      {
        type: 'mcq',
        question: 'Tập nghiệm của phương trình $(3x-9)(2x+5)=0$ là:',
        option_a: '$S=\\left\\{3;\\dfrac{5}{2}\\right\\}$',
        option_b: '$S=\\left\\{-3;\\dfrac{5}{2}\\right\\}$',
        option_c: '$S=\\left\\{3;-\\dfrac{5}{2}\\right\\}$',
        option_d: '$S=\\left\\{-3;-\\dfrac{5}{2}\\right\\}$',
        correct_option: 'C',
        explanation: 'Ta có $(3x-9)(2x+5)=0 \\Leftrightarrow x=3$ hoặc $x=-\\dfrac{5}{2}$.',
        difficulty_level: 'easy',
        is_dynamic: false,
        dang_toan: 'toan-9-hk1-phuong-trinh-quy-ve-bac-nhat',
      },
      {
        type: 'msq',
        question:
          'Cho hai số thực $a,b$ thỏa mãn $a<b$ và bất phương trình $2(x-1)+3>5x-8$. Xét tính đúng sai:',
        option_a: '$a+2027<b+2027$.',
        option_b: '$-4a<-4b$.',
        option_c: 'Bất phương trình tương đương với $-3x>-9$.',
        option_d: 'Số nguyên dương lớn nhất thỏa mãn là $x=3$.',
        correct_option: 'A,C',
        explanation: 'a) Đúng; b) Sai (đổi chiều thành $-4a>-4b$); c) Đúng; d) Sai ($x=2$).',
        difficulty_level: 'medium',
        is_dynamic: false,
        dang_toan: 'toan-9-hk1-bat-dang-thuc-bat-phuong-trinh',
      },
      {
        type: 'sa',
        question: 'Tính giá trị của biểu thức $P=\\sqrt{81}-3\\sqrt{4}+\\sqrt[3]{125}$.',
        correct_option: '8',
        explanation: '$P = 9 - 3\\cdot 2 + 5 = 8$.',
        difficulty_level: 'easy',
        is_dynamic: false,
        dang_toan: 'toan-9-hk1-can-bac-hai-can-bac-ba',
      },
      {
        type: 'mcq',
        question: 'Nghiệm của phương trình $x - !a:2:9! = !b:1:8!$ là:',
        option_a: '${tinh: !a!+!b!}$',
        option_b: '${tinh: !a!-!b!}$',
        option_c: '${tinh: !a!+!b!+2}$',
        option_d: '${tinh: !a!+!b!-1}$',
        correct_option: 'A',
        explanation: 'Ta có $x = !a! + !b! = {tinh: !a!+!b!}$.',
        difficulty_level: 'easy',
        is_dynamic: true,
        dang_toan: 'toan-9-hk1-phuong-trinh-quy-ve-bac-nhat',
      },
    ],
  },
  null,
  2,
);

const DANG_TOAN_LABELS: Record<string, string> = {
  'phuong-trinh-quy-ve-bac-nhat': 'Phương trình quy về bậc nhất',
  'he-phuong-trinh-bac-nhat-hai-an': 'Hệ phương trình bậc nhất hai ẩn',
  'bat-dang-thuc-bat-phuong-trinh': 'Bất đẳng thức & Bất phương trình',
  'can-bac-hai-can-bac-ba': 'Căn bậc hai & Căn bậc ba',
  'he-thuc-luong-tam-giac-vuong': 'Hệ thức lượng trong tam giác vuông',
  'duong-tron': 'Đường tròn',
  'ham-so-bac-hai': 'Hàm số bậc hai',
  'phuong-trinh-bac-hai': 'Phương trình bậc hai',
  'thong-ke-xac-suat': 'Thống kê & Xác suất',
  'hinh-hoc-khong-gian': 'Hình học không gian',
};

export function formatDangToanToLessonName(dangToan: string): string {
  const raw = dangToan.trim();
  if (!raw) return '';
  if (!raw.includes('-')) return raw;

  const stripped = raw
    .toLowerCase()
    .replace(/^toan-\d+-(?:g?hk[12]-)?/, '')
    .replace(/^-+|-+$/g, '');

  if (DANG_TOAN_LABELS[stripped]) {
    return DANG_TOAN_LABELS[stripped];
  }

  const words = (stripped || raw).replace(/-/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : raw;
}

export function detectGradeAndChapterFromText(text: string): {
  grade?: string;
  chapter?: string;
} {
  const source = text.trim();
  if (!source) return {};

  let grade: string | undefined;
  const gradeMatch = /(?:to[aá]n|l[oớ]p|toan)[-\s_]*?(1[0-2]|[1-9])\b/i.exec(source);
  if (gradeMatch?.[1]) {
    grade = `Toán ${gradeMatch[1]}`;
  }

  let chapter: string | undefined;
  if (/gi[uữ]a\s*h[oọ]c\s*k[yỳ]\s*(?:1|i\b)|ghk[-\s_]*1\b/i.test(source)) {
    chapter = 'Giữa học kỳ 1';
  } else if (/gi[uữ]a\s*h[oọ]c\s*k[yỳ]\s*(?:2|ii\b)|ghk[-\s_]*2\b/i.test(source)) {
    chapter = 'Giữa học kỳ 2';
  } else if (/h[oọ]c\s*k[yỳ]\s*(?:2|ii\b)|hk[-\s_]*2\b/i.test(source)) {
    chapter = 'Học kỳ 2';
  } else if (/h[oọ]c\s*k[yỳ]\s*(?:1|i\b)|hk[-\s_]*1\b/i.test(source)) {
    chapter = 'Học kỳ 1';
  }

  return {
    ...(grade ? { grade } : {}),
    ...(chapter ? { chapter } : {}),
  };
}

export interface ParsedD1ImportQuestion {
  type: ExamQuestionType;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  explanation: string;
  difficulty: ExamDifficulty;
  is_dynamic: boolean;
  dang_toan: string;
  grade?: string;
  chapter?: string;
  lesson?: string;
}

export interface D1BankImportParseResult {
  title: string;
  suggestedGrade?: string;
  suggestedChapter?: string;
  questions: ParsedD1ImportQuestion[];
  topicSummary: Array<{ slug: string; lessonName: string; count: number }>;
  counts: {
    total: number;
    mcq: number;
    msq: number;
    sa: number;
    tl: number;
    dynamic: number;
  };
  warnings: string[];
}

function normalizeImportType(raw: unknown): ExamQuestionType {
  const t = String(raw ?? 'mcq')
    .trim()
    .toLowerCase();
  if (t === 'tf' || t === 'msq') return 'msq';
  if (t === 'sa' || t === 'short_answer') return 'sa';
  if (t === 'tl' || t === 'essay') return 'tl';
  return 'mcq';
}

function normalizeImportDifficulty(raw: unknown): ExamDifficulty {
  const d = String(raw ?? 'medium')
    .trim()
    .toLowerCase();
  if (d === 'easy' || d === 'hard') return d;
  return 'medium';
}

function parseExplicitDynamicFlag(raw: unknown): boolean | undefined {
  if (raw === true || raw === 1 || raw === '1' || raw === 'true') return true;
  if (raw === false || raw === 0 || raw === '0' || raw === 'false') return false;
  return undefined;
}

function normalizeRawImportItem(raw: Record<string, unknown>): ParsedD1ImportQuestion | null {
  const question = typeof raw.question === 'string' ? raw.question.trim() : '';
  if (!question) return null;

  const type = normalizeImportType(raw.type);
  const option_a = String(raw.option_a ?? raw.optionA ?? '').trim();
  const option_b = String(raw.option_b ?? raw.optionB ?? '').trim();
  const option_c = String(raw.option_c ?? raw.optionC ?? '').trim();
  const option_d = String(raw.option_d ?? raw.optionD ?? '').trim();

  const rawCorrect = String(raw.correct_option ?? raw.correct ?? '').trim();
  const correct_option =
    type === 'msq'
      ? normalizeMsqCorrectOption(rawCorrect)
      : type === 'mcq' && /^[a-d]$/i.test(rawCorrect)
        ? rawCorrect.toUpperCase()
        : rawCorrect;

  const explanation = String(raw.explanation ?? '').trim();
  const difficulty = normalizeImportDifficulty(raw.difficulty ?? raw.difficulty_level);
  const explicitDynamic = parseExplicitDynamicFlag(raw.is_dynamic ?? raw.isDynamic);
  const is_dynamic =
    explicitDynamic === true ||
    isDynamicQuestionTemplate({
      question,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option,
      explanation,
      is_dynamic: explicitDynamic,
    });

  const dang_toan = String(raw.dang_toan ?? raw.questionType ?? raw.question_type ?? '').trim();
  const grade = typeof raw.grade === 'string' && raw.grade.trim() ? raw.grade.trim() : undefined;
  const chapter =
    typeof raw.chapter === 'string' && raw.chapter.trim() ? raw.chapter.trim() : undefined;
  const lesson =
    typeof raw.lesson === 'string' && raw.lesson.trim() ? raw.lesson.trim() : undefined;

  return {
    type,
    question,
    option_a,
    option_b,
    option_c,
    option_d,
    correct_option,
    explanation,
    difficulty,
    is_dynamic,
    dang_toan,
    ...(grade ? { grade } : {}),
    ...(chapter ? { chapter } : {}),
    ...(lesson ? { lesson } : {}),
  };
}

export function parseD1BankImportJson(rawInput: string): D1BankImportParseResult {
  const warnings: string[] = [];
  const trimmed = rawInput
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const emptyResult = (msg: string): D1BankImportParseResult => ({
    title: '',
    questions: [],
    topicSummary: [],
    counts: { total: 0, mcq: 0, msq: 0, sa: 0, tl: 0, dynamic: 0 },
    warnings: msg ? [msg] : [],
  });

  if (!trimmed) {
    return emptyResult('Nội dung JSON đang trống.');
  }

  let parsedUnknown: unknown = null;
  let parsedStrictly = false;

  try {
    parsedUnknown = JSON.parse(trimmed);
    parsedStrictly = true;
  } catch {
    try {
      const cleaned = trimmed
        .replace(/,\s*([}\]])/g, '$1')
        .replace(/\\(?![\\"\\/bfnrtu])/g, '\\\\');
      parsedUnknown = JSON.parse(cleaned);
      parsedStrictly = true;
      warnings.push('Đã tự động sửa lỗi cú pháp JSON nhỏ.');
    } catch {
      /* fall back to lenient block recovery */
    }
  }

  let title = '';
  let questions: ParsedD1ImportQuestion[] = [];

  if (parsedStrictly && parsedUnknown !== null) {
    let rawItems: unknown[] = [];
    if (Array.isArray(parsedUnknown)) {
      rawItems = parsedUnknown;
    } else if (typeof parsedUnknown === 'object') {
      const obj = parsedUnknown as Record<string, unknown>;
      const rawTitle = obj.title ?? obj.Title;
      if (typeof rawTitle === 'string') title = rawTitle.trim();
      if (Array.isArray(obj.questions)) {
        rawItems = obj.questions;
      } else if (typeof obj.question === 'string') {
        rawItems = [obj];
      }
    }

    for (const item of rawItems) {
      if (item && typeof item === 'object') {
        const normalized = normalizeRawImportItem(item as Record<string, unknown>);
        if (normalized) questions.push(normalized);
      }
    }
  } else {
    const recovered = parseLenientQuizJson(trimmed);
    const recoveredTitle = recovered.title.trim();
    title = recoveredTitle && recoveredTitle !== 'Đề thi Toán' ? recoveredTitle : '';
    warnings.push(...recovered.warnings);
    questions = recovered.questions
      .filter((q) => q.question.trim().length > 0)
      .map((q) => ({
        type: q.type,
        question: q.question.trim(),
        option_a: q.option_a ?? '',
        option_b: q.option_b ?? '',
        option_c: q.option_c ?? '',
        option_d: q.option_d ?? '',
        correct_option:
          q.type === 'msq'
            ? normalizeMsqCorrectOption(q.correct_option ?? '')
            : (q.correct_option ?? ''),
        explanation: q.explanation ?? '',
        difficulty: q.difficulty ?? 'medium',
        is_dynamic: isDynamicQuestionTemplate(q),
        dang_toan: '',
      }));
  }

  if (questions.length === 0) {
    return {
      title,
      questions: [],
      topicSummary: [],
      counts: { total: 0, mcq: 0, msq: 0, sa: 0, tl: 0, dynamic: 0 },
      warnings:
        warnings.length > 0 ? warnings : ['Không nhận diện được câu hỏi hợp lệ trong JSON.'],
    };
  }

  const fromTitle = detectGradeAndChapterFromText(title);
  const firstTopic = questions.find((q) => q.dang_toan)?.dang_toan ?? '';
  const fromTopic = detectGradeAndChapterFromText(firstTopic);
  const suggestedGrade = fromTitle.grade ?? fromTopic.grade;
  const suggestedChapter = fromTitle.chapter ?? fromTopic.chapter;

  const counts = { total: questions.length, mcq: 0, msq: 0, sa: 0, tl: 0, dynamic: 0 };
  const topicCounts = new Map<string, number>();

  for (const q of questions) {
    counts[q.type] += 1;
    if (q.is_dynamic) counts.dynamic += 1;
    if (q.dang_toan) {
      topicCounts.set(q.dang_toan, (topicCounts.get(q.dang_toan) ?? 0) + 1);
    }
  }

  const topicSummary = [...topicCounts.entries()].map(([slug, count]) => ({
    slug,
    lessonName: formatDangToanToLessonName(slug),
    count,
  }));

  return {
    title,
    ...(suggestedGrade ? { suggestedGrade } : {}),
    ...(suggestedChapter ? { suggestedChapter } : {}),
    questions,
    topicSummary,
    counts,
    warnings,
  };
}

export function buildD1BankImportPayload(
  parsed: D1BankImportParseResult,
  defaults: {
    grade: string;
    chapter: string;
    lesson: string;
    questionType: string;
    source?: string;
    forceDynamicAll?: boolean;
  },
) {
  const defaultLesson = defaults.lesson.trim();
  const defaultQuestionType = defaults.questionType.trim();
  const resolvedSource = (defaults.source?.trim() || parsed.title.trim()).slice(0, 200);

  return {
    grade: defaults.grade.trim() || parsed.suggestedGrade || 'Toán 9',
    chapter: defaults.chapter.trim() || parsed.suggestedChapter || 'Học kỳ 1',
    lesson: defaultLesson,
    ...(defaultQuestionType ? { questionType: defaultQuestionType } : {}),
    ...(resolvedSource ? { source: resolvedSource } : {}),
    questions: parsed.questions.map((q) => {
      const resolvedLesson =
        q.lesson || defaultLesson || (q.dang_toan ? formatDangToanToLessonName(q.dang_toan) : '');
      const resolvedQuestionType = defaultQuestionType || q.dang_toan || '';
      const isDynamic = Boolean(defaults.forceDynamicAll || q.is_dynamic);

      return {
        type: q.type,
        question: q.question,
        ...(q.type === 'mcq' || q.type === 'msq'
          ? {
              option_a: q.option_a,
              option_b: q.option_b,
              option_c: q.option_c,
              option_d: q.option_d,
            }
          : {}),
        correct_option: q.correct_option,
        explanation: q.explanation,
        difficulty: q.difficulty,
        is_dynamic: isDynamic,
        ...(q.grade ? { grade: q.grade } : {}),
        ...(q.chapter ? { chapter: q.chapter } : {}),
        ...(resolvedLesson ? { lesson: resolvedLesson } : {}),
        ...(resolvedQuestionType ? { questionType: resolvedQuestionType } : {}),
      };
    }),
  };
}

export function d1RecordToQuizBankQuestion(
  record: BankQuestionRecord,
  fallbackIndex = 0,
): QuizBankQuestion {
  const numericId = /^\d+$/.test(record.id) ? Number(record.id) : -(fallbackIndex + 1);
  const option_a = record.option_a ?? '';
  const option_b = record.option_b ?? '';
  const option_c = record.option_c ?? '';
  const option_d = record.option_d ?? '';
  const correct_option = record.correct_option ?? '';
  const explanation = record.explanation ?? '';

  const isDynamic =
    Boolean(record.isDynamic) ||
    isDynamicQuestionTemplate({
      question: record.question,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option,
      explanation,
      is_dynamic: record.isDynamic,
    });

  const sourceBank: 'd1' | 'teacher' =
    record.bankScope === 'teacher' || record.source === TEACHER_PRIVATE_BANK_SOURCE
      ? 'teacher'
      : 'd1';
  const source = record.source?.trim() ? record.source.trim() : undefined;

  return {
    id: numericId,
    rawId: record.id,
    sourceBank,
    ...(source ? { source } : {}),
    question_type_id: record.questionTypeId ?? 0,
    type: record.type,
    question: record.question,
    option_a,
    option_b,
    option_c,
    option_d,
    correct_option,
    explanation,
    difficulty: record.difficulty,
    isDynamic,
    tags: [],
    ...(record.grade ? { subjectName: record.grade } : {}),
    ...(record.chapter ? { chapterName: record.chapter } : {}),
    ...(record.lesson ? { lessonName: record.lesson } : {}),
    ...(record.questionType ? { questionTypeName: record.questionType } : {}),
    createdAt: record.createdAt,
  };
}

export interface D1BankScope {
  grade?: string;
  chapter?: string;
  lesson?: string;
  questionType?: string;
}

export interface D1TreeQuestionTypeNode {
  path: string;
  name: string;
  count: number;
  scope: D1BankScope;
}

export interface D1TreeLessonNode {
  path: string;
  name: string;
  count: number;
  scope: D1BankScope;
  questionTypes: D1TreeQuestionTypeNode[];
}

export interface D1TreeChapterNode {
  path: string;
  name: string;
  count: number;
  scope: D1BankScope;
  lessons: D1TreeLessonNode[];
}

export interface D1TreeGradeNode {
  path: string;
  name: string;
  count: number;
  scope: D1BankScope;
  chapters: D1TreeChapterNode[];
}

function compareGradeNames(a: string, b: string): number {
  const numA = /\b(1[0-2]|[1-9])\b/.exec(a)?.[1];
  const numB = /\b(1[0-2]|[1-9])\b/.exec(b)?.[1];
  if (numA && numB) return Number(numA) - Number(numB);
  if (numA) return -1;
  if (numB) return 1;
  return a.localeCompare(b, 'vi');
}

export function buildD1SidebarTree(items: readonly BankQuestionRecord[]): D1TreeGradeNode[] {
  interface QtAccum {
    name: string;
    count: number;
  }
  interface LessonAccum {
    name: string;
    count: number;
    qTypes: Map<string, QtAccum>;
  }
  interface ChapterAccum {
    name: string;
    count: number;
    lessons: Map<string, LessonAccum>;
  }
  interface GradeAccum {
    name: string;
    count: number;
    chapters: Map<string, ChapterAccum>;
  }

  const gradeMap = new Map<string, GradeAccum>();

  for (const item of items) {
    const gradeName = item.grade.trim() || 'Khác';
    const chapterName = item.chapter.trim() || 'Chung';
    const lessonName = item.lesson.trim() || 'Chung';
    const qtName = (item.questionType ?? '').trim();

    let gradeNode = gradeMap.get(gradeName);
    if (!gradeNode) {
      gradeNode = { name: gradeName, count: 0, chapters: new Map() };
      gradeMap.set(gradeName, gradeNode);
    }
    gradeNode.count += 1;

    let chapterNode = gradeNode.chapters.get(chapterName);
    if (!chapterNode) {
      chapterNode = { name: chapterName, count: 0, lessons: new Map() };
      gradeNode.chapters.set(chapterName, chapterNode);
    }
    chapterNode.count += 1;

    let lessonNode = chapterNode.lessons.get(lessonName);
    if (!lessonNode) {
      lessonNode = { name: lessonName, count: 0, qTypes: new Map() };
      chapterNode.lessons.set(lessonName, lessonNode);
    }
    lessonNode.count += 1;

    if (qtName) {
      let qtNode = lessonNode.qTypes.get(qtName);
      if (!qtNode) {
        qtNode = { name: qtName, count: 0 };
        lessonNode.qTypes.set(qtName, qtNode);
      }
      qtNode.count += 1;
    }
  }

  return [...gradeMap.values()]
    .sort((a, b) => compareGradeNames(a.name, b.name))
    .map((g) => {
      const gPath = `d1-g:${g.name}`;
      return {
        path: gPath,
        name: g.name,
        count: g.count,
        scope: { grade: g.name },
        chapters: [...g.chapters.values()]
          .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
          .map((c) => {
            const cPath = `${gPath}|c:${c.name}`;
            return {
              path: cPath,
              name: c.name,
              count: c.count,
              scope: { grade: g.name, chapter: c.name },
              lessons: [...c.lessons.values()]
                .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
                .map((l) => {
                  const lPath = `${cPath}|l:${l.name}`;
                  return {
                    path: lPath,
                    name: l.name,
                    count: l.count,
                    scope: { grade: g.name, chapter: c.name, lesson: l.name },
                    questionTypes: [...l.qTypes.values()]
                      .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
                      .map((qt) => ({
                        path: `${lPath}|qt:${qt.name}`,
                        name: qt.name,
                        count: qt.count,
                        scope: {
                          grade: g.name,
                          chapter: c.name,
                          lesson: l.name,
                          questionType: qt.name,
                        },
                      })),
                  };
                }),
            };
          }),
      };
    });
}
