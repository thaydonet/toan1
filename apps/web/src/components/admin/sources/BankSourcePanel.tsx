import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import type {
  BankQuestionRecord,
  BankScope,
  ExamDifficulty,
  ExamQuestion,
  ExamQuestionType,
} from '@toan1/shared';
import { ExternalLink, Plus, Shuffle, Sparkles, Upload } from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import {
  computeTotalStats,
  createEmptySelection,
  groupD1BankQuestions,
  hasSelection,
  pickRandomQuestionsByMode,
  QUESTION_MODES,
  sortQuestionsByMode,
  sumSelection,
  validateSelectionConfig,
  type BankReplacementContext,
  type BankReplacementGroup,
  type QuestionMode,
  type SelectionState,
} from '../../../lib/exam/bankRandomBuilder';
import { D1_BANK_GRADES, parseD1BankImportJson } from '../../../lib/exam/d1BankImport';
import { parseLenientQuizJson } from '../../../lib/exam/lenientQuizParser';
import {
  clearQuizBankCache,
  detectGradeFromSubjectName,
  fetchAllQuizBankQuestionsByType,
  fetchQuizBankChapters,
  fetchQuizBankLessons,
  fetchQuizBankQuestionTypes,
  fetchQuizBankSubjects,
  fetchQuizBankTypeCounts,
  normalizeMsqCorrectOption,
  toExamQuestion,
  type QuizBankChapter,
  type QuizBankLesson,
  type QuizBankQuestionType,
  type QuizBankSubject,
} from '../../../lib/exam/quizbankApi';

interface BankSourcePanelProps {
  isAdmin?: boolean;
  currentUserName?: string;
  onImportQuestions: (
    questions: ExamQuestion[],
    titleHint: string,
    gradeHint: string,
    replacementContext?: BankReplacementContext,
  ) => void;
  onOpenFullBank?: () => void;
}

const D1_EXAM_TERMS = [
  'Học kỳ 1',
  'Học kỳ 2',
  'Giữa học kỳ 1',
  'Giữa học kỳ 2',
  'Ôn tập / Chuyên đề',
] as const;

const MODE_LABELS: Record<QuestionMode, string> = {
  mcq: 'Trắc nghiệm',
  msq: 'Đúng - Sai',
  sa: 'Trả lời ngắn',
  tl: 'Tự luận',
};

const MODE_SHORT_LABELS: Record<QuestionMode, string> = {
  mcq: 'TN',
  msq: 'Đ-S',
  sa: 'TLN',
  tl: 'TL',
};

function resolveD1GradeHint(gradeLabel: string): string {
  const match = /\b(1[0-2]|[1-9])\b/.exec(gradeLabel);
  return match?.[1] ? `Lớp ${match[1]}` : 'Khác';
}

function toD1ExamQuestion(item: BankQuestionRecord, bankLabel: string): ExamQuestion {
  const numericBankId = /^\d+$/.test(item.id) ? Number.parseInt(item.id, 10) : undefined;
  return {
    id: item.id,
    type: item.type,
    question: item.question,
    option_a: item.option_a,
    option_b: item.option_b,
    option_c: item.option_c,
    option_d: item.option_d,
    correct_option: item.correct_option,
    explanation: item.explanation,
    difficulty: item.difficulty,
    source_bank: 'd1',
    ...(numericBankId !== undefined ? { bank_question_id: numericBankId } : {}),
    ...(item.isDynamic ? { is_dynamic: true } : {}),
    source: [item.grade, item.chapter, item.lesson].filter(Boolean).join(' · ') || bankLabel,
  };
}

interface ModeInputProps {
  mode: QuestionMode;
  label: string;
  value: number;
  max: number;
  onChange: (val: string) => void;
}

function ModeInput({ mode, label, value, max, onChange }: ModeInputProps) {
  const isError = value > max;
  const inputClasses = [
    isError ? 'is-error' : '',
    !isError && value > 0 ? `is-active is-${mode}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="admin-bank-mode-input">
      <span className="admin-bank-mode-label">{label}</span>
      <input
        type="number"
        min={0}
        className={inputClasses || undefined}
        value={value > 0 ? value : ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="-"
        disabled={max === 0 && value === 0}
        title={`Có sẵn: ${max}`}
        aria-label={`${label} (có sẵn ${max})`}
      />
      <span className={`admin-bank-mode-max ${isError ? 'is-error' : max === 0 ? 'is-zero' : ''}`}>
        /{max}
      </span>
    </div>
  );
}

export function BankSourcePanel({
  isAdmin = false,
  currentUserName = '',
  onImportQuestions,
  onOpenFullBank,
}: BankSourcePanelProps) {
  const [sourceMode, setSourceMode] = useState<'d1' | 'teacher'>('d1');
  const [quizTitle, setQuizTitle] = useState('Đề thi ngẫu nhiên');
  const [statusMsg, setStatusMsg] = useState('');

  const isTeacherBank = !isAdmin && sourceMode === 'teacher';
  const localBankLabel = isTeacherBank ? 'Ngân hàng GV' : 'Ngân hàng D1';
  const canManageLocalBank = (!isAdmin && isTeacherBank) || (sourceMode === 'd1' && isAdmin);
  const localGradeList = D1_BANK_GRADES;

  // ---------------- Shared Cloudflare D1 4-level builder state ----------------
  const [mysqlSubjects, setMysqlSubjects] = useState<QuizBankSubject[]>([]);
  const [mysqlChapters, setMysqlChapters] = useState<QuizBankChapter[]>([]);
  const [mysqlLessons, setMysqlLessons] = useState<QuizBankLesson[]>([]);
  const [mysqlAvailableTypes, setMysqlAvailableTypes] = useState<QuizBankQuestionType[]>([]);

  const [mysqlSubjectId, setMysqlSubjectId] = useState<number>(0);
  const [mysqlChapterId, setMysqlChapterId] = useState<number>(0);
  const [mysqlLessonId, setMysqlLessonId] = useState<number>(0);

  const [mysqlSelectionConfig, setMysqlSelectionConfig] = useState<Record<string, SelectionState>>(
    {},
  );
  const [mysqlDetailedCounts, setMysqlDetailedCounts] = useState<Record<string, SelectionState>>(
    {},
  );
  const [mysqlTypeDetailsCache, setMysqlTypeDetailsCache] = useState<
    Record<string, { name: string; subtitle: string; subjectName: string }>
  >({});

  const [isLoadingMysqlFilters, setIsLoadingMysqlFilters] = useState(false);
  const [isGeneratingMysql, setIsGeneratingMysql] = useState(false);
  const [mysqlError, setMysqlError] = useState('');
  const [mysqlSuccess, setMysqlSuccess] = useState('');

  // ---------------- D1 (Toán 1–9) state ----------------
  const [d1Items, setD1Items] = useState<BankQuestionRecord[]>([]);
  const [loadingD1, setLoadingD1] = useState(false);
  const [d1GradeFilter, setD1GradeFilter] = useState<string>('all');
  const [d1TermFilter, setD1TermFilter] = useState<string>('all');
  const [d1SelectionConfig, setD1SelectionConfig] = useState<Record<string, SelectionState>>({});
  const [isGeneratingD1, setIsGeneratingD1] = useState(false);
  const [d1Error, setD1Error] = useState('');
  const [d1Success, setD1Success] = useState('');

  // ---------------- Add to D1 bank form (Toán 1–9 · Học kỳ 1, 2) ----------------
  const [showAddD1, setShowAddD1] = useState(false);
  const [addMode, setAddMode] = useState<'single' | 'json'>('single');
  const [newGrade, setNewGrade] = useState<string>('Toán 12');
  const [newTerm, setNewTerm] = useState<string>('Học kỳ 1');
  const [newLesson, setNewLesson] = useState('');
  const [newQuestionType, setNewQuestionType] = useState('');
  const [newType, setNewType] = useState<ExamQuestionType>('mcq');
  const [newDifficulty, setNewDifficulty] = useState<ExamDifficulty>('medium');
  const [newQuestion, setNewQuestion] = useState('');
  const [newOptA, setNewOptA] = useState('');
  const [newOptB, setNewOptB] = useState('');
  const [newOptC, setNewOptC] = useState('');
  const [newOptD, setNewOptD] = useState('');
  const [newCorrect, setNewCorrect] = useState('A');
  const [newExpl, setNewExpl] = useState('');
  const [bulkJsonText, setBulkJsonText] = useState('');
  const [bulkJsonFileName, setBulkJsonFileName] = useState('');

  // 1. Load D1 subjects when in shared d1 mode
  const reloadD1Hierarchy = useCallback(async () => {
    clearQuizBankCache();
    setMysqlError('');
    try {
      const list = await fetchQuizBankSubjects(true);
      setMysqlSubjects(list);
      if (mysqlSubjectId) {
        const chaps = await fetchQuizBankChapters(mysqlSubjectId);
        setMysqlChapters(chaps);
      }
      if (mysqlChapterId) {
        const lessons = await fetchQuizBankLessons(mysqlChapterId);
        setMysqlLessons(lessons);
      }
      if (mysqlLessonId) {
        const types = await fetchQuizBankQuestionTypes(mysqlLessonId);
        setMysqlAvailableTypes(types);
        const countEntries = await Promise.all(
          types.map(async (t) => {
            try {
              const counts = await fetchQuizBankTypeCounts(t.id, true);
              return [String(t.id), counts] as const;
            } catch {
              return [String(t.id), createEmptySelection()] as const;
            }
          }),
        );
        setMysqlDetailedCounts((prev) => {
          const next = { ...prev };
          for (const [idStr, counts] of countEntries) next[idStr] = counts;
          return next;
        });
      }
    } catch (err) {
      setMysqlError(
        err instanceof Error ? err.message : 'Không tải được danh sách môn học từ Ngân hàng D1.',
      );
    }
  }, [mysqlSubjectId, mysqlChapterId, mysqlLessonId]);

  useEffect(() => {
    if (sourceMode !== 'd1' || mysqlSubjects.length > 0) return;
    let active = true;
    void fetchQuizBankSubjects()
      .then((list) => {
        if (active) setMysqlSubjects(list);
      })
      .catch((err) => {
        if (active) {
          setMysqlError(
            err instanceof Error
              ? err.message
              : 'Không tải được danh sách môn học từ Ngân hàng D1.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [sourceMode, mysqlSubjects.length]);

  // 2. Load MySQL chapters when subject changes
  useEffect(() => {
    setMysqlChapterId(0);
    setMysqlLessonId(0);
    setMysqlLessons([]);
    setMysqlAvailableTypes([]);
    if (!mysqlSubjectId) {
      setMysqlChapters([]);
      return;
    }
    let active = true;
    setIsLoadingMysqlFilters(true);
    setMysqlError('');
    void fetchQuizBankChapters(mysqlSubjectId)
      .then((list) => {
        if (active) setMysqlChapters(list);
      })
      .catch((err) => {
        if (active) {
          setMysqlChapters([]);
          setMysqlError(err instanceof Error ? err.message : 'Không tải được danh sách chương.');
        }
      })
      .finally(() => {
        if (active) setIsLoadingMysqlFilters(false);
      });
    return () => {
      active = false;
    };
  }, [mysqlSubjectId]);

  // 3. Load MySQL lessons when chapter changes
  useEffect(() => {
    setMysqlLessonId(0);
    setMysqlAvailableTypes([]);
    if (!mysqlChapterId) {
      setMysqlLessons([]);
      return;
    }
    let active = true;
    setIsLoadingMysqlFilters(true);
    setMysqlError('');
    void fetchQuizBankLessons(mysqlChapterId)
      .then((list) => {
        if (active) setMysqlLessons(list);
      })
      .catch((err) => {
        if (active) {
          setMysqlLessons([]);
          setMysqlError(err instanceof Error ? err.message : 'Không tải được danh sách bài học.');
        }
      })
      .finally(() => {
        if (active) setIsLoadingMysqlFilters(false);
      });
    return () => {
      active = false;
    };
  }, [mysqlChapterId]);

  const currentMysqlSubjectName = mysqlSubjects.find((s) => s.id === mysqlSubjectId)?.name ?? '';
  const currentMysqlChapterName = mysqlChapters.find((c) => c.id === mysqlChapterId)?.name ?? '';
  const currentMysqlLessonName = mysqlLessons.find((l) => l.id === mysqlLessonId)?.name ?? '';

  // 4. Load MySQL question types & counts when lesson changes
  useEffect(() => {
    if (!mysqlLessonId) {
      setMysqlAvailableTypes([]);
      return;
    }
    let active = true;
    setIsLoadingMysqlFilters(true);
    setMysqlError('');

    const loadTypesAndCounts = async () => {
      try {
        const types = await fetchQuizBankQuestionTypes(mysqlLessonId);
        if (!active) return;
        setMysqlAvailableTypes(types);

        const subtitle = [currentMysqlSubjectName, currentMysqlChapterName, currentMysqlLessonName]
          .filter(Boolean)
          .join(' › ');
        setMysqlTypeDetailsCache((prev) => {
          const next = { ...prev };
          for (const t of types) {
            next[String(t.id)] = {
              name: t.name,
              subtitle,
              subjectName: currentMysqlSubjectName,
            };
          }
          return next;
        });

        const countEntries = await Promise.all(
          types.map(async (t) => {
            try {
              const counts = await fetchQuizBankTypeCounts(t.id);
              return [String(t.id), counts] as const;
            } catch {
              return [String(t.id), createEmptySelection()] as const;
            }
          }),
        );
        if (!active) return;

        setMysqlDetailedCounts((prev) => {
          const next = { ...prev };
          for (const [idStr, counts] of countEntries) {
            next[idStr] = counts;
          }
          return next;
        });
      } catch (err) {
        if (active) {
          setMysqlAvailableTypes([]);
          setMysqlError(err instanceof Error ? err.message : 'Không tải được dạng toán.');
        }
      } finally {
        if (active) setIsLoadingMysqlFilters(false);
      }
    };

    void loadTypesAndCounts();
    return () => {
      active = false;
    };
  }, [mysqlLessonId, currentMysqlSubjectName, currentMysqlChapterName, currentMysqlLessonName]);

  // Load D1 / Ngân hàng GV items
  const loadD1Bank = useCallback(async (scope: BankScope) => {
    setLoadingD1(true);
    setD1Error('');
    try {
      const res = await apiRequest<{ items: BankQuestionRecord[] }>(
        `/api/v1/admin/bank?scope=${scope}`,
      );
      setD1Items(res.items ?? []);
    } catch (err) {
      setD1Items([]);
      setD1Error(
        err instanceof Error
          ? err.message
          : `Không tải được ${scope === 'teacher' ? 'Ngân hàng GV' : 'Ngân hàng D1'}.`,
      );
    } finally {
      setLoadingD1(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin && sourceMode === 'teacher') {
      setSourceMode('d1');
      return;
    }
    if (sourceMode === 'teacher') {
      setD1GradeFilter('all');
      setD1TermFilter('all');
      setD1SelectionConfig({});
      setD1Success('');
      setShowAddD1(false);
      void loadD1Bank('teacher');
    } else {
      setShowAddD1(false);
    }
  }, [isAdmin, sourceMode, loadD1Bank]);

  // ---------------- MySQL Selection Helpers ----------------
  const handleMysqlQuantityChange = (typeId: number, mode: QuestionMode, rawVal: string) => {
    const num = Number.parseInt(rawVal, 10);
    const safeNum = Number.isNaN(num) || num < 0 ? 0 : num;
    const key = String(typeId);
    setMysqlError('');
    setMysqlSuccess('');
    setMysqlSelectionConfig((prev) => {
      const current = prev[key] ?? createEmptySelection();
      return {
        ...prev,
        [key]: { ...current, [mode]: safeNum },
      };
    });
  };

  const clearMysqlSelectionItem = (key: string) => {
    setMysqlError('');
    setMysqlSuccess('');
    setMysqlSelectionConfig((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const mysqlSelectedList = useMemo(
    () =>
      Object.entries(mysqlSelectionConfig)
        .filter(([, state]) => hasSelection(state))
        .map(([key, state]) => ({ key, state })),
    [mysqlSelectionConfig],
  );

  const mysqlStats = useMemo(() => computeTotalStats(mysqlSelectionConfig), [mysqlSelectionConfig]);

  const handleCreateMysqlQuiz = async () => {
    if (mysqlStats.total === 0) {
      setMysqlError('Vui lòng chọn ít nhất 1 câu hỏi.');
      return;
    }

    const nameMap: Record<string, string> = {};
    for (const [key, detail] of Object.entries(mysqlTypeDetailsCache)) {
      nameMap[key] = detail.name;
    }
    const validationErr = validateSelectionConfig(
      mysqlSelectionConfig,
      mysqlDetailedCounts,
      nameMap,
    );
    if (validationErr) {
      setMysqlError(validationErr);
      return;
    }

    const resolvedTitle = quizTitle.trim();
    if (!resolvedTitle) {
      setMysqlError('Vui lòng đặt tên cho đề thi.');
      return;
    }

    setIsGeneratingMysql(true);
    setMysqlError('');
    setMysqlSuccess('');

    try {
      const pickedQuestions: ExamQuestion[] = [];
      const groupsByKey: Record<string, BankReplacementGroup> = {};
      const questionGroupById: Record<string, string> = {};
      let detectedSubject = currentMysqlSubjectName;

      for (const { key, state } of mysqlSelectedList) {
        if (sumSelection(state) <= 0) continue;
        const typeId = Number(key);
        const pool = await fetchAllQuizBankQuestionsByType(typeId, 500);
        const convertedPool = pool.map((q) => toExamQuestion(q, { materializeDynamic: false }));
        const chosen = pickRandomQuestionsByMode(convertedPool, state);
        if (!detectedSubject) {
          detectedSubject =
            mysqlTypeDetailsCache[key]?.subjectName || pool[0]?.subjectName || '';
        }

        const groupKey = `d1:${key}`;
        const groupLabel = mysqlTypeDetailsCache[key]?.name ?? `Dạng #${key}`;
        groupsByKey[groupKey] = {
          key: groupKey,
          label: groupLabel,
          items: convertedPool,
        };
        for (const q of chosen) {
          questionGroupById[q.id] = groupKey;
          pickedQuestions.push(q);
        }
      }

      if (pickedQuestions.length === 0) {
        throw new Error('Không tìm thấy câu hỏi nào phù hợp với lựa chọn của bạn.');
      }

      const ordered = sortQuestionsByMode(pickedQuestions);
      const gradeHint = detectGradeFromSubjectName(detectedSubject);
      onImportQuestions(ordered, resolvedTitle, gradeHint, {
        groupsByKey,
        questionGroupById,
      });
      setMysqlSuccess(
        `✅ Đã chọn ngẫu nhiên ${ordered.length} câu hỏi từ Ngân hàng D1 và nạp vào trình soạn đề bên dưới.`,
      );
    } catch (err) {
      setMysqlError(
        err instanceof Error ? err.message : 'Có lỗi xảy ra khi bốc câu hỏi ngẫu nhiên.',
      );
    } finally {
      setIsGeneratingMysql(false);
    }
  };

  // ---------------- D1 Selection Helpers ----------------
  const d1AllGroups = useMemo(
    () => groupD1BankQuestions(d1Items, { grade: 'all', term: 'all' }),
    [d1Items],
  );

  const d1VisibleGroups = useMemo(
    () => groupD1BankQuestions(d1Items, { grade: d1GradeFilter, term: d1TermFilter }),
    [d1Items, d1GradeFilter, d1TermFilter],
  );

  const d1GroupMap = useMemo(() => {
    const map: Record<string, (typeof d1AllGroups)[number]> = {};
    for (const g of d1AllGroups) {
      map[g.key] = g;
    }
    return map;
  }, [d1AllGroups]);

  const d1GradeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of d1Items) {
      counts[item.grade] = (counts[item.grade] ?? 0) + 1;
    }
    return counts;
  }, [d1Items]);

  const d1ChapterOptions = useMemo(() => {
    const set = new Set<string>([...D1_EXAM_TERMS]);
    for (const item of d1Items) {
      const ch = item.chapter.trim();
      if (ch) set.add(ch);
    }
    return [...set];
  }, [d1Items]);

  const handleD1QuantityChange = (groupKey: string, mode: QuestionMode, rawVal: string) => {
    const num = Number.parseInt(rawVal, 10);
    const safeNum = Number.isNaN(num) || num < 0 ? 0 : num;
    setD1Error('');
    setD1Success('');
    setD1SelectionConfig((prev) => {
      const current = prev[groupKey] ?? createEmptySelection();
      return {
        ...prev,
        [groupKey]: { ...current, [mode]: safeNum },
      };
    });
  };

  const clearD1SelectionItem = (key: string) => {
    setD1Error('');
    setD1Success('');
    setD1SelectionConfig((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const d1SelectedList = useMemo(
    () =>
      Object.entries(d1SelectionConfig)
        .filter(([, state]) => hasSelection(state))
        .map(([key, state]) => ({ key, state })),
    [d1SelectionConfig],
  );

  const d1Stats = useMemo(() => computeTotalStats(d1SelectionConfig), [d1SelectionConfig]);

  const handleCreateD1Quiz = () => {
    if (d1Stats.total === 0) {
      setD1Error('Vui lòng chọn ít nhất 1 câu hỏi.');
      return;
    }

    const availableCounts: Record<string, SelectionState> = {};
    const nameMap: Record<string, string> = {};
    for (const g of d1AllGroups) {
      availableCounts[g.key] = g.counts;
      nameMap[g.key] = g.title;
    }

    const validationErr = validateSelectionConfig(d1SelectionConfig, availableCounts, nameMap);
    if (validationErr) {
      setD1Error(validationErr);
      return;
    }

    const resolvedTitle = quizTitle.trim();
    if (!resolvedTitle) {
      setD1Error('Vui lòng đặt tên cho đề thi.');
      return;
    }

    setIsGeneratingD1(true);
    setD1Error('');
    setD1Success('');

    try {
      const pickedQuestions: ExamQuestion[] = [];
      const groupsByKey: Record<string, BankReplacementGroup> = {};
      const questionGroupById: Record<string, string> = {};
      let detectedGrade = d1GradeFilter !== 'all' ? resolveD1GradeHint(d1GradeFilter) : 'Khác';

      for (const { key, state } of d1SelectedList) {
        const group = d1GroupMap[key];
        if (!group) continue;
        if (detectedGrade === 'Khác') {
          detectedGrade = resolveD1GradeHint(group.grade);
        }
        const convertedPool = group.items.map((q) => toD1ExamQuestion(q, localBankLabel));
        const chosen = pickRandomQuestionsByMode(convertedPool, state);

        const groupKey = `${sourceMode}:${key}`;
        groupsByKey[groupKey] = {
          key: groupKey,
          label: group.title,
          items: convertedPool,
        };
        for (const q of chosen) {
          questionGroupById[q.id] = groupKey;
          pickedQuestions.push(q);
        }
      }

      if (pickedQuestions.length === 0) {
        throw new Error(`Không tìm thấy câu hỏi ${localBankLabel} phù hợp với lựa chọn của bạn.`);
      }

      const ordered = sortQuestionsByMode(pickedQuestions);
      onImportQuestions(ordered, resolvedTitle, detectedGrade, {
        groupsByKey,
        questionGroupById,
      });
      setD1Success(
        `✅ Đã chọn ngẫu nhiên ${ordered.length} câu hỏi từ ${localBankLabel} và nạp vào trình soạn đề bên dưới.`,
      );
    } catch (err) {
      setD1Error(
        err instanceof Error
          ? err.message
          : `Có lỗi xảy ra khi bốc câu hỏi ngẫu nhiên từ ${localBankLabel}.`,
      );
    } finally {
      setIsGeneratingD1(false);
    }
  };

  // ---------------- Add to D1 Handlers ----------------
  const handleBulkJsonFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setBulkJsonFileName(file.name);
    setBulkJsonText(text);
    setStatusMsg('');
  };

  const parsedBulkPreview = useMemo(() => {
    if (addMode !== 'json' || !bulkJsonText.trim()) return null;
    return parseLenientQuizJson(bulkJsonText);
  }, [addMode, bulkJsonText]);

  const handleSaveToD1Bank = async () => {
    if (!canManageLocalBank) return;
    const targetScope: BankScope = sourceMode === 'teacher' ? 'teacher' : 'd1';
    const targetLabel = targetScope === 'teacher' ? 'Ngân hàng GV' : 'Ngân hàng D1';

    if (addMode === 'json') {
      if (!bulkJsonText.trim()) {
        setStatusMsg('Vui lòng dán nội dung JSON hoặc chọn file .json.');
        return;
      }
      const recovered = parseLenientQuizJson(bulkJsonText);
      if (recovered.questions.length === 0) {
        setStatusMsg(`❌ ${recovered.warnings[0] || 'Không đọc được câu hỏi từ JSON.'}`);
        return;
      }

      setStatusMsg(`Đang lưu ${recovered.questions.length} câu vào ${targetLabel}...`);
      const parsedMeta = parseD1BankImportJson(bulkJsonText);
      const resolvedSource = (bulkJsonFileName.trim() || parsedMeta.title.trim()).slice(0, 200);
      try {
        const res = await apiRequest<{ insertedCount: number }>('/api/v1/admin/bank', {
          method: 'POST',
          body: {
            scope: targetScope,
            grade: newGrade,
            chapter: newTerm.trim(),
            lesson: newLesson.trim(),
            ...(newQuestionType.trim() ? { questionType: newQuestionType.trim() } : {}),
            ...(resolvedSource ? { source: resolvedSource } : {}),
            questions: recovered.questions.map((q) => ({
              type: q.type,
              question: q.question,
              ...(q.type === 'mcq' || q.type === 'msq'
                ? {
                    option_a: q.option_a ?? '',
                    option_b: q.option_b ?? '',
                    option_c: q.option_c ?? '',
                    option_d: q.option_d ?? '',
                  }
                : {}),
              correct_option:
                q.type === 'msq'
                  ? normalizeMsqCorrectOption(q.correct_option ?? '')
                  : (q.correct_option ?? ''),
              explanation: q.explanation ?? '',
              difficulty: q.difficulty ?? newDifficulty,
            })),
          },
        });
        setStatusMsg(
          `✅ Đã thêm ${res.insertedCount} câu hỏi (${newGrade} · ${newTerm}) vào ${targetLabel}!`,
        );
        setBulkJsonText('');
        setBulkJsonFileName('');
        setShowAddD1(false);
        if (targetScope === 'teacher') {
          await loadD1Bank('teacher');
        } else {
          await reloadD1Hierarchy();
        }
      } catch (err) {
        setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Lỗi lưu câu hỏi'}`);
      }
      return;
    }

    if (!newQuestion.trim()) {
      setStatusMsg('Vui lòng nhập nội dung câu hỏi.');
      return;
    }
    setStatusMsg(`Đang lưu vào ${targetLabel}...`);
    try {
      const normalizedCorrect =
        newType === 'msq' ? normalizeMsqCorrectOption(newCorrect) : newCorrect.trim();
      await apiRequest('/api/v1/admin/bank', {
        method: 'POST',
        body: {
          scope: targetScope,
          grade: newGrade,
          chapter: newTerm,
          lesson: newLesson.trim(),
          ...(newQuestionType.trim() ? { questionType: newQuestionType.trim() } : {}),
          questions: [
            {
              type: newType,
              question: newQuestion.trim(),
              ...(newType === 'mcq' || newType === 'msq'
                ? {
                    option_a: newOptA,
                    option_b: newOptB,
                    option_c: newOptC,
                    option_d: newOptD,
                  }
                : {}),
              correct_option: normalizedCorrect,
              explanation: newExpl.trim(),
              difficulty: newDifficulty,
            },
          ],
        },
      });
      setStatusMsg(`✅ Đã thêm câu hỏi (${newGrade} · ${newTerm}) vào ${targetLabel}!`);
      setNewQuestion('');
      setNewOptA('');
      setNewOptB('');
      setNewOptC('');
      setNewOptD('');
      setNewExpl('');
      setShowAddD1(false);
      if (targetScope === 'teacher') {
        await loadD1Bank('teacher');
      } else {
        await reloadD1Hierarchy();
      }
    } catch (err) {
      setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Lỗi lưu câu hỏi'}`);
    }
  };

  return (
    <div className="admin-card">
      <div className="admin-q-head">
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`admin-btn ${sourceMode === 'd1' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setSourceMode('d1')}
          >
            ☁️ Ngân hàng D1
          </button>
          {!isAdmin && (
            <button
              type="button"
              className={`admin-btn ${sourceMode === 'teacher' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
              onClick={() => setSourceMode('teacher')}
            >
              👩‍🏫 Ngân hàng GV
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {onOpenFullBank && (
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={onOpenFullBank}
            >
              <ExternalLink size={14} /> Mở toàn màn hình Ngân hàng →
            </button>
          )}
          {canManageLocalBank && (
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => setShowAddD1((v) => !v)}
            >
              <Plus size={14} />{' '}
              {isTeacherBank ? 'Thêm câu vào Ngân hàng GV' : 'Thêm câu vào Ngân hàng D1'}
            </button>
          )}
        </div>
      </div>

      {statusMsg && <div className="admin-alert is-warning">{statusMsg}</div>}

      {showAddD1 && canManageLocalBank && (
        <div
          style={{
            padding: '0.9rem',
            borderRadius: '0.85rem',
            background: '#f4faf6',
            border: '1.5px solid #9cccb2',
            marginBottom: '0.9rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <strong style={{ fontSize: '0.92rem', color: '#13261f' }}>
              {isTeacherBank
                ? '👩‍🏫 Tạo câu hỏi Ngân hàng GV (Riêng tư)'
                : '☁️ Tạo câu hỏi Ngân hàng D1 (Toán 1 – Toán 12)'}
            </strong>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                type="button"
                className={`admin-btn ${addMode === 'single' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
                style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                onClick={() => setAddMode('single')}
              >
                Nhập 1 câu
              </button>
              <button
                type="button"
                className={`admin-btn ${addMode === 'json' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
                style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                onClick={() => setAddMode('json')}
              >
                Nhập nhanh nhiều câu (JSON)
              </button>
            </div>
          </div>

          <div className="admin-form-grid">
            <label className="admin-field">
              Cấp lớp / Môn
              <input
                type="text"
                list="d1-panel-grade-options"
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                placeholder="VD: Toán 12, Toán 9, Ôn thi vào 10..."
              />
              <datalist id="d1-panel-grade-options">
                {localGradeList.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </label>
            <label className="admin-field">
              Chương / Chuyên đề / Kỳ thi
              <input
                type="text"
                list="d1-panel-term-options"
                value={newTerm}
                onChange={(e) => setNewTerm(e.target.value)}
                placeholder="VD: Học kỳ 1, Chuyên đề Căn thức, Đề thi thử..."
              />
              <datalist id="d1-panel-term-options">
                {d1ChapterOptions.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </label>
            <label className="admin-field">
              Chủ đề / Bài học
              <input
                value={newLesson}
                onChange={(e) => setNewLesson(e.target.value)}
                placeholder="VD: Phép cộng trong phạm vi 100 / Tam giác đồng dạng"
              />
            </label>
            <label className="admin-field">
              Dạng bài (tuỳ chọn)
              <input
                value={newQuestionType}
                onChange={(e) => setNewQuestionType(e.target.value)}
                placeholder="VD: Tìm x, Tính chu vi, Giải toán có lời văn"
              />
            </label>

            {addMode === 'single' && (
              <>
                <label className="admin-field">
                  Loại câu
                  <select
                    value={newType}
                    onChange={(e) => {
                      const next = e.target.value as ExamQuestionType;
                      setNewType(next);
                      if (next === 'mcq') setNewCorrect('A');
                      else if (next === 'msq') setNewCorrect('a,b');
                      else setNewCorrect('');
                    }}
                  >
                    <option value="mcq">Trắc nghiệm (MCQ)</option>
                    <option value="msq">Đúng / Sai (MSQ)</option>
                    <option value="sa">Trả lời ngắn (SA)</option>
                    <option value="tl">Tự luận (TL)</option>
                  </select>
                </label>
                <label className="admin-field">
                  Mức độ
                  <select
                    value={newDifficulty}
                    onChange={(e) => setNewDifficulty(e.target.value as ExamDifficulty)}
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </label>
                <label className="admin-field">
                  Đáp án đúng
                  <input
                    value={newCorrect}
                    onChange={(e) => setNewCorrect(e.target.value)}
                    placeholder={
                      newType === 'mcq'
                        ? 'A, B, C hoặc D'
                        : newType === 'msq'
                          ? 'VD: a,b hoặc a,c,d'
                          : newType === 'sa'
                            ? 'VD: 15 hoặc 3.5'
                            : 'Gợi ý chấm tự luận (tuỳ chọn)'
                    }
                  />
                </label>
              </>
            )}
          </div>

          {addMode === 'single' ? (
            <>
              <label className="admin-field">
                Nội dung câu hỏi
                <textarea
                  rows={2}
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Ví dụ: Tính $12 + 25 = ?$ hoặc Cho tam giác ABC..."
                />
              </label>
              {(newType === 'mcq' || newType === 'msq') && (
                <div className="admin-form-grid">
                  <label className="admin-field">
                    {newType === 'msq' ? 'Ý a)' : 'A'}{' '}
                    <input value={newOptA} onChange={(e) => setNewOptA(e.target.value)} />
                  </label>
                  <label className="admin-field">
                    {newType === 'msq' ? 'Ý b)' : 'B'}{' '}
                    <input value={newOptB} onChange={(e) => setNewOptB(e.target.value)} />
                  </label>
                  <label className="admin-field">
                    {newType === 'msq' ? 'Ý c)' : 'C'}{' '}
                    <input value={newOptC} onChange={(e) => setNewOptC(e.target.value)} />
                  </label>
                  <label className="admin-field">
                    {newType === 'msq' ? 'Ý d)' : 'D'}{' '}
                    <input value={newOptD} onChange={(e) => setNewOptD(e.target.value)} />
                  </label>
                </div>
              )}
              <label className="admin-field">
                Lời giải
                <textarea rows={2} value={newExpl} onChange={(e) => setNewExpl(e.target.value)} />
              </label>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <span style={{ fontSize: '0.82rem', color: '#374151' }}>
                  Dán mảng JSON hoặc file đề JSON để nạp hàng loạt vào{' '}
                  <strong>
                    {newGrade} · {newTerm}
                  </strong>
                  .
                </span>
                <label
                  className="admin-btn admin-btn-secondary"
                  style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                >
                  <Upload size={13} /> Chọn file .json
                  <input
                    type="file"
                    accept=".json,application/json"
                    hidden
                    onChange={(e) => void handleBulkJsonFile(e)}
                  />
                </label>
              </div>
              <textarea
                rows={5}
                value={bulkJsonText}
                onChange={(e) => {
                  const next = e.target.value;
                  setBulkJsonText(next);
                  if (!next.trim()) setBulkJsonFileName('');
                }}
                placeholder='[{"type":"mcq","question":"$25 + 17 = ?$","option_a":"40","option_b":"42","option_c":"43","option_d":"44","correct_option":"B"}]'
                style={{
                  width: '100%',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '0.65rem',
                  border: '1.5px solid #c4dfcf',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  fontSize: '0.8rem',
                }}
              />
              {parsedBulkPreview && (
                <span
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: parsedBulkPreview.questions.length > 0 ? '#15803d' : '#b91c1c',
                  }}
                >
                  {parsedBulkPreview.questions.length > 0
                    ? `Nhận diện được ${parsedBulkPreview.questions.length} câu hỏi hợp lệ.`
                    : parsedBulkPreview.warnings[0] || 'Chưa nhận diện được câu hỏi.'}
                </span>
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() => void handleSaveToD1Bank()}
            >
              Lưu vào {localBankLabel}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => setShowAddD1(false)}
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {sourceMode === 'd1' ? (
        <div className="admin-bank-builder-grid">
          {/* Column 1: Step 1 - Choose Content */}
          <div className="admin-bank-col-card is-sticky">
            <h3 className="admin-bank-step-title">
              <span className="admin-bank-step-num is-step1">1</span>
              Chọn Nội dung
            </h3>

            <label className="admin-field">
              Cấp lớp / Môn
              <select
                value={mysqlSubjectId || ''}
                onChange={(e) => setMysqlSubjectId(Number(e.target.value) || 0)}
              >
                <option value="">-- Chọn Môn --</option>
                {mysqlSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              Chương
              <select
                value={mysqlChapterId || ''}
                disabled={!mysqlSubjectId}
                onChange={(e) => setMysqlChapterId(Number(e.target.value) || 0)}
              >
                <option value="">-- Chọn Chương --</option>
                {mysqlChapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              Bài học
              <select
                value={mysqlLessonId || ''}
                disabled={!mysqlChapterId}
                onChange={(e) => setMysqlLessonId(Number(e.target.value) || 0)}
              >
                <option value="">-- Chọn Bài học --</option>
                {mysqlLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Column 2: Step 2 - Question Types & Random Counts */}
          <div className="admin-bank-center-col">
            {mysqlSelectedList.length > 0 && (
              <div className="admin-bank-selected-box">
                <div className="admin-bank-selected-head">
                  <h4>
                    <span className="admin-bank-selected-dot" />
                    Các dạng toán đã chọn ({mysqlSelectedList.length})
                  </h4>
                  <button
                    type="button"
                    className="admin-link-btn"
                    onClick={() => {
                      setMysqlSelectionConfig({});
                      setMysqlError('');
                      setMysqlSuccess('');
                    }}
                  >
                    Xóa tất cả
                  </button>
                </div>
                <div className="admin-bank-selected-list">
                  {mysqlSelectedList.map(({ key, state }) => {
                    const detail = mysqlTypeDetailsCache[key];
                    return (
                      <div key={key} className="admin-bank-selected-row">
                        <div className="admin-bank-selected-info">
                          <span className="admin-bank-selected-name">
                            {detail?.name ?? `Dạng #${key}`}
                          </span>
                          {detail?.subtitle && (
                            <span className="admin-bank-selected-sub">{detail.subtitle}</span>
                          )}
                        </div>
                        <div className="admin-bank-selected-pills">
                          {QUESTION_MODES.map((mode) =>
                            state[mode] > 0 ? (
                              <span key={mode} className={`admin-bank-pill is-${mode}`}>
                                {MODE_SHORT_LABELS[mode]}: {state[mode]}
                              </span>
                            ) : null,
                          )}
                          <button
                            type="button"
                            className="admin-bank-remove-btn"
                            title="Bỏ dạng toán này"
                            aria-label={`Bỏ ${detail?.name ?? `Dạng #${key}`}`}
                            onClick={() => clearMysqlSelectionItem(key)}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="admin-bank-col-card">
              <h3 className="admin-bank-step-title">
                <span className="admin-bank-step-num is-step2">2</span>
                Chọn Dạng toán &amp; Số lượng ngẫu nhiên
              </h3>

              {!mysqlLessonId ? (
                <div className="admin-bank-empty">
                  <Sparkles size={30} style={{ color: '#00b06f', opacity: 0.7 }} />
                  <strong>Vui lòng chọn Môn → Chương → Bài học để tiếp tục</strong>
                  <p>
                    Số lượng câu hỏi theo từng dạng sẽ hiển thị tại đây để bạn chọn số câu ngẫu
                    nhiên (không hiển thị danh sách từng câu).
                  </p>
                </div>
              ) : isLoadingMysqlFilters ? (
                <div className="admin-bank-empty">
                  <strong>Đang tải dạng toán và thống kê số lượng câu hỏi...</strong>
                </div>
              ) : mysqlAvailableTypes.length === 0 ? (
                <div className="admin-bank-empty">
                  <strong>Không có dạng toán nào trong bài học này.</strong>
                  <p>Hãy chọn bài học khác ở cột bên trái.</p>
                </div>
              ) : (
                <div className="admin-bank-type-list">
                  {mysqlAvailableTypes.map((type) => {
                    const key = String(type.id);
                    const state = mysqlSelectionConfig[key] ?? createEmptySelection();
                    const counts = mysqlDetailedCounts[key] ?? createEmptySelection();
                    const totalAvail = sumSelection(counts);
                    const isSelected = hasSelection(state);

                    return (
                      <div
                        key={type.id}
                        className={`admin-bank-type-card ${isSelected ? 'is-selected' : ''}`}
                      >
                        <div className="admin-bank-type-head">
                          <div>
                            <h4>{type.name}</h4>
                            {type.description && <p>{type.description}</p>}
                          </div>
                          <span className="admin-bank-type-total">Có sẵn: {totalAvail} câu</span>
                        </div>

                        <div className="admin-bank-mode-row">
                          {QUESTION_MODES.map((mode) => (
                            <ModeInput
                              key={mode}
                              mode={mode}
                              label={MODE_LABELS[mode]}
                              value={state[mode]}
                              max={counts[mode]}
                              onChange={(val) => handleMysqlQuantityChange(type.id, mode, val)}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Column 3: Step 3 - Summary & Generate */}
          <div className="admin-bank-col-card is-sticky">
            <h3 className="admin-bank-step-title">
              <span className="admin-bank-step-num is-step3">3</span>
              Tổng kết
            </h3>

            <div className="admin-bank-summary-rows">
              {QUESTION_MODES.map((mode) => (
                <div key={mode} className={`admin-bank-summary-row is-${mode}`}>
                  <span>{MODE_LABELS[mode]}</span>
                  <span className="admin-bank-summary-badge">{mysqlStats[mode]}</span>
                </div>
              ))}
            </div>

            <div className="admin-bank-summary-total">
              <span>TỔNG CỘNG</span>
              <strong>{mysqlStats.total} câu</strong>
            </div>

            <label className="admin-field">
              Tên đề thi
              <input
                type="text"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Nhập tên đề thi..."
              />
            </label>

            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={isGeneratingMysql || mysqlStats.total === 0}
              onClick={() => void handleCreateMysqlQuiz()}
              style={{ width: '100%', padding: '0.72rem 1rem' }}
            >
              <Shuffle size={16} />
              {isGeneratingMysql
                ? 'Đang bốc câu hỏi ngẫu nhiên...'
                : `Tạo đề ngẫu nhiên (${mysqlStats.total} câu)`}
            </button>

            {mysqlStats.total > 0 && (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={isGeneratingMysql}
                onClick={() => {
                  setMysqlSelectionConfig({});
                  setMysqlError('');
                  setMysqlSuccess('');
                }}
                style={{ width: '100%' }}
              >
                Xóa tất cả lựa chọn
              </button>
            )}

            {mysqlError && (
              <div className="admin-alert is-error" style={{ marginBottom: 0 }}>
                {mysqlError}
              </div>
            )}
            {mysqlSuccess && (
              <div className="admin-alert is-success" style={{ marginBottom: 0 }}>
                {mysqlSuccess}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="admin-bank-builder-grid">
          {/* Column 1: Step 1 - D1 / Teacher Grade & Term */}
          <div className="admin-bank-col-card is-sticky">
            <h3 className="admin-bank-step-title">
              <span className="admin-bank-step-num is-step1">1</span>
              Chọn Nội dung ({isTeacherBank ? 'Ngân hàng GV' : 'D1'})
            </h3>

            {isTeacherBank ? (
              <p
                style={{
                  margin: '0 0 0.6rem',
                  fontSize: '0.78rem',
                  color: '#166534',
                  fontWeight: 600,
                }}
              >
                🔒 Ngân hàng riêng của {currentUserName || 'bạn'}
              </p>
            ) : (
              !isAdmin && (
                <p
                  style={{
                    margin: '0 0 0.6rem',
                    fontSize: '0.78rem',
                    color: '#475569',
                    fontWeight: 600,
                  }}
                >
                  👁️ Chỉ xem &amp; chọn câu hỏi tạo đề
                </p>
              )
            )}

            <label className="admin-field">
              {isTeacherBank ? 'Lớp (Toán 1–12)' : 'Lớp (Toán 1–9)'}
              <select value={d1GradeFilter} onChange={(e) => setD1GradeFilter(e.target.value)}>
                <option value="all">Tất cả lớp ({d1Items.length} câu)</option>
                {localGradeList.map((g) => (
                  <option key={g} value={g}>
                    {g} ({d1GradeCounts[g] ?? 0} câu)
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              Chương / Kỳ thi
              <select value={d1TermFilter} onChange={(e) => setD1TermFilter(e.target.value)}>
                <option value="all">Tất cả chương / kỳ thi</option>
                {d1ChapterOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Column 2: Step 2 - D1 Groups & Counts */}
          <div className="admin-bank-center-col">
            {d1SelectedList.length > 0 && (
              <div className="admin-bank-selected-box">
                <div className="admin-bank-selected-head">
                  <h4>
                    <span className="admin-bank-selected-dot" />
                    Các dạng toán {isTeacherBank ? 'GV' : 'D1'} đã chọn ({d1SelectedList.length})
                  </h4>
                  <button
                    type="button"
                    className="admin-link-btn"
                    onClick={() => {
                      setD1SelectionConfig({});
                      setD1Error('');
                      setD1Success('');
                    }}
                  >
                    Xóa tất cả
                  </button>
                </div>
                <div className="admin-bank-selected-list">
                  {d1SelectedList.map(({ key, state }) => {
                    const group = d1GroupMap[key];
                    return (
                      <div key={key} className="admin-bank-selected-row">
                        <div className="admin-bank-selected-info">
                          <span className="admin-bank-selected-name">
                            {group?.title ?? `Nhóm câu hỏi ${isTeacherBank ? 'GV' : 'D1'}`}
                          </span>
                          {group?.subtitle && (
                            <span className="admin-bank-selected-sub">{group.subtitle}</span>
                          )}
                        </div>
                        <div className="admin-bank-selected-pills">
                          {QUESTION_MODES.map((mode) =>
                            state[mode] > 0 ? (
                              <span key={mode} className={`admin-bank-pill is-${mode}`}>
                                {MODE_SHORT_LABELS[mode]}: {state[mode]}
                              </span>
                            ) : null,
                          )}
                          <button
                            type="button"
                            className="admin-bank-remove-btn"
                            title="Bỏ nhóm này"
                            aria-label={`Bỏ ${group?.title ?? 'nhóm câu hỏi'}`}
                            onClick={() => clearD1SelectionItem(key)}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="admin-bank-col-card">
              <h3 className="admin-bank-step-title">
                <span className="admin-bank-step-num is-step2">2</span>
                Chọn Dạng toán &amp; Số lượng ngẫu nhiên
              </h3>

              {loadingD1 ? (
                <div className="admin-bank-empty">
                  <strong>Đang tải thống kê {localBankLabel}...</strong>
                </div>
              ) : d1VisibleGroups.length === 0 ? (
                <div className="admin-bank-empty">
                  <strong>
                    Chưa có câu hỏi {isTeacherBank ? 'GV' : 'D1'} cho bộ lọc hiện tại.
                  </strong>
                  <p>
                    {canManageLocalBank ? (
                      <>
                        Bấm{' '}
                        <strong>
                          +{' '}
                          {isTeacherBank
                            ? 'Thêm câu vào Ngân hàng GV'
                            : 'Thêm câu vào Ngân hàng D1'}
                        </strong>{' '}
                        ở trên để thêm câu hỏi mới.
                      </>
                    ) : (
                      'Chưa có câu hỏi nào trong Ngân hàng D1 cho bộ lọc này.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="admin-bank-type-list">
                  {d1VisibleGroups.map((group) => {
                    const state = d1SelectionConfig[group.key] ?? createEmptySelection();
                    const totalAvail = sumSelection(group.counts);
                    const isSelected = hasSelection(state);

                    return (
                      <div
                        key={group.key}
                        className={`admin-bank-type-card ${isSelected ? 'is-selected' : ''}`}
                      >
                        <div className="admin-bank-type-head">
                          <div>
                            <h4>{group.title}</h4>
                            <p>{group.subtitle}</p>
                          </div>
                          <span className="admin-bank-type-total">Có sẵn: {totalAvail} câu</span>
                        </div>

                        <div className="admin-bank-mode-row">
                          {QUESTION_MODES.map((mode) => (
                            <ModeInput
                              key={mode}
                              mode={mode}
                              label={MODE_LABELS[mode]}
                              value={state[mode]}
                              max={group.counts[mode]}
                              onChange={(val) => handleD1QuantityChange(group.key, mode, val)}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Column 3: Step 3 - Summary & Generate */}
          <div className="admin-bank-col-card is-sticky">
            <h3 className="admin-bank-step-title">
              <span className="admin-bank-step-num is-step3">3</span>
              Tổng kết
            </h3>

            <div className="admin-bank-summary-rows">
              {QUESTION_MODES.map((mode) => (
                <div key={mode} className={`admin-bank-summary-row is-${mode}`}>
                  <span>{MODE_LABELS[mode]}</span>
                  <span className="admin-bank-summary-badge">{d1Stats[mode]}</span>
                </div>
              ))}
            </div>

            <div className="admin-bank-summary-total">
              <span>TỔNG CỘNG</span>
              <strong>{d1Stats.total} câu</strong>
            </div>

            <label className="admin-field">
              Tên đề thi
              <input
                type="text"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Nhập tên đề thi..."
              />
            </label>

            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={isGeneratingD1 || d1Stats.total === 0}
              onClick={handleCreateD1Quiz}
              style={{ width: '100%', padding: '0.72rem 1rem' }}
            >
              <Shuffle size={16} />
              {isGeneratingD1
                ? 'Đang bốc câu hỏi ngẫu nhiên...'
                : `Tạo đề ngẫu nhiên (${d1Stats.total} câu)`}
            </button>

            {d1Stats.total > 0 && (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={isGeneratingD1}
                onClick={() => {
                  setD1SelectionConfig({});
                  setD1Error('');
                  setD1Success('');
                }}
                style={{ width: '100%' }}
              >
                Xóa tất cả lựa chọn
              </button>
            )}

            {d1Error && (
              <div className="admin-alert is-error" style={{ marginBottom: 0 }}>
                {d1Error}
              </div>
            )}
            {d1Success && (
              <div className="admin-alert is-success" style={{ marginBottom: 0 }}>
                {d1Success}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
