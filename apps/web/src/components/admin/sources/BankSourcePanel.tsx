import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import type {
  BankQuestionRecord,
  ExamDifficulty,
  ExamQuestion,
  ExamQuestionType,
} from '@toan1/shared';
import { CheckSquare, ExternalLink, Plus, Shuffle, Square, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import { processDynamicQuestion } from '../../../lib/exam/dynamicQuestionEngine';
import { parseLenientQuizJson } from '../../../lib/exam/lenientQuizParser';
import {
  detectGradeFromSubjectName,
  fetchQuizBankChapters,
  fetchQuizBankLessons,
  fetchQuizBankQuestionsByType,
  fetchQuizBankQuestionTypes,
  fetchQuizBankSubjects,
  fetchRandomQuizBankQuestions,
  normalizeMsqCorrectOption,
  searchQuizBankQuestions,
  toExamQuestion,
  type QuizBankChapter,
  type QuizBankLesson,
  type QuizBankQuestion,
  type QuizBankQuestionType,
  type QuizBankSubject,
} from '../../../lib/exam/quizbankApi';
import ExamMathContent from '../../exam/ExamMathContent';

interface BankSourcePanelProps {
  onImportQuestions: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
  onOpenFullBank?: () => void;
}

const MYSQL_PAGE_SIZE = 20;

const D1_GRADES = [
  'Toán 1',
  'Toán 2',
  'Toán 3',
  'Toán 4',
  'Toán 5',
  'Toán 6',
  'Toán 7',
  'Toán 8',
  'Toán 9',
] as const;

const D1_EXAM_TERMS = [
  'Học kỳ 1',
  'Học kỳ 2',
  'Giữa học kỳ 1',
  'Giữa học kỳ 2',
  'Ôn tập / Chuyên đề',
] as const;

const TYPE_LABELS: Record<ExamQuestionType, string> = {
  mcq: 'Trắc nghiệm',
  msq: 'Đúng / Sai',
  sa: 'Trả lời ngắn',
  tl: 'Tự luận',
};

const DIFF_LABELS: Record<ExamDifficulty, string> = {
  easy: 'Dễ',
  medium: 'TB',
  hard: 'Khó',
};

function resolveD1GradeHint(gradeLabel: string): string {
  const match = /\b([1-9])\b/.exec(gradeLabel);
  return match?.[1] ? `Lớp ${match[1]}` : 'Khác';
}

export function BankSourcePanel({ onImportQuestions, onOpenFullBank }: BankSourcePanelProps) {
  const [sourceMode, setSourceMode] = useState<'mysql' | 'd1'>('mysql');
  const [d1Items, setD1Items] = useState<BankQuestionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [randomCount, setRandomCount] = useState(10);

  // D1 filters & selection
  const [d1GradeFilter, setD1GradeFilter] = useState<string>('all');
  const [d1TermFilter, setD1TermFilter] = useState<string>('all');
  const [d1TypeFilter, setD1TypeFilter] = useState<'all' | ExamQuestionType>('all');
  const [d1DiffFilter, setD1DiffFilter] = useState<'all' | ExamDifficulty>('all');
  const [d1Search, setD1Search] = useState('');
  const [d1SelectedIds, setD1SelectedIds] = useState<Set<string>>(new Set());

  // MySQL (api.hoc.io.vn) state
  const [mysqlSubjects, setMysqlSubjects] = useState<QuizBankSubject[]>([]);
  const [mysqlChapters, setMysqlChapters] = useState<QuizBankChapter[]>([]);
  const [mysqlLessons, setMysqlLessons] = useState<QuizBankLesson[]>([]);
  const [mysqlTypes, setMysqlTypes] = useState<QuizBankQuestionType[]>([]);

  const [mysqlSubjectId, setMysqlSubjectId] = useState<number>(0);
  const [mysqlChapterId, setMysqlChapterId] = useState<number>(0);
  const [mysqlLessonId, setMysqlLessonId] = useState<number>(0);
  const [mysqlQuestionTypeId, setMysqlQuestionTypeId] = useState<number>(0);
  const [mysqlDifficulty, setMysqlDifficulty] = useState<'all' | ExamDifficulty>('all');
  const [mysqlTypeFilter, setMysqlTypeFilter] = useState<'all' | ExamQuestionType>('all');
  const [mysqlDynamicOnly, setMysqlDynamicOnly] = useState(false);
  const [mysqlSearchInput, setMysqlSearchInput] = useState('');
  const [mysqlSubmittedSearch, setMysqlSubmittedSearch] = useState('');
  const [mysqlPage, setMysqlPage] = useState(1);
  const [mysqlTotal, setMysqlTotal] = useState(0);
  const [mysqlItems, setMysqlItems] = useState<QuizBankQuestion[]>([]);
  const [mysqlSelectedMap, setMysqlSelectedMap] = useState<Map<number, QuizBankQuestion>>(
    new Map(),
  );
  const [mysqlError, setMysqlError] = useState('');

  // Add to D1 bank form (Toán 1–9 · Học kỳ 1, 2)
  const [showAddD1, setShowAddD1] = useState(false);
  const [addMode, setAddMode] = useState<'single' | 'json'>('single');
  const [newGrade, setNewGrade] = useState<string>('Toán 1');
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
  const [statusMsg, setStatusMsg] = useState('');

  // Load MySQL subjects once when switching to mysql mode
  useEffect(() => {
    if (sourceMode !== 'mysql' || mysqlSubjects.length > 0) return;
    let active = true;
    void fetchQuizBankSubjects()
      .then((list) => {
        if (active) setMysqlSubjects(list);
      })
      .catch((err) => {
        if (active) {
          setMysqlError(
            err instanceof Error ? err.message : 'Không tải được môn học từ api.hoc.io.vn.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [sourceMode, mysqlSubjects.length]);

  // Cascading hierarchy loaders for MySQL mode
  useEffect(() => {
    setMysqlChapterId(0);
    setMysqlLessonId(0);
    setMysqlQuestionTypeId(0);
    setMysqlLessons([]);
    setMysqlTypes([]);
    if (!mysqlSubjectId) {
      setMysqlChapters([]);
      return;
    }
    let active = true;
    void fetchQuizBankChapters(mysqlSubjectId)
      .then((list) => {
        if (active) setMysqlChapters(list);
      })
      .catch(() => {
        if (active) setMysqlChapters([]);
      });
    return () => {
      active = false;
    };
  }, [mysqlSubjectId]);

  useEffect(() => {
    setMysqlLessonId(0);
    setMysqlQuestionTypeId(0);
    setMysqlTypes([]);
    if (!mysqlChapterId) {
      setMysqlLessons([]);
      return;
    }
    let active = true;
    void fetchQuizBankLessons(mysqlChapterId)
      .then((list) => {
        if (active) setMysqlLessons(list);
      })
      .catch(() => {
        if (active) setMysqlLessons([]);
      });
    return () => {
      active = false;
    };
  }, [mysqlChapterId]);

  useEffect(() => {
    setMysqlQuestionTypeId(0);
    if (!mysqlLessonId) {
      setMysqlTypes([]);
      return;
    }
    let active = true;
    void fetchQuizBankQuestionTypes(mysqlLessonId)
      .then((list) => {
        if (active) setMysqlTypes(list);
      })
      .catch(() => {
        if (active) setMysqlTypes([]);
      });
    return () => {
      active = false;
    };
  }, [mysqlLessonId]);

  const loadMysqlQuestions = useCallback(async () => {
    setLoading(true);
    setMysqlError('');
    try {
      const hasSearchOrFilter =
        Boolean(mysqlSubmittedSearch.trim()) ||
        mysqlDifficulty !== 'all' ||
        mysqlDynamicOnly ||
        !mysqlQuestionTypeId;

      const res = hasSearchOrFilter
        ? await searchQuizBankQuestions({
            q: mysqlSubmittedSearch.trim(),
            subjectId: mysqlSubjectId || undefined,
            chapterId: mysqlChapterId || undefined,
            lessonId: mysqlLessonId || undefined,
            questionTypeId: mysqlQuestionTypeId || undefined,
            difficulty: mysqlDifficulty !== 'all' ? mysqlDifficulty : undefined,
            isDynamic: mysqlDynamicOnly ? true : undefined,
            page: mysqlPage,
            perPage: MYSQL_PAGE_SIZE,
          })
        : await fetchQuizBankQuestionsByType(mysqlQuestionTypeId, {
            page: mysqlPage,
            perPage: MYSQL_PAGE_SIZE,
          });

      setMysqlItems(res.data);
      setMysqlTotal(res.total);
    } catch (err) {
      setMysqlError(
        err instanceof Error ? err.message : 'Không tải được câu hỏi từ api.hoc.io.vn.',
      );
      setMysqlItems([]);
      setMysqlTotal(0);
    } finally {
      setLoading(false);
    }
  }, [
    mysqlSubmittedSearch,
    mysqlSubjectId,
    mysqlChapterId,
    mysqlLessonId,
    mysqlQuestionTypeId,
    mysqlDifficulty,
    mysqlDynamicOnly,
    mysqlPage,
  ]);

  useEffect(() => {
    if (sourceMode === 'mysql') {
      void loadMysqlQuestions();
    }
  }, [sourceMode, loadMysqlQuestions]);

  const loadD1Bank = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: BankQuestionRecord[] }>('/api/v1/admin/bank');
      setD1Items(res.items ?? []);
    } catch {
      setD1Items([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sourceMode === 'd1') {
      void loadD1Bank();
    }
  }, [sourceMode, loadD1Bank]);

  const filteredMysqlItems = useMemo(() => {
    if (mysqlTypeFilter === 'all') return mysqlItems;
    return mysqlItems.filter((item) => item.type === mysqlTypeFilter);
  }, [mysqlItems, mysqlTypeFilter]);

  const d1NormalizedList = useMemo(() => {
    const q = d1Search.trim().toLowerCase();
    return d1Items
      .filter((item) => {
        if (d1GradeFilter !== 'all' && item.grade !== d1GradeFilter) return false;
        if (d1TermFilter !== 'all' && item.chapter !== d1TermFilter) return false;
        if (d1TypeFilter !== 'all' && item.type !== d1TypeFilter) return false;
        if (d1DiffFilter !== 'all' && item.difficulty !== d1DiffFilter) return false;
        if (!q) return true;
        return (
          item.question.toLowerCase().includes(q) ||
          item.grade.toLowerCase().includes(q) ||
          item.chapter.toLowerCase().includes(q) ||
          item.lesson.toLowerCase().includes(q) ||
          (item.questionType ?? '').toLowerCase().includes(q)
        );
      })
      .map((item) => ({
        id: item.id,
        record: item,
        meta: [
          item.grade,
          item.chapter,
          item.lesson,
          item.questionType,
          TYPE_LABELS[item.type],
          DIFF_LABELS[item.difficulty],
        ]
          .filter(Boolean)
          .join(' · '),
        question: {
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
          source:
            [item.grade, item.chapter, item.lesson].filter(Boolean).join(' · ') || 'Ngân hàng D1',
        } satisfies ExamQuestion,
      }));
  }, [d1Items, d1GradeFilter, d1TermFilter, d1TypeFilter, d1DiffFilter, d1Search]);

  const toggleD1Select = (id: string) => {
    setD1SelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleMysqlSelect = (item: QuizBankQuestion) => {
    setMysqlSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.set(item.id, item);
      return next;
    });
  };

  const currentMysqlSubjectName = mysqlSubjects.find((s) => s.id === mysqlSubjectId)?.name ?? '';

  const buildD1ImportMeta = (count: number) => {
    const scopeParts = [
      d1GradeFilter !== 'all' ? d1GradeFilter : 'Toán 1–9',
      d1TermFilter !== 'all' ? d1TermFilter : '',
    ].filter(Boolean);
    const titleHint = `Đề ${scopeParts.join(' - ')} (${count} câu)`;
    const gradeHint = d1GradeFilter !== 'all' ? resolveD1GradeHint(d1GradeFilter) : 'Khác';
    return { titleHint, gradeHint };
  };

  const handleImportSelected = () => {
    if (sourceMode === 'mysql') {
      const chosen = Array.from(mysqlSelectedMap.values()).map((q) =>
        toExamQuestion(q, { materializeDynamic: false }),
      );
      if (chosen.length === 0) return;
      const gradeHint = detectGradeFromSubjectName(currentMysqlSubjectName);
      onImportQuestions(chosen, `Đề từ api.hoc.io.vn (${chosen.length} câu)`, gradeHint);
      return;
    }

    const chosenEntries = d1NormalizedList.filter((item) => d1SelectedIds.has(item.id));
    if (chosenEntries.length === 0) return;
    const chosen = chosenEntries.map((item) => ({ ...item.question }));
    const meta = buildD1ImportMeta(chosen.length);
    const fallbackGrade =
      meta.gradeHint !== 'Khác'
        ? meta.gradeHint
        : resolveD1GradeHint(chosenEntries[0]?.record.grade ?? '');
    onImportQuestions(chosen, meta.titleHint, fallbackGrade);
  };

  const handleRandomPick = async () => {
    if (sourceMode === 'mysql') {
      setLoading(true);
      setMysqlError('');
      try {
        let pickedRaw: QuizBankQuestion[] = [];
        if (mysqlQuestionTypeId > 0) {
          pickedRaw = await fetchRandomQuizBankQuestions({
            questionTypeIds: [mysqlQuestionTypeId],
            difficulty: mysqlDifficulty !== 'all' ? mysqlDifficulty : undefined,
            count: randomCount,
          });
        } else {
          const poolRes = await searchQuizBankQuestions({
            q: mysqlSubmittedSearch.trim(),
            subjectId: mysqlSubjectId || undefined,
            chapterId: mysqlChapterId || undefined,
            lessonId: mysqlLessonId || undefined,
            difficulty: mysqlDifficulty !== 'all' ? mysqlDifficulty : undefined,
            isDynamic: mysqlDynamicOnly ? true : undefined,
            page: 1,
            perPage: Math.min(100, Math.max(40, randomCount * 3)),
          });
          const pool =
            mysqlTypeFilter === 'all'
              ? [...poolRes.data]
              : poolRes.data.filter((q) => q.type === mysqlTypeFilter);
          for (let i = pool.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            const a = pool[i]!;
            const b = pool[j]!;
            pool[i] = b;
            pool[j] = a;
          }
          pickedRaw = pool.slice(0, Math.min(randomCount, pool.length));
        }

        if (pickedRaw.length === 0) {
          setMysqlError('Không tìm thấy câu hỏi phù hợp để bốc ngẫu nhiên.');
          return;
        }
        const examQuestions = pickedRaw.map((q) =>
          toExamQuestion(q, { materializeDynamic: false }),
        );
        const gradeHint = detectGradeFromSubjectName(currentMysqlSubjectName);
        onImportQuestions(
          examQuestions,
          `Đề ngẫu nhiên ${currentMysqlSubjectName || 'Ngân hàng'} (${examQuestions.length} câu)`,
          gradeHint,
        );
      } catch (err) {
        setMysqlError(
          err instanceof Error
            ? err.message
            : 'Không bốc được câu hỏi ngẫu nhiên từ api.hoc.io.vn.',
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (d1NormalizedList.length === 0) return;
    const pool = [...d1NormalizedList];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = pool[i]!;
      const b = pool[j]!;
      pool[i] = b;
      pool[j] = a;
    }
    const pickedEntries = pool.slice(0, Math.min(randomCount, pool.length));
    const picked = pickedEntries.map((item) => ({ ...item.question }));
    const meta = buildD1ImportMeta(picked.length);
    const fallbackGrade =
      meta.gradeHint !== 'Khác'
        ? meta.gradeHint
        : resolveD1GradeHint(pickedEntries[0]?.record.grade ?? '');
    onImportQuestions(picked, meta.titleHint, fallbackGrade);
  };

  const handleBulkJsonFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setBulkJsonText(text);
    setStatusMsg('');
  };

  const parsedBulkPreview = useMemo(() => {
    if (addMode !== 'json' || !bulkJsonText.trim()) return null;
    return parseLenientQuizJson(bulkJsonText);
  }, [addMode, bulkJsonText]);

  const handleSaveToD1Bank = async () => {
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

      setStatusMsg(`Đang lưu ${recovered.questions.length} câu vào Ngân hàng D1...`);
      try {
        const res = await apiRequest<{ insertedCount: number }>('/api/v1/admin/bank', {
          method: 'POST',
          body: {
            grade: newGrade,
            chapter: newTerm,
            lesson: newLesson.trim(),
            ...(newQuestionType.trim() ? { questionType: newQuestionType.trim() } : {}),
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
          `✅ Đã thêm ${res.insertedCount} câu hỏi (${newGrade} · ${newTerm}) vào Ngân hàng D1!`,
        );
        setBulkJsonText('');
        setShowAddD1(false);
        setSourceMode('d1');
        await loadD1Bank();
      } catch (err) {
        setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Lỗi lưu câu hỏi'}`);
      }
      return;
    }

    if (!newQuestion.trim()) {
      setStatusMsg('Vui lòng nhập nội dung câu hỏi.');
      return;
    }
    setStatusMsg('Đang lưu vào D1...');
    try {
      const normalizedCorrect =
        newType === 'msq' ? normalizeMsqCorrectOption(newCorrect) : newCorrect.trim();
      await apiRequest('/api/v1/admin/bank', {
        method: 'POST',
        body: {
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
      setStatusMsg(`✅ Đã thêm câu hỏi (${newGrade} · ${newTerm}) vào Ngân hàng D1!`);
      setNewQuestion('');
      setNewOptA('');
      setNewOptB('');
      setNewOptC('');
      setNewOptD('');
      setNewExpl('');
      setShowAddD1(false);
      setSourceMode('d1');
      await loadD1Bank();
    } catch (err) {
      setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Lỗi lưu câu hỏi'}`);
    }
  };

  const handleDeleteD1Question = async (id: string) => {
    if (typeof window !== 'undefined' && !window.confirm('Xóa câu hỏi này khỏi Ngân hàng D1?')) {
      return;
    }
    try {
      await apiRequest(`/api/v1/admin/bank/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setD1Items((prev) => prev.filter((item) => item.id !== id));
      setD1SelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setStatusMsg('✅ Đã xóa câu hỏi khỏi Ngân hàng D1.');
    } catch (err) {
      setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Không thể xóa câu hỏi.'}`);
    }
  };

  const selectedCount = sourceMode === 'mysql' ? mysqlSelectedMap.size : d1SelectedIds.size;
  const mysqlTotalPages = Math.max(1, Math.ceil(mysqlTotal / MYSQL_PAGE_SIZE));

  return (
    <div className="admin-card">
      <div className="admin-q-head">
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`admin-btn ${sourceMode === 'mysql' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setSourceMode('mysql')}
          >
            🌐 Ngân hàng api.hoc.io.vn (Toán 10–12)
          </button>
          <button
            type="button"
            className={`admin-btn ${sourceMode === 'd1' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setSourceMode('d1')}
          >
            ☁️ Ngân hàng D1 (Toán 1–9 · Học kỳ 1, 2)
          </button>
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
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => setShowAddD1((v) => !v)}
          >
            <Plus size={14} /> Thêm câu vào Ngân hàng D1 (Toán 1–9)
          </button>
        </div>
      </div>

      {statusMsg && <div className="admin-alert is-warning">{statusMsg}</div>}
      {sourceMode === 'mysql' && mysqlError && (
        <div className="admin-alert is-error">{mysqlError}</div>
      )}

      {showAddD1 && (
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
              ☁️ Tạo câu hỏi Ngân hàng D1 (Toán 1 – Toán 9 · Học kỳ 1, 2)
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
              Lớp (Toán 1–9)
              <select value={newGrade} onChange={(e) => setNewGrade(e.target.value)}>
                {D1_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              Kỳ thi
              <select value={newTerm} onChange={(e) => setNewTerm(e.target.value)}>
                {D1_EXAM_TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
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
                onChange={(e) => setBulkJsonText(e.target.value)}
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
              Lưu vào Ngân hàng D1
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

      {sourceMode === 'mysql' ? (
        <>
          <div className="admin-form-grid" style={{ marginBottom: '0.75rem' }}>
            <label className="admin-field">
              Môn học
              <select
                value={mysqlSubjectId}
                onChange={(e) => {
                  setMysqlSubjectId(Number(e.target.value));
                  setMysqlPage(1);
                }}
              >
                <option value={0}>Tất cả môn học</option>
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
                value={mysqlChapterId}
                disabled={!mysqlSubjectId}
                onChange={(e) => {
                  setMysqlChapterId(Number(e.target.value));
                  setMysqlPage(1);
                }}
              >
                <option value={0}>Tất cả chương</option>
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
                value={mysqlLessonId}
                disabled={!mysqlChapterId}
                onChange={(e) => {
                  setMysqlLessonId(Number(e.target.value));
                  setMysqlPage(1);
                }}
              >
                <option value={0}>Tất cả bài học</option>
                {mysqlLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              Dạng toán
              <select
                value={mysqlQuestionTypeId}
                disabled={!mysqlLessonId}
                onChange={(e) => {
                  setMysqlQuestionTypeId(Number(e.target.value));
                  setMysqlPage(1);
                }}
              >
                <option value={0}>Tất cả dạng toán</option>
                {mysqlTypes.map((qt) => (
                  <option key={qt.id} value={qt.id}>
                    {qt.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              Mức độ
              <select
                value={mysqlDifficulty}
                onChange={(e) => {
                  setMysqlDifficulty(e.target.value as 'all' | ExamDifficulty);
                  setMysqlPage(1);
                }}
              >
                <option value="all">Tất cả mức độ</option>
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </label>

            <label className="admin-field">
              Loại câu
              <select
                value={mysqlTypeFilter}
                onChange={(e) => setMysqlTypeFilter(e.target.value as 'all' | ExamQuestionType)}
              >
                <option value="all">Tất cả loại</option>
                <option value="mcq">Trắc nghiệm (MCQ)</option>
                <option value="msq">Đúng / Sai (MSQ)</option>
                <option value="sa">Trả lời ngắn (SA)</option>
                <option value="tl">Tự luận (TL)</option>
              </select>
            </label>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.65rem',
              alignItems: 'center',
              marginBottom: '0.8rem',
            }}
          >
            <input
              type="search"
              value={mysqlSearchInput}
              onChange={(e) => setMysqlSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setMysqlPage(1);
                  setMysqlSubmittedSearch(mysqlSearchInput.trim());
                }
              }}
              placeholder="Tìm nội dung hoặc ID câu hỏi..."
              style={{
                flex: '1 1 240px',
                padding: '0.5rem 0.75rem',
                borderRadius: '0.65rem',
                border: '1.5px solid #c4dfcf',
              }}
            />
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => {
                setMysqlPage(1);
                setMysqlSubmittedSearch(mysqlSearchInput.trim());
              }}
            >
              Tìm kiếm
            </button>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              <input
                type="checkbox"
                checked={mysqlDynamicOnly}
                onChange={(e) => {
                  setMysqlDynamicOnly(e.target.checked);
                  setMysqlPage(1);
                }}
              />
              Câu hỏi động
            </label>
          </div>
        </>
      ) : (
        <div className="admin-form-grid" style={{ marginBottom: '0.8rem' }}>
          <label className="admin-field">
            Lớp (Toán 1–9)
            <select value={d1GradeFilter} onChange={(e) => setD1GradeFilter(e.target.value)}>
              <option value="all">Tất cả lớp (Toán 1–9)</option>
              {D1_GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-field">
            Kỳ thi
            <select value={d1TermFilter} onChange={(e) => setD1TermFilter(e.target.value)}>
              <option value="all">Tất cả kỳ thi</option>
              {D1_EXAM_TERMS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-field">
            Loại câu
            <select
              value={d1TypeFilter}
              onChange={(e) => setD1TypeFilter(e.target.value as 'all' | ExamQuestionType)}
            >
              <option value="all">Tất cả loại</option>
              <option value="mcq">Trắc nghiệm (MCQ)</option>
              <option value="msq">Đúng / Sai (MSQ)</option>
              <option value="sa">Trả lời ngắn (SA)</option>
              <option value="tl">Tự luận (TL)</option>
            </select>
          </label>

          <label className="admin-field">
            Mức độ
            <select
              value={d1DiffFilter}
              onChange={(e) => setD1DiffFilter(e.target.value as 'all' | ExamDifficulty)}
            >
              <option value="all">Tất cả mức độ</option>
              <option value="easy">Dễ</option>
              <option value="medium">Trung bình</option>
              <option value="hard">Khó</option>
            </select>
          </label>

          <label className="admin-field">
            Tìm câu hỏi
            <input
              type="search"
              value={d1Search}
              onChange={(e) => setD1Search(e.target.value)}
              placeholder="Nhập từ khóa, bài học, dạng bài..."
            />
          </label>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem',
          padding: '0.65rem 0.8rem',
          background: '#f4faf6',
          borderRadius: '0.75rem',
          marginBottom: '0.85rem',
        }}
      >
        <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
          {sourceMode === 'mysql'
            ? `Tìm thấy ${mysqlTotal.toLocaleString('vi-VN')} câu · Đang chọn ${selectedCount} câu`
            : `Tìm thấy ${d1NormalizedList.length} câu trong D1 · Đang chọn ${selectedCount} câu`}
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
          <input
            type="number"
            min={1}
            max={100}
            value={randomCount}
            onChange={(e) => setRandomCount(Math.max(1, Number(e.target.value) || 10))}
            style={{
              width: 68,
              padding: '0.35rem 0.5rem',
              borderRadius: 8,
              border: '1px solid #c4dfcf',
            }}
            aria-label="Số câu bốc ngẫu nhiên"
          />
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            disabled={
              loading || (sourceMode === 'mysql' ? mysqlTotal === 0 : d1NormalizedList.length === 0)
            }
            onClick={() => void handleRandomPick()}
          >
            <Shuffle size={14} /> Bốc ngẫu nhiên {randomCount} câu
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={selectedCount === 0}
            onClick={handleImportSelected}
          >
            Đưa {selectedCount} câu vào đề
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', padding: '1.5rem' }}>Đang tải ngân hàng câu hỏi...</p>
      ) : sourceMode === 'mysql' ? (
        <>
          <div
            style={{
              maxHeight: 420,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            {filteredMysqlItems.map((item) => {
              const checked = mysqlSelectedMap.has(item.id);
              const previewStem = item.isDynamic
                ? (() => {
                    try {
                      return processDynamicQuestion({
                        question: item.question,
                        isDynamic: true,
                      }).question;
                    } catch {
                      return item.question;
                    }
                  })()
                : item.question;
              const meta = [item.subjectName, item.chapterName, item.lessonName, `ID ${item.id}`]
                .filter(Boolean)
                .join(' · ');

              return (
                <div
                  key={item.id}
                  onClick={() => toggleMysqlSelect(item)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.6rem',
                    padding: '0.65rem',
                    borderRadius: '0.7rem',
                    border: `1.5px solid ${checked ? '#00b06f' : '#dcebe2'}`,
                    background: checked ? '#effbf5' : '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ color: checked ? '#00b06f' : '#64748b', marginTop: 2 }}>
                    {checked ? <CheckSquare size={18} /> : <Square size={18} />}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.75rem', color: '#4f685d', fontWeight: 700 }}>
                      {meta} · {item.type.toUpperCase()}
                      {item.isDynamic ? ' · ✨ Động' : ''}
                    </div>
                    <ExamMathContent content={previewStem} />
                  </div>
                </div>
              );
            })}
            {filteredMysqlItems.length === 0 && (
              <p style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                Không có câu hỏi phù hợp trong trang này.
              </p>
            )}
          </div>

          {mysqlTotal > MYSQL_PAGE_SIZE && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '0.6rem',
                marginTop: '0.75rem',
              }}
            >
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={mysqlPage <= 1}
                onClick={() => setMysqlPage((p) => Math.max(1, p - 1))}
              >
                « Trước
              </button>
              <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                Trang {mysqlPage} / {mysqlTotalPages}
              </span>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={mysqlPage >= mysqlTotalPages}
                onClick={() => setMysqlPage((p) => Math.min(mysqlTotalPages, p + 1))}
              >
                Sau »
              </button>
            </div>
          )}
        </>
      ) : (
        <div
          style={{
            maxHeight: 420,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          {d1NormalizedList.slice(0, 80).map((item) => {
            const checked = d1SelectedIds.has(item.id);
            return (
              <div
                key={item.id}
                onClick={() => toggleD1Select(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.6rem',
                  padding: '0.65rem',
                  borderRadius: '0.7rem',
                  border: `1.5px solid ${checked ? '#00b06f' : '#dcebe2'}`,
                  background: checked ? '#effbf5' : '#ffffff',
                  cursor: 'pointer',
                }}
              >
                <span style={{ color: checked ? '#00b06f' : '#64748b', marginTop: 2 }}>
                  {checked ? <CheckSquare size={18} /> : <Square size={18} />}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.75rem', color: '#4f685d', fontWeight: 700 }}>
                    {item.meta}
                  </div>
                  <ExamMathContent content={item.question.question} />
                </div>
                <button
                  type="button"
                  title="Xóa câu hỏi khỏi D1"
                  aria-label="Xóa câu hỏi khỏi D1"
                  className="admin-btn admin-btn-danger"
                  style={{ padding: '0.3rem 0.45rem', flexShrink: 0 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleDeleteD1Question(item.id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
          {d1NormalizedList.length === 0 && (
            <p style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
              Chưa có câu hỏi D1 cho bộ lọc hiện tại. Bấm{' '}
              <strong>+ Thêm câu vào Ngân hàng D1 (Toán 1–9)</strong> để tạo câu hỏi cho Học kỳ 1,
              2.
            </p>
          )}
          {d1NormalizedList.length > 80 && (
            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: '#5c756a' }}>
              Đang hiển thị 80 câu đầu. Hãy lọc theo lớp, kỳ thi hoặc từ khóa để thu hẹp.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
