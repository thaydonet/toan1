import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  BankQuestionRecord,
  ExamDifficulty,
  ExamQuestion,
  ExamQuestionType,
} from '@toan1/shared';
import { CheckSquare, ExternalLink, Plus, Shuffle, Square } from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import { processDynamicQuestion } from '../../../lib/exam/dynamicQuestionEngine';
import {
  BUILT_IN_BANK_GRADES,
  loadBuiltInBankForGrade,
  type BuiltInBankQuestion,
} from '../../../lib/exam/questionBankCatalog';
import {
  detectGradeFromSubjectName,
  fetchQuizBankChapters,
  fetchQuizBankLessons,
  fetchQuizBankQuestionsByType,
  fetchQuizBankQuestionTypes,
  fetchQuizBankSubjects,
  fetchRandomQuizBankQuestions,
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

export function BankSourcePanel({ onImportQuestions, onOpenFullBank }: BankSourcePanelProps) {
  const [sourceMode, setSourceMode] = useState<'mysql' | 'builtin' | 'd1'>('mysql');
  const [grade, setGrade] = useState<number>(12);
  const [builtInItems, setBuiltInItems] = useState<BuiltInBankQuestion[]>([]);
  const [d1Items, setD1Items] = useState<BankQuestionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [chapterFilter, setChapterFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [randomCount, setRandomCount] = useState(10);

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
  const [mysqlSelectedMap, setMysqlSelectedMap] = useState<Map<number, QuizBankQuestion>>(new Map());
  const [mysqlError, setMysqlError] = useState('');

  // Add to D1 bank form
  const [showAddD1, setShowAddD1] = useState(false);
  const [newGrade, setNewGrade] = useState('Toán 12');
  const [newChapter, setNewChapter] = useState('');
  const [newLesson, setNewLesson] = useState('');
  const [newQuestionType, setNewQuestionType] = useState('');
  const [newType, setNewType] = useState<ExamQuestionType>('mcq');
  const [newQuestion, setNewQuestion] = useState('');
  const [newOptA, setNewOptA] = useState('');
  const [newOptB, setNewOptB] = useState('');
  const [newOptC, setNewOptC] = useState('');
  const [newOptD, setNewOptD] = useState('');
  const [newCorrect, setNewCorrect] = useState('A');
  const [newExpl, setNewExpl] = useState('');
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

  // Built-in bank loader
  useEffect(() => {
    if (sourceMode !== 'builtin') return;
    let active = true;
    setLoading(true);
    setChapterFilter('all');
    setSelectedIds(new Set());
    void loadBuiltInBankForGrade(grade).then((items) => {
      if (active) {
        setBuiltInItems(items);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [sourceMode, grade]);

  const loadD1Bank = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: BankQuestionRecord[] }>('/api/v1/admin/bank');
      setD1Items(res.items ?? []);
    } catch {
      setD1Items([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sourceMode === 'd1') {
      void loadD1Bank();
    }
  }, [sourceMode]);

  const chapters = useMemo(() => {
    const set = new Set<string>();
    for (const item of builtInItems) set.add(item.chapterTitle);
    return ['all', ...Array.from(set)];
  }, [builtInItems]);

  const filteredMysqlItems = useMemo(() => {
    if (mysqlTypeFilter === 'all') return mysqlItems;
    return mysqlItems.filter((item) => item.type === mysqlTypeFilter);
  }, [mysqlItems, mysqlTypeFilter]);

  const normalizedList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (sourceMode === 'builtin') {
      return builtInItems
        .filter((item) => {
          if (chapterFilter !== 'all' && item.chapterTitle !== chapterFilter) return false;
          if (!q) return true;
          return (
            item.question.question.toLowerCase().includes(q) ||
            item.lessonTitle.toLowerCase().includes(q)
          );
        })
        .map((item) => ({
          id: item.id,
          meta: `${item.chapterTitle} · ${item.lessonTitle}`,
          question: item.question,
        }));
    }

    if (sourceMode === 'd1') {
      return d1Items
        .filter((item) => {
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
          meta: [item.grade, item.chapter, item.lesson, item.questionType]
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
          } satisfies ExamQuestion,
        }));
    }

    return [];
  }, [sourceMode, builtInItems, d1Items, chapterFilter, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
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

  const currentMysqlSubjectName =
    mysqlSubjects.find((s) => s.id === mysqlSubjectId)?.name ?? '';

  const handleImportSelected = () => {
    if (sourceMode === 'mysql') {
      const chosen = Array.from(mysqlSelectedMap.values()).map((q) =>
        toExamQuestion(q, { materializeDynamic: true }),
      );
      if (chosen.length === 0) return;
      const gradeHint = detectGradeFromSubjectName(currentMysqlSubjectName);
      onImportQuestions(chosen, `Đề từ api.hoc.io.vn (${chosen.length} câu)`, gradeHint);
      return;
    }

    const chosen = normalizedList
      .filter((item) => selectedIds.has(item.id))
      .map((item) => ({ ...item.question }));
    if (chosen.length === 0) return;
    const gradeHint = sourceMode === 'builtin' ? `Lớp ${grade}` : 'Khác';
    onImportQuestions(chosen, `Đề từ Ngân hàng (${chosen.length} câu)`, gradeHint);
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
          toExamQuestion(q, { materializeDynamic: true }),
        );
        const gradeHint = detectGradeFromSubjectName(currentMysqlSubjectName);
        onImportQuestions(
          examQuestions,
          `Đề ngẫu nhiên ${currentMysqlSubjectName || 'Ngân hàng'} (${examQuestions.length} câu)`,
          gradeHint,
        );
      } catch (err) {
        setMysqlError(
          err instanceof Error ? err.message : 'Không bốc được câu hỏi ngẫu nhiên từ api.hoc.io.vn.',
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (normalizedList.length === 0) return;
    const pool = [...normalizedList];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = pool[i]!;
      const b = pool[j]!;
      pool[i] = b;
      pool[j] = a;
    }
    const picked = pool.slice(0, Math.min(randomCount, pool.length)).map((item) => ({
      ...item.question,
    }));
    const gradeHint = sourceMode === 'builtin' ? `Lớp ${grade}` : 'Khác';
    onImportQuestions(
      picked,
      `Đề ngẫu nhiên ${sourceMode === 'builtin' ? `Toán ${grade}` : 'D1'} (${picked.length} câu)`,
      gradeHint,
    );
  };

  const handleSaveToD1Bank = async () => {
    if (!newQuestion.trim()) {
      setStatusMsg('Vui lòng nhập nội dung câu hỏi.');
      return;
    }
    setStatusMsg('Đang lưu vào D1...');
    try {
      await apiRequest('/api/v1/admin/bank', {
        method: 'POST',
        body: {
          grade: newGrade,
          chapter: newChapter,
          lesson: newLesson,
          ...(newQuestionType.trim() ? { questionType: newQuestionType.trim() } : {}),
          questions: [
            {
              type: newType,
              question: newQuestion,
              ...(newType === 'mcq' || newType === 'msq'
                ? {
                    option_a: newOptA,
                    option_b: newOptB,
                    option_c: newOptC,
                    option_d: newOptD,
                  }
                : {}),
              correct_option: newCorrect,
              explanation: newExpl,
              difficulty: 'medium',
            },
          ],
        },
      });
      setStatusMsg('✅ Đã thêm câu hỏi vào Ngân hàng D1!');
      setNewQuestion('');
      setShowAddD1(false);
      setSourceMode('d1');
      await loadD1Bank();
    } catch (err) {
      setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Lỗi lưu câu hỏi'}`);
    }
  };

  const selectedCount = sourceMode === 'mysql' ? mysqlSelectedMap.size : selectedIds.size;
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
            🌐 Ngân hàng api.hoc.io.vn (MySQL)
          </button>
          <button
            type="button"
            className={`admin-btn ${sourceMode === 'builtin' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setSourceMode('builtin')}
          >
            📚 Kho tích hợp (Toán 1–5 &amp; 10–12)
          </button>
          <button
            type="button"
            className={`admin-btn ${sourceMode === 'd1' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setSourceMode('d1')}
          >
            ☁️ Ngân hàng riêng (D1)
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
            <Plus size={14} /> Thêm câu vào Ngân hàng D1
          </button>
        </div>
      </div>

      {statusMsg && <div className="admin-alert is-warning">{statusMsg}</div>}
      {sourceMode === 'mysql' && mysqlError && <div className="admin-alert is-error">{mysqlError}</div>}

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
            gap: '0.6rem',
          }}
        >
          <div className="admin-form-grid">
            <label className="admin-field">
              Lớp
              <input value={newGrade} onChange={(e) => setNewGrade(e.target.value)} />
            </label>
            <label className="admin-field">
              Chuyên đề / Chương
              <input value={newChapter} onChange={(e) => setNewChapter(e.target.value)} />
            </label>
            <label className="admin-field">
              Bài học
              <input
                value={newLesson}
                onChange={(e) => setNewLesson(e.target.value)}
                placeholder="VD: Cực trị hàm số"
              />
            </label>
            <label className="admin-field">
              Dạng bài
              <input
                value={newQuestionType}
                onChange={(e) => setNewQuestionType(e.target.value)}
                placeholder="VD: Tìm cực trị hàm bậc ba"
              />
            </label>
            <label className="admin-field">
              Loại câu
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as ExamQuestionType)}
              >
                <option value="mcq">Trắc nghiệm (MCQ)</option>
                <option value="msq">Đúng / Sai (MSQ)</option>
                <option value="sa">Trả lời ngắn (SA)</option>
                <option value="tl">Tự luận (TL)</option>
              </select>
            </label>
            <label className="admin-field">
              Đáp án đúng
              <input value={newCorrect} onChange={(e) => setNewCorrect(e.target.value)} />
            </label>
          </div>
          <label className="admin-field">
            Nội dung câu hỏi
            <textarea
              rows={2}
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="Ví dụ: Tính $\\int_0^1 x^2 dx$"
            />
          </label>
          {(newType === 'mcq' || newType === 'msq') && (
            <div className="admin-form-grid">
              <label className="admin-field">
                A <input value={newOptA} onChange={(e) => setNewOptA(e.target.value)} />
              </label>
              <label className="admin-field">
                B <input value={newOptB} onChange={(e) => setNewOptB(e.target.value)} />
              </label>
              <label className="admin-field">
                C <input value={newOptC} onChange={(e) => setNewOptC(e.target.value)} />
              </label>
              <label className="admin-field">
                D <input value={newOptD} onChange={(e) => setNewOptD(e.target.value)} />
              </label>
            </div>
          )}
          <label className="admin-field">
            Lời giải
            <textarea rows={2} value={newExpl} onChange={(e) => setNewExpl(e.target.value)} />
          </label>
          <div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() => void handleSaveToD1Bank()}
            >
              Lưu vào D1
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
          {sourceMode === 'builtin' && (
            <>
              <label className="admin-field">
                Chọn lớp
                <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
                  {BUILT_IN_BANK_GRADES.map((g) => (
                    <option key={g} value={g}>
                      Toán {g}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                Chủ đề / Chương
                <select value={chapterFilter} onChange={(e) => setChapterFilter(e.target.value)}>
                  {chapters.map((c) => (
                    <option key={c} value={c}>
                      {c === 'all' ? 'Tất cả chương' : c}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          <label className="admin-field">
            Tìm câu hỏi
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nhập từ khóa..."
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
            : `Tìm thấy ${normalizedList.length} câu · Đang chọn ${selectedCount} câu`}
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
              loading || (sourceMode === 'mysql' ? mysqlTotal === 0 : normalizedList.length === 0)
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
            maxHeight: 380,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          {normalizedList.slice(0, 80).map((item) => {
            const checked = selectedIds.has(item.id);
            return (
              <div
                key={item.id}
                onClick={() => toggleSelect(item.id)}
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
              </div>
            );
          })}
          {normalizedList.length > 80 && (
            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: '#5c756a' }}>
              Đang hiển thị 80 câu đầu. Hãy lọc theo chương hoặc từ khóa để thu hẹp.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
