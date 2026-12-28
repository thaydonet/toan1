import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import {
  TEACHER_PRIVATE_BANK_SOURCE,
  type BankQuestionRecord,
  type BankScope,
  type ExamDifficulty,
  type ExamQuestion,
  type ExamQuestionType,
} from '@toan1/shared';
import {
  CheckSquare,
  Download,
  FilePlus2,
  FolderTree,
  Menu,
  Plus,
  Search,
  Shuffle,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import {
  buildD1SidebarTree,
  d1RecordToQuizBankQuestion,
  type D1BankScope,
} from '../../../lib/exam/d1BankImport';
import {
  clearQuizBankCache,
  detectGradeFromSubjectName,
  fetchQuizBankQuestionsByType,
  fetchQuizBankSources,
  fetchQuizBankStats,
  fetchQuizBankSubjects,
  searchQuizBankQuestions,
  toExamQuestion,
  type QuizBankQuestion,
  type QuizBankSearchScope,
  type QuizBankSourceSummary,
  type QuizBankStats,
  type QuizBankSubject,
  type QuizBankTypeCounts,
} from '../../../lib/exam/quizbankApi';
import { D1AddQuestionModal } from './D1AddQuestionModal';
import { D1QuizBankSidebar } from './D1QuizBankSidebar';
import { D1TaxonomyManagerModal } from './D1TaxonomyManagerModal';
import { ExportExamModal } from './ExportExamModal';
import { QuickCreateExamModal } from './QuickCreateExamModal';
import { QuizBankCard } from './QuizBankCard';
import { QuizBankSidebar } from './QuizBankSidebar';
import './quiz-bank.css';

const STORAGE_SELECTED_KEY = 'toan1:quizbank:selected';
const STORAGE_LOCATION_KEY = 'toan1:quizbank:location';
const PAGE_SIZE = 50;

interface SavedLocation {
  questionTypeId: number;
  path: string;
  name: string;
  subjectName: string;
  scope: QuizBankSearchScope;
}

function readInitialSource(isAdmin: boolean): 'd1' | 'teacher' {
  if (typeof window === 'undefined') return 'd1';
  const src = new URLSearchParams(window.location.search).get('source');
  if (src === 'teacher' && !isAdmin) return 'teacher';
  return 'd1';
}

function loadSelectedMap(): Map<number, QuizBankQuestion> {
  if (typeof window === 'undefined') return new Map();
  try {
    const raw = window.sessionStorage.getItem(STORAGE_SELECTED_KEY);
    if (!raw) return new Map();
    const parsed = JSON.parse(raw) as Array<[number, QuizBankQuestion]>;
    return new Map(parsed);
  } catch {
    return new Map();
  }
}

function loadSavedLocation(): SavedLocation {
  if (typeof window === 'undefined') {
    return { questionTypeId: 0, path: '', name: '', subjectName: '', scope: {} };
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_LOCATION_KEY);
    if (!raw) return { questionTypeId: 0, path: '', name: '', subjectName: '', scope: {} };
    const parsed = JSON.parse(raw) as Partial<SavedLocation>;
    return {
      questionTypeId: Number(parsed.questionTypeId) || 0,
      path: parsed.path ?? '',
      name: parsed.name ?? '',
      subjectName: parsed.subjectName ?? '',
      scope: parsed.scope ?? {},
    };
  } catch {
    return { questionTypeId: 0, path: '', name: '', subjectName: '', scope: {} };
  }
}

function computePageNumbers(currentPage: number, totalPages: number): Array<number | '...'> {
  const pages: Array<number | '...'> = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i += 1) pages.push(i);
  } else if (currentPage <= 4) {
    for (let i = 1; i <= 5; i += 1) pages.push(i);
    pages.push('...', totalPages);
  } else if (currentPage >= totalPages - 3) {
    pages.push(1, '...');
    for (let i = totalPages - 4; i <= totalPages; i += 1) pages.push(i);
  } else {
    pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
  }
  return pages;
}

function quizBankQuestionToRecord(q: QuizBankQuestion): BankQuestionRecord {
  return {
    id: q.rawId ?? String(q.id),
    grade: q.subjectName || 'Toán 12',
    chapter: q.chapterName || '',
    lesson: q.lessonName || '',
    questionType: q.questionTypeName || '',
    questionTypeId: q.question_type_id > 0 ? q.question_type_id : null,
    type: q.type,
    question: q.question,
    option_a: q.option_a,
    option_b: q.option_b,
    option_c: q.option_c,
    option_d: q.option_d,
    correct_option: q.correct_option,
    explanation: q.explanation,
    difficulty: q.difficulty,
    isDynamic: q.isDynamic,
    ...(q.source ? { source: q.source } : {}),
    bankScope: q.sourceBank === 'teacher' ? 'teacher' : 'd1',
    createdAt: q.createdAt || new Date().toISOString(),
  };
}

interface QuizBankTabProps {
  isAdmin: boolean;
  currentUserName?: string;
  onSendToExamCreator: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function QuizBankTab({
  isAdmin,
  currentUserName = '',
  onSendToExamCreator,
}: QuizBankTabProps) {
  const [bankSource, setBankSource] = useState<'d1' | 'teacher'>(() => readInitialSource(isAdmin));

  // ---------------- Shared Cloudflare D1 state (server-paginated via /api/v1/quizbank/*) ----------------
  const [initialLocation] = useState(loadSavedLocation);
  const [activeQuestionTypeId, setActiveQuestionTypeId] = useState(initialLocation.questionTypeId);
  const [activePath, setActivePath] = useState(initialLocation.path);
  const [activeName, setActiveName] = useState(initialLocation.name);
  const [activeSubjectName, setActiveSubjectName] = useState(initialLocation.subjectName);
  const [searchScope, setSearchScope] = useState<QuizBankSearchScope>(initialLocation.scope);

  const [subjects, setSubjects] = useState<QuizBankSubject[]>([]);
  const [stats, setStats] = useState<QuizBankStats | null>(null);
  const [d1Sources, setD1Sources] = useState<QuizBankSourceSummary[]>([]);
  const [d1RefreshKey, setD1RefreshKey] = useState(0);

  const [questions, setQuestions] = useState<QuizBankQuestion[]>([]);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [questionTypeCounts, setQuestionTypeCounts] = useState<QuizBankTypeCounts | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [activeSourceFilter, setActiveSourceFilter] = useState('');
  const [activeDifficulty, setActiveDifficulty] = useState<'all' | ExamDifficulty>('all');
  const [dynamicOnly, setDynamicOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | ExamQuestionType>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [randomCount, setRandomCount] = useState(10);

  const [selectedMap, setSelectedMap] = useState<Map<number, QuizBankQuestion>>(loadSelectedMap);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showQuickCreateModal, setShowQuickCreateModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [d1Banner, setD1Banner] = useState('');

  const requestIdRef = useRef(0);

  // ---------------- Private Teacher Bank (Ngân hàng GV) state ----------------
  const [teacherRawItems, setTeacherRawItems] = useState<BankQuestionRecord[]>([]);
  const [teacherLoadedOnce, setTeacherLoadedOnce] = useState(false);
  const [teacherLoading, setTeacherLoading] = useState(false);
  const [teacherError, setTeacherError] = useState('');
  const [teacherSelectedMap, setTeacherSelectedMap] = useState<Map<string, QuizBankQuestion>>(
    new Map(),
  );

  const [teacherBanner, setTeacherBanner] = useState('');
  const [teacherScope, setTeacherScope] = useState<D1BankScope>({});
  const [teacherActivePath, setTeacherActivePath] = useState('');
  const [teacherActiveName, setTeacherActiveName] = useState('');
  const [teacherActiveGrade, setTeacherActiveGrade] = useState('');

  const [teacherSearchTerm, setTeacherSearchTerm] = useState('');
  const [teacherSubmittedSearch, setTeacherSubmittedSearch] = useState('');
  const [teacherSourceFilter, setTeacherSourceFilter] = useState('');
  const [teacherDifficulty, setTeacherDifficulty] = useState<'all' | ExamDifficulty>('all');
  const [teacherDynamicOnly, setTeacherDynamicOnly] = useState(false);
  const [teacherActiveTab, setTeacherActiveTab] = useState<'all' | ExamQuestionType>('all');
  const [teacherCurrentPage, setTeacherCurrentPage] = useState(1);
  const [teacherRandomCount, setTeacherRandomCount] = useState(10);
  const [teacherMobileDrawerOpen, setTeacherMobileDrawerOpen] = useState(false);

  // Shared Add/Edit Modal (supports both D1 for Admin and Teacher Bank for Teacher)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState<'single' | 'json'>('single');
  const [addModalScope, setAddModalScope] = useState<BankScope>('d1');
  const [editingRecord, setEditingRecord] = useState<BankQuestionRecord | null>(null);
  const [taxonomyModalOpen, setTaxonomyModalOpen] = useState(false);

  const loadD1StatsAndSubjects = useCallback(async (forceRefresh = false) => {
    try {
      const [statsRes, subjectsRes, sourcesRes] = await Promise.all([
        fetchQuizBankStats(forceRefresh),
        fetchQuizBankSubjects(forceRefresh),
        fetchQuizBankSources(forceRefresh).catch(() => [] as QuizBankSourceSummary[]),
      ]);
      setStats(statsRes);
      setSubjects(subjectsRes);
      setD1Sources(sourcesRes);
    } catch {
      /* main view displays error if search also fails */
    }
  }, []);

  const loadTeacherBank = useCallback(async (showSpinner = true) => {
    if (showSpinner) setTeacherLoading(true);
    setTeacherError('');
    try {
      const res = await apiRequest<{ items: BankQuestionRecord[] }>(
        '/api/v1/admin/bank?scope=teacher',
      );
      setTeacherRawItems(res.items ?? []);
      setTeacherLoadedOnce(true);
    } catch (err) {
      setTeacherError(
        err instanceof Error ? err.message : 'Không tải được câu hỏi từ Ngân hàng GV.',
      );
    } finally {
      if (showSpinner) setTeacherLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadD1StatsAndSubjects(false);
  }, [loadD1StatsAndSubjects]);

  useEffect(() => {
    if (isAdmin && bankSource === 'teacher') {
      setBankSource('d1');
      return;
    }
    if (!isAdmin && !teacherLoadedOnce) {
      void loadTeacherBank(bankSource === 'teacher');
    }
  }, [isAdmin, bankSource, teacherLoadedOnce, loadTeacherBank]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(
        STORAGE_SELECTED_KEY,
        JSON.stringify(Array.from(selectedMap.entries())),
      );
    } catch {
      /* ignore quota errors */
    }
  }, [selectedMap]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(
        STORAGE_LOCATION_KEY,
        JSON.stringify({
          questionTypeId: activeQuestionTypeId,
          path: activePath,
          name: activeName,
          subjectName: activeSubjectName,
          scope: searchScope,
        } satisfies SavedLocation),
      );
    } catch {
      /* ignore */
    }
  }, [activeQuestionTypeId, activePath, activeName, activeSubjectName, searchScope]);

  const loadQuestions = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError('');
    try {
      const hasFilters =
        Boolean(submittedSearch.trim()) ||
        Boolean(activeSourceFilter) ||
        activeDifficulty !== 'all' ||
        dynamicOnly ||
        !activeQuestionTypeId;

      const typeFilter = activeTab !== 'all' ? activeTab : undefined;
      const result = hasFilters
        ? await searchQuizBankQuestions({
            q: submittedSearch.trim(),
            source: activeSourceFilter || undefined,
            subjectId: searchScope.subject_id,
            chapterId: searchScope.chapter_id,
            lessonId: searchScope.lesson_id,
            questionTypeId: activeQuestionTypeId || undefined,
            type: typeFilter,
            difficulty: activeDifficulty !== 'all' ? activeDifficulty : undefined,
            isDynamic: dynamicOnly ? true : undefined,
            page: currentPage,
            perPage: PAGE_SIZE,
          })
        : await fetchQuizBankQuestionsByType(activeQuestionTypeId, {
            page: currentPage,
            perPage: PAGE_SIZE,
            type: typeFilter,
          });

      if (reqId !== requestIdRef.current) return;
      setQuestions(result.data);
      setTotalQuestions(result.total);
      setQuestionTypeCounts(result.byType);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : 'Không tải được câu hỏi từ Ngân hàng D1.');
      setQuestions([]);
      setTotalQuestions(0);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [
    submittedSearch,
    activeSourceFilter,
    activeDifficulty,
    dynamicOnly,
    activeQuestionTypeId,
    activeTab,
    searchScope,
    currentPage,
  ]);

  useEffect(() => {
    if (bankSource === 'd1') {
      void loadQuestions();
    }
  }, [bankSource, loadQuestions]);

  const refreshD1All = useCallback(async () => {
    clearQuizBankCache();
    setD1RefreshKey((k) => k + 1);
    await Promise.all([loadD1StatsAndSubjects(true), loadQuestions()]);
  }, [loadD1StatsAndSubjects, loadQuestions]);

  // ---------------- Shared D1 Handlers & Computed ----------------
  const breadcrumbSegments = useMemo(
    () =>
      activeName && activePath
        ? activeName
            .split('›')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    [activeName, activePath],
  );

  const d1DefaultGrade = activeSubjectName || breadcrumbSegments[0] || 'Toán 12';
  const d1DefaultChapter = breadcrumbSegments[1] || '';
  const d1DefaultLesson = breadcrumbSegments[2] || '';
  const d1DefaultQuestionType = breadcrumbSegments[3] || '';

  const handleSelectScope = (scope: QuizBankSearchScope, path: string, name: string) => {
    setActiveQuestionTypeId(0);
    setActivePath(path);
    setActiveName(name);
    setSearchScope(scope);
    const subj = scope.subject_id
      ? (subjects.find((s) => s.id === scope.subject_id)?.name ?? name.split('›')[0]?.trim() ?? '')
      : '';
    setActiveSubjectName(subj);
    setCurrentPage(1);
    setMobileDrawerOpen(false);
  };

  const handleSelectQuestionType = (
    questionTypeId: number,
    path: string,
    name: string,
    subjectName: string,
  ) => {
    setActiveQuestionTypeId(questionTypeId);
    setActivePath(path);
    setActiveName(name);
    setActiveSubjectName(subjectName);
    setSearchScope({});
    setCurrentPage(1);
    setMobileDrawerOpen(false);
  };

  const handleSearchSubmit = (e: SyntheticEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    setSubmittedSearch(searchTerm.trim());
  };

  const handleFilterByD1Source = useCallback((src: string) => {
    setActiveSourceFilter(src);
    setActiveQuestionTypeId(0);
    setActivePath('');
    setActiveName('Tất cả câu hỏi D1');
    setActiveSubjectName('');
    setSearchScope({});
    setCurrentPage(1);
    setActiveTab('all');
  }, []);

  const scopeTypeCounts = useMemo(
    () => ({
      all: questionTypeCounts
        ? questionTypeCounts.mcq +
          questionTypeCounts.msq +
          questionTypeCounts.sa +
          questionTypeCounts.tl
        : totalQuestions,
      mcq: questionTypeCounts?.mcq ?? questions.filter((q) => q.type === 'mcq').length,
      msq: questionTypeCounts?.msq ?? questions.filter((q) => q.type === 'msq').length,
      sa: questionTypeCounts?.sa ?? questions.filter((q) => q.type === 'sa').length,
      tl: questionTypeCounts?.tl ?? questions.filter((q) => q.type === 'tl').length,
    }),
    [questionTypeCounts, totalQuestions, questions],
  );

  const selectedCounts = useMemo(() => {
    let mcq = 0;
    let msq = 0;
    let sa = 0;
    let tl = 0;
    selectedMap.forEach((q) => {
      if (q.type === 'mcq') mcq += 1;
      else if (q.type === 'msq') msq += 1;
      else if (q.type === 'sa') sa += 1;
      else if (q.type === 'tl') tl += 1;
    });
    return { all: selectedMap.size, mcq, msq, sa, tl };
  }, [selectedMap]);

  const toggleSelectQuestion = useCallback((question: QuizBankQuestion) => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(question.id)) next.delete(question.id);
      else next.set(question.id, question);
      return next;
    });
  }, []);

  const handleSelectAllPage = () => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of questions) next.set(q.id, q);
      return next;
    });
  };

  const handleDeselectPage = () => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of questions) next.delete(q.id);
      return next;
    });
  };

  const handleClearAllSelection = () => {
    setSelectedMap(new Map());
  };

  const handleRandomPickFromPage = () => {
    const unselected = questions.filter((q) => !selectedMap.has(q.id));
    const pool = unselected.length > 0 ? [...unselected] : [...questions];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = pool[i];
      const b = pool[j];
      if (a && b) {
        pool[i] = b;
        pool[j] = a;
      }
    }
    const picked = pool.slice(0, Math.min(randomCount, pool.length));
    setSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of picked) next.set(q.id, q);
      return next;
    });
  };

  const handleDeleteD1Question = async (question: QuizBankQuestion) => {
    if (!isAdmin) return;
    const rawId = question.rawId ?? String(question.id);
    if (typeof window !== 'undefined' && !window.confirm('Xóa câu hỏi này khỏi Ngân hàng D1?')) {
      return;
    }
    try {
      await apiRequest(`/api/v1/admin/bank/${encodeURIComponent(rawId)}`, { method: 'DELETE' });
      setSelectedMap((prev) => {
        const next = new Map(prev);
        next.delete(question.id);
        return next;
      });
      setD1Banner(`✅ Đã xóa câu hỏi #${rawId} khỏi Ngân hàng D1.`);
      await refreshD1All();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa câu hỏi khỏi Ngân hàng D1.');
    }
  };

  const d1SelectedList = useMemo(() => Array.from(selectedMap.values()), [selectedMap]);
  const d1ResolvedGradeHint = detectGradeFromSubjectName(activeSubjectName || activeName);
  const d1ResolvedTitleHint =
    activeName && activePath
      ? `Đề ${activeName} (${d1SelectedList.length} câu)`
      : `Đề từ Ngân hàng D1 (${d1SelectedList.length} câu)`;

  const totalPages = Math.max(1, Math.ceil(totalQuestions / PAGE_SIZE));
  const pageNumbers = useMemo(
    () => computePageNumbers(currentPage, totalPages),
    [currentPage, totalPages],
  );

  // ---------------- Private Teacher Bank Handlers & Computed ----------------
  const switchBankSource = (nextSource: 'd1' | 'teacher') => {
    if (isAdmin && nextSource === 'teacher') return;
    if (nextSource !== bankSource) {
      if (nextSource === 'teacher') {
        setTeacherScope({});
        setTeacherActivePath('');
        setTeacherActiveName('');
        setTeacherActiveGrade('');
        setTeacherSearchTerm('');
        setTeacherSubmittedSearch('');
        setTeacherSourceFilter('');
        setTeacherDifficulty('all');
        setTeacherDynamicOnly(false);
        setTeacherActiveTab('all');
        setTeacherCurrentPage(1);
        setTeacherBanner('');
        setTeacherMobileDrawerOpen(false);
      }
      setBankSource(nextSource);
    }
  };

  const teacherTree = useMemo(() => buildD1SidebarTree(teacherRawItems), [teacherRawItems]);

  const teacherMappedQuestions = useMemo(
    () => teacherRawItems.map((record, idx) => d1RecordToQuizBankQuestion(record, idx)),
    [teacherRawItems],
  );

  const teacherSources = useMemo<QuizBankSourceSummary[]>(() => {
    const counts = new Map<string, number>();
    for (const q of teacherMappedQuestions) {
      const src = (q.source ?? '').trim();
      if (!src || src === TEACHER_PRIVATE_BANK_SOURCE) continue;
      counts.set(src, (counts.get(src) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count || a.source.localeCompare(b.source));
  }, [teacherMappedQuestions]);

  const handleFilterByTeacherSource = useCallback((src: string) => {
    setTeacherSourceFilter(src);
    setTeacherScope({});
    setTeacherActivePath('');
    setTeacherActiveName('');
    setTeacherActiveGrade('');
    setTeacherCurrentPage(1);
    setTeacherActiveTab('all');
  }, []);

  const teacherGlobalStats = useMemo(() => {
    let mcq = 0;
    let msq = 0;
    let sa = 0;
    let tl = 0;
    let dynamic = 0;
    for (const q of teacherMappedQuestions) {
      if (q.type === 'mcq') mcq += 1;
      else if (q.type === 'msq') msq += 1;
      else if (q.type === 'sa') sa += 1;
      else if (q.type === 'tl') tl += 1;
      if (q.isDynamic) dynamic += 1;
    }
    return { total: teacherMappedQuestions.length, mcq, msq, sa, tl, dynamic };
  }, [teacherMappedQuestions]);

  const teacherScopedQuestions = useMemo(() => {
    const kw = teacherSubmittedSearch.trim().toLowerCase();
    return teacherMappedQuestions.filter((q) => {
      if (teacherScope.grade && (q.subjectName || 'Khác') !== teacherScope.grade) return false;
      if (teacherScope.chapter && (q.chapterName || 'Chung') !== teacherScope.chapter) return false;
      if (teacherScope.lesson && (q.lessonName || 'Chung') !== teacherScope.lesson) return false;
      if (teacherScope.questionType && (q.questionTypeName || '') !== teacherScope.questionType) {
        return false;
      }
      if (teacherDifficulty !== 'all' && q.difficulty !== teacherDifficulty) return false;
      if (teacherSourceFilter && (q.source ?? '').trim() !== teacherSourceFilter) return false;
      if (teacherDynamicOnly && !q.isDynamic) return false;
      if (!kw) return true;
      return (
        q.question.toLowerCase().includes(kw) ||
        (q.source ?? '').toLowerCase().includes(kw) ||
        (q.rawId ?? String(q.id)).toLowerCase().includes(kw) ||
        (q.subjectName ?? '').toLowerCase().includes(kw) ||
        (q.chapterName ?? '').toLowerCase().includes(kw) ||
        (q.lessonName ?? '').toLowerCase().includes(kw) ||
        (q.questionTypeName ?? '').toLowerCase().includes(kw)
      );
    });
  }, [
    teacherMappedQuestions,
    teacherScope,
    teacherSourceFilter,
    teacherDifficulty,
    teacherDynamicOnly,
    teacherSubmittedSearch,
  ]);

  const teacherScopeTypeCounts = useMemo<QuizBankTypeCounts>(() => {
    const counts: QuizBankTypeCounts = { mcq: 0, msq: 0, sa: 0, tl: 0 };
    for (const q of teacherScopedQuestions) {
      counts[q.type] += 1;
    }
    return counts;
  }, [teacherScopedQuestions]);

  const teacherFilteredByType = useMemo(() => {
    if (teacherActiveTab === 'all') return teacherScopedQuestions;
    return teacherScopedQuestions.filter((q) => q.type === teacherActiveTab);
  }, [teacherScopedQuestions, teacherActiveTab]);

  const teacherTotalPages = Math.max(1, Math.ceil(teacherFilteredByType.length / PAGE_SIZE));
  const teacherSafePage = Math.min(teacherCurrentPage, teacherTotalPages);

  const teacherPageQuestions = useMemo(() => {
    const start = (teacherSafePage - 1) * PAGE_SIZE;
    return teacherFilteredByType.slice(start, start + PAGE_SIZE);
  }, [teacherFilteredByType, teacherSafePage]);

  const teacherPageCounts = useMemo(
    () => ({
      all: teacherScopedQuestions.length,
      mcq: teacherScopeTypeCounts.mcq,
      msq: teacherScopeTypeCounts.msq,
      sa: teacherScopeTypeCounts.sa,
      tl: teacherScopeTypeCounts.tl,
    }),
    [teacherScopedQuestions.length, teacherScopeTypeCounts],
  );

  const teacherSelectedCounts = useMemo(() => {
    let mcq = 0;
    let msq = 0;
    let sa = 0;
    let tl = 0;
    teacherSelectedMap.forEach((q) => {
      if (q.type === 'mcq') mcq += 1;
      else if (q.type === 'msq') msq += 1;
      else if (q.type === 'sa') sa += 1;
      else if (q.type === 'tl') tl += 1;
    });
    return { all: teacherSelectedMap.size, mcq, msq, sa, tl };
  }, [teacherSelectedMap]);

  const teacherPageNumbers = useMemo(
    () => computePageNumbers(teacherSafePage, teacherTotalPages),
    [teacherSafePage, teacherTotalPages],
  );

  const toggleTeacherSelectQuestion = useCallback((question: QuizBankQuestion) => {
    const key = question.rawId ?? String(question.id);
    setTeacherSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(key)) next.delete(key);
      else next.set(key, question);
      return next;
    });
  }, []);

  const handleTeacherSelectScope = (
    scope: D1BankScope,
    path: string,
    name: string,
    gradeName: string,
  ) => {
    setTeacherScope(scope);
    setTeacherActivePath(path);
    setTeacherActiveName(name);
    setTeacherActiveGrade(gradeName);
    setTeacherCurrentPage(1);
    setTeacherMobileDrawerOpen(false);
  };

  const handleTeacherSearchSubmit = (e: SyntheticEvent) => {
    e.preventDefault();
    setTeacherCurrentPage(1);
    setTeacherSubmittedSearch(teacherSearchTerm.trim());
  };

  const handleTeacherSelectAllPage = () => {
    setTeacherSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of teacherPageQuestions) {
        next.set(q.rawId ?? String(q.id), q);
      }
      return next;
    });
  };

  const handleTeacherDeselectPage = () => {
    setTeacherSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of teacherPageQuestions) {
        next.delete(q.rawId ?? String(q.id));
      }
      return next;
    });
  };

  const handleTeacherRandomPick = () => {
    const unselected = teacherPageQuestions.filter(
      (q) => !teacherSelectedMap.has(q.rawId ?? String(q.id)),
    );
    const pool = unselected.length > 0 ? [...unselected] : [...teacherPageQuestions];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = pool[i];
      const b = pool[j];
      if (a && b) {
        pool[i] = b;
        pool[j] = a;
      }
    }
    const picked = pool.slice(0, Math.min(teacherRandomCount, pool.length));
    setTeacherSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of picked) {
        next.set(q.rawId ?? String(q.id), q);
      }
      return next;
    });
  };

  const handleDeleteTeacherQuestion = async (question: QuizBankQuestion) => {
    const rawId = question.rawId ?? String(question.id);
    if (typeof window !== 'undefined' && !window.confirm('Xóa câu hỏi này khỏi Ngân hàng GV?')) {
      return;
    }
    try {
      await apiRequest(`/api/v1/admin/bank/${encodeURIComponent(rawId)}`, { method: 'DELETE' });
      setTeacherRawItems((prev) => prev.filter((item) => item.id !== rawId));
      setTeacherSelectedMap((prev) => {
        const next = new Map(prev);
        next.delete(rawId);
        return next;
      });
      setTeacherBanner('✅ Đã xóa câu hỏi khỏi Ngân hàng GV.');
    } catch (err) {
      setTeacherError(
        err instanceof Error ? err.message : 'Không thể xóa câu hỏi khỏi Ngân hàng GV.',
      );
    }
  };

  const teacherSelectedList = useMemo(
    () => Array.from(teacherSelectedMap.values()),
    [teacherSelectedMap],
  );
  const teacherResolvedGradeHint = detectGradeFromSubjectName(
    teacherActiveGrade || teacherActiveName,
  );
  const teacherResolvedTitleHint =
    teacherActiveName && teacherActivePath
      ? `Đề ${teacherActiveName} (${teacherSelectedList.length} câu)`
      : `Đề từ Ngân hàng GV (${teacherSelectedList.length} câu)`;

  const activeSelectedList = bankSource === 'd1' ? d1SelectedList : teacherSelectedList;
  const activeTitleHint = bankSource === 'd1' ? d1ResolvedTitleHint : teacherResolvedTitleHint;
  const activeGradeHint = bankSource === 'd1' ? d1ResolvedGradeHint : teacherResolvedGradeHint;

  const handleSendToCreator = () => {
    if (activeSelectedList.length === 0) return;
    const examQuestions = activeSelectedList.map((q) =>
      toExamQuestion(q, { materializeDynamic: false }),
    );
    onSendToExamCreator(examQuestions, activeTitleHint, activeGradeHint);
  };

  const openAddModal = (scope: BankScope, tab: 'single' | 'json') => {
    if (scope === 'd1' && !isAdmin) return;
    setAddModalScope(scope);
    setEditingRecord(null);
    setAddModalTab(tab);
    setAddModalOpen(true);
  };

  const openEditD1Modal = (question: QuizBankQuestion) => {
    if (!isAdmin) return;
    setAddModalScope('d1');
    setEditingRecord(quizBankQuestionToRecord(question));
    setAddModalTab('single');
    setAddModalOpen(true);
  };

  const openEditTeacherModal = (question: QuizBankQuestion) => {
    const rawId = question.rawId ?? String(question.id);
    const record = teacherRawItems.find((item) => item.id === rawId);
    if (!record) return;
    setAddModalScope('teacher');
    setEditingRecord(record);
    setAddModalTab('single');
    setAddModalOpen(true);
  };

  return (
    <div>
      {/* Source Switcher */}
      <div className="qb-source-bar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            className={`admin-btn ${bankSource === 'd1' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => switchBankSource('d1')}
          >
            ☁️ Ngân hàng D1
            {stats ? ` (${stats.total_questions.toLocaleString('vi-VN')})` : ''}
          </button>
          {!isAdmin && (
            <button
              type="button"
              className={`admin-btn ${bankSource === 'teacher' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
              onClick={() => switchBankSource('teacher')}
            >
              👩‍🏫 Ngân hàng GV
              {teacherLoadedOnce ? ` (${teacherRawItems.length})` : ''}
            </button>
          )}
        </div>
      </div>

      {bankSource === 'd1' ? (
        <div className="qb-layout">
          <aside className="qb-sidebar-desktop" aria-label="Cây thư mục Ngân hàng D1">
            <QuizBankSidebar
              activePath={activePath}
              refreshKey={d1RefreshKey}
              onSelectScope={handleSelectScope}
              onSelectQuestionType={handleSelectQuestionType}
            />
          </aside>

          {mobileDrawerOpen && (
            <div
              className="qb-mobile-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Menu dạng toán D1"
            >
              <div className="qb-mobile-panel">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    border: 0,
                    background: 'transparent',
                    cursor: 'pointer',
                    color: '#475569',
                  }}
                  aria-label="Đóng menu"
                >
                  <X size={20} />
                </button>
                <QuizBankSidebar
                  activePath={activePath}
                  refreshKey={d1RefreshKey}
                  onSelectScope={handleSelectScope}
                  onSelectQuestionType={handleSelectQuestionType}
                />
              </div>
              <div style={{ flex: 1 }} onClick={() => setMobileDrawerOpen(false)} />
            </div>
          )}

          <div className="qb-main">
            <button
              type="button"
              className="qb-mobile-drawer-btn"
              onClick={() => setMobileDrawerOpen(true)}
            >
              <Menu size={16} /> Menu dạng toán
            </button>

            {d1Banner && (
              <div
                className="admin-alert is-success"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span>{d1Banner}</span>
                <button type="button" className="admin-link-btn" onClick={() => setD1Banner('')}>
                  Đóng
                </button>
              </div>
            )}

            {stats && (
              <section className="qb-stats-card" aria-label="Tổng quan Ngân hàng D1">
                <div className="qb-stats-row">
                  <strong>Tổng quan kho Cloudflare D1:</strong>
                  <span>
                    Tổng số câu hỏi:{' '}
                    <strong style={{ color: '#4f46e5' }}>
                      {stats.total_questions.toLocaleString('vi-VN')}
                    </strong>
                  </span>
                  {stats.by_type && (
                    <span style={{ color: '#475569', fontSize: '0.82rem' }}>
                      Trắc nghiệm (<strong>{stats.by_type.mcq}</strong>) · Đúng/Sai (
                      <strong>{stats.by_type.msq}</strong>) · TLN (
                      <strong>{stats.by_type.sa}</strong>) · Tự luận (
                      <strong>{stats.by_type.tl}</strong>)
                    </span>
                  )}
                </div>

                {!isAdmin && (
                  <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
                    👁️ Chế độ giáo viên: Xem và chọn câu hỏi tạo đề · Chỉ Admin mới có quyền thêm,
                    sửa hoặc xóa câu hỏi trong Ngân hàng D1 chung.
                  </div>
                )}

                {subjects.length > 0 && (
                  <div className="qb-subject-chips">
                    {subjects.map((subj) => {
                      const statMatch = stats.by_subject.find((b) => b.name === subj.name);
                      return (
                        <button
                          key={subj.id}
                          type="button"
                          className="qb-subject-chip"
                          onClick={() =>
                            handleSelectScope({ subject_id: subj.id }, `s-${subj.id}`, subj.name)
                          }
                        >
                          {subj.name}
                          {statMatch ? ` (${statMatch.count.toLocaleString('vi-VN')})` : ''}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            <section className="qb-filter-card">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <h2 className="qb-title" style={{ margin: 0 }}>
                  {activeName || 'Ngân hàng câu hỏi D1'}
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {isAdmin ? (
                    <>
                      <button
                        type="button"
                        className="admin-btn admin-btn-primary"
                        onClick={() => openAddModal('d1', 'single')}
                      >
                        <Plus size={14} /> Thêm câu hỏi
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary"
                        onClick={() => setTaxonomyModalOpen(true)}
                      >
                        <FolderTree size={14} /> Quản lý chuyên mục
                      </button>
                    </>
                  ) : (
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#475569',
                        background: '#f1f5f9',
                        padding: '0.3rem 0.65rem',
                        borderRadius: '999px',
                      }}
                    >
                      👁️ Chỉ xem &amp; chọn tạo đề
                    </span>
                  )}
                </div>
              </div>
              <p className="qb-subtitle">
                Tìm trong: <strong>{activeName || 'Tất cả câu hỏi D1'}</strong>. Nhập nội dung, chủ
                đề hoặc ID câu hỏi.
              </p>

              <form onSubmit={handleSearchSubmit} className="qb-search-bar">
                <div className="qb-search-input-wrap">
                  <input
                    type="search"
                    className="qb-search-input"
                    aria-label="Tìm kiếm câu hỏi"
                    placeholder="Tìm kiếm theo nội dung, nguồn hoặc ID câu hỏi..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <button type="submit" className="admin-btn admin-btn-primary">
                    <Search size={15} /> Tìm kiếm
                  </button>
                </div>

                <select
                  aria-label="Mức độ câu hỏi"
                  className="qb-select"
                  value={activeDifficulty}
                  onChange={(e) => {
                    setActiveDifficulty(e.target.value as 'all' | ExamDifficulty);
                    setCurrentPage(1);
                  }}
                >
                  <option value="all">Tất cả mức độ</option>
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>

                <select
                  aria-label="Lọc theo nguồn câu hỏi"
                  className="qb-select qb-select--source"
                  value={activeSourceFilter}
                  onChange={(e) => {
                    setActiveSourceFilter(e.target.value);
                    setCurrentPage(1);
                    setActiveTab('all');
                  }}
                >
                  <option value="">Tất cả nguồn</option>
                  {activeSourceFilter &&
                    !d1Sources.some((s) => s.source === activeSourceFilter) && (
                      <option value={activeSourceFilter}>{activeSourceFilter}</option>
                    )}
                  {d1Sources.map((s) => (
                    <option key={s.source} value={s.source}>
                      {s.source} ({s.count})
                    </option>
                  ))}
                </select>

                <label className="qb-check-label">
                  <input
                    type="checkbox"
                    checked={dynamicOnly}
                    onChange={(e) => {
                      setDynamicOnly(e.target.checked);
                      setCurrentPage(1);
                      setActiveTab('all');
                    }}
                  />
                  Câu hỏi động
                </label>
              </form>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginTop: '0.7rem',
                  fontSize: '0.84rem',
                  color: '#4b5563',
                }}
              >
                <div>
                  Tổng số: <strong>{totalQuestions.toLocaleString('vi-VN')}</strong> câu hỏi
                  {dynamicOnly ? ' động' : ''}
                  {questionTypeCounts && (
                    <span style={{ marginLeft: '0.75rem' }}>
                      TN ({questionTypeCounts.mcq}) · Đ/S ({questionTypeCounts.msq}) · TLN (
                      {questionTypeCounts.sa}) · TL ({questionTypeCounts.tl})
                    </span>
                  )}
                  {activeSourceFilter && (
                    <span className="qb-source-chip" title={`Nguồn: ${activeSourceFilter}`}>
                      <span className="qb-source-chip__text">Nguồn: {activeSourceFilter}</span>
                      <button
                        type="button"
                        className="qb-source-chip__clear"
                        aria-label="Bỏ lọc theo nguồn"
                        onClick={() => {
                          setActiveSourceFilter('');
                          setCurrentPage(1);
                        }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  )}
                </div>
                {activePath && (
                  <button
                    type="button"
                    className="admin-link-btn"
                    onClick={() => handleSelectScope({}, '', 'Tất cả câu hỏi')}
                  >
                    Tìm trong tất cả câu hỏi
                  </button>
                )}
              </div>
            </section>

            {selectedMap.size > 0 && (
              <div className="qb-selection-banner">
                <div>
                  Bạn đã chọn được <strong>{selectedCounts.mcq} câu trắc nghiệm</strong>;{' '}
                  <strong>{selectedCounts.msq} câu đúng sai</strong>;{' '}
                  <strong>{selectedCounts.sa} câu TLN</strong>
                  {selectedCounts.tl > 0 && (
                    <>
                      ; <strong>{selectedCounts.tl} câu tự luận</strong>
                    </>
                  )}
                  .
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={handleClearAllSelection}
                  >
                    <Trash2 size={14} /> Bỏ chọn hết ({selectedMap.size})
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={handleSendToCreator}
                  >
                    <FilePlus2 size={14} /> Đưa {selectedMap.size} câu vào Tạo đề
                  </button>
                </div>
              </div>
            )}

            <div className="qb-tabs-bar">
              <div className="qb-tabs-group">
                {(
                  [
                    ['all', 'Tất cả'],
                    ['mcq', 'Trắc nghiệm'],
                    ['msq', 'Đúng/Sai'],
                    ['sa', 'Trả lời ngắn'],
                    ['tl', 'Tự luận'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`qb-tab-btn ${activeTab === key ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveTab(key);
                      setCurrentPage(1);
                    }}
                  >
                    {label} ({selectedCounts[key]}/{scopeTypeCounts[key]})
                  </button>
                ))}
              </div>

              <div className="qb-bulk-actions">
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={randomCount}
                  onChange={(e) =>
                    setRandomCount(Math.max(1, Math.min(50, Number(e.target.value) || 10)))
                  }
                  className="qb-random-input"
                  aria-label="Số câu chọn ngẫu nhiên trên trang"
                />
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={questions.length === 0}
                  onClick={handleRandomPickFromPage}
                >
                  <Shuffle size={14} /> Chọn ngẫu nhiên
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={questions.length === 0}
                  onClick={handleSelectAllPage}
                >
                  <CheckSquare size={14} /> Chọn tất cả trang
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger"
                  disabled={questions.every((q) => !selectedMap.has(q.id))}
                  onClick={handleDeselectPage}
                >
                  Bỏ chọn trang
                </button>
              </div>
            </div>

            {loading ? (
              <div className="admin-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                Đang tải câu hỏi từ Ngân hàng D1...
              </div>
            ) : error ? (
              <div
                className="admin-alert is-error"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <span>{error}</span>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => void loadQuestions()}
                >
                  Thử lại
                </button>
              </div>
            ) : questions.length === 0 ? (
              <div
                className="admin-card"
                style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>☁️</div>
                <strong>Không tìm thấy câu hỏi phù hợp</strong>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.86rem' }}>
                  Thử đổi từ khóa, mức độ, hoặc chọn chuyên đề khác ở thanh bên trái.
                </p>
              </div>
            ) : (
              <div className="qb-cards-list">
                {questions.map((question, idx) => (
                  <QuizBankCard
                    key={question.id}
                    question={question}
                    index={(currentPage - 1) * PAGE_SIZE + idx}
                    isSelected={selectedMap.has(question.id)}
                    onToggleSelect={toggleSelectQuestion}
                    onFilterBySource={handleFilterByD1Source}
                    onEdit={isAdmin ? openEditD1Modal : undefined}
                    onDelete={isAdmin ? (q) => void handleDeleteD1Question(q) : undefined}
                  />
                ))}
              </div>
            )}

            {totalQuestions > PAGE_SIZE && (
              <div className="qb-pagination" role="navigation" aria-label="Phân trang câu hỏi">
                <button
                  type="button"
                  className="qb-page-btn"
                  disabled={currentPage === 1 || loading}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  « Trước
                </button>
                {pageNumbers.map((page, idx) =>
                  page === '...' ? (
                    <span key={`dots-${idx}`} style={{ padding: '0 0.35rem', color: '#6b7280' }}>
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      disabled={loading}
                      className={`qb-page-btn ${page === currentPage ? 'is-active' : ''}`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  className="qb-page-btn"
                  disabled={currentPage >= totalPages || loading}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  Sau »
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="qb-layout">
          <aside className="qb-sidebar-desktop" aria-label="Cây thư mục Ngân hàng GV">
            <D1QuizBankSidebar
              items={teacherRawItems}
              loading={teacherLoading}
              activePath={teacherActivePath}
              bankScope="teacher"
              canManage={true}
              onSelectScope={handleTeacherSelectScope}
            />
          </aside>

          {teacherMobileDrawerOpen && (
            <div
              className="qb-mobile-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Menu dạng toán Ngân hàng GV"
            >
              <div className="qb-mobile-panel">
                <button
                  type="button"
                  onClick={() => setTeacherMobileDrawerOpen(false)}
                  style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    border: 0,
                    background: 'transparent',
                    cursor: 'pointer',
                    color: '#475569',
                  }}
                  aria-label="Đóng menu"
                >
                  <X size={20} />
                </button>
                <D1QuizBankSidebar
                  items={teacherRawItems}
                  loading={teacherLoading}
                  activePath={teacherActivePath}
                  bankScope="teacher"
                  canManage={true}
                  onSelectScope={handleTeacherSelectScope}
                />
              </div>
              <div style={{ flex: 1 }} onClick={() => setTeacherMobileDrawerOpen(false)} />
            </div>
          )}

          <div className="qb-main">
            <button
              type="button"
              className="qb-mobile-drawer-btn"
              onClick={() => setTeacherMobileDrawerOpen(true)}
            >
              <Menu size={16} /> Menu dạng toán GV
            </button>

            {teacherBanner && (
              <div
                className="admin-alert is-success"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span>{teacherBanner}</span>
                <button
                  type="button"
                  className="admin-link-btn"
                  onClick={() => setTeacherBanner('')}
                >
                  Đóng
                </button>
              </div>
            )}

            <section className="qb-stats-card" aria-label="Tổng quan Ngân hàng GV">
              <div className="qb-stats-row">
                <strong>Tổng quan Ngân hàng GV (riêng tư):</strong>
                <span>
                  Tổng số câu hỏi:{' '}
                  <strong style={{ color: '#4f46e5' }}>
                    {teacherGlobalStats.total.toLocaleString('vi-VN')}
                  </strong>
                </span>
                <span style={{ color: '#475569', fontSize: '0.82rem' }}>
                  Trắc nghiệm (<strong>{teacherGlobalStats.mcq}</strong>) · Đúng/Sai (
                  <strong>{teacherGlobalStats.msq}</strong>) · TLN (
                  <strong>{teacherGlobalStats.sa}</strong>) · Tự luận (
                  <strong>{teacherGlobalStats.tl}</strong>) · Câu động (
                  <strong>{teacherGlobalStats.dynamic}</strong>)
                </span>
              </div>

              <div style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 600 }}>
                🔒 Ngân hàng riêng của <strong>{currentUserName || 'bạn'}</strong> · Chỉ mình bạn
                xem, thêm/sửa/xóa và sử dụng để tạo đề.
              </div>

              {teacherTree.length > 0 && (
                <div className="qb-subject-chips">
                  {teacherTree.map((gradeNode) => (
                    <button
                      key={gradeNode.path}
                      type="button"
                      className="qb-subject-chip"
                      onClick={() =>
                        handleTeacherSelectScope(
                          gradeNode.scope,
                          gradeNode.path,
                          gradeNode.name,
                          gradeNode.name,
                        )
                      }
                    >
                      {gradeNode.name} ({gradeNode.count})
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="qb-filter-card">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <h2 className="qb-title" style={{ margin: 0 }}>
                  {teacherActiveName || 'Tất cả câu hỏi GV'}
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => openAddModal('teacher', 'single')}
                  >
                    <Plus size={14} /> Thêm câu hỏi
                  </button>
                </div>
              </div>

              <p className="qb-subtitle">
                Tìm trong: <strong>{teacherActiveName || 'Tất cả câu hỏi GV'}</strong>. Nhập nội
                dung, chủ đề hoặc ID câu hỏi.
              </p>

              <form onSubmit={handleTeacherSearchSubmit} className="qb-search-bar">
                <div className="qb-search-input-wrap">
                  <input
                    type="search"
                    className="qb-search-input"
                    aria-label="Tìm kiếm câu hỏi Ngân hàng GV"
                    placeholder="Tìm kiếm theo nội dung, bài học, nguồn hoặc ID..."
                    value={teacherSearchTerm}
                    onChange={(e) => setTeacherSearchTerm(e.target.value)}
                  />
                  <button type="submit" className="admin-btn admin-btn-primary">
                    <Search size={15} /> Tìm kiếm
                  </button>
                </div>

                <select
                  aria-label="Mức độ câu hỏi Ngân hàng GV"
                  className="qb-select"
                  value={teacherDifficulty}
                  onChange={(e) => {
                    setTeacherDifficulty(e.target.value as 'all' | ExamDifficulty);
                    setTeacherCurrentPage(1);
                  }}
                >
                  <option value="all">Tất cả mức độ</option>
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>

                <select
                  aria-label="Lọc theo nguồn Ngân hàng GV"
                  className="qb-select qb-select--source"
                  value={teacherSourceFilter}
                  onChange={(e) => {
                    setTeacherSourceFilter(e.target.value);
                    setTeacherCurrentPage(1);
                    setTeacherActiveTab('all');
                  }}
                >
                  <option value="">Tất cả nguồn</option>
                  {teacherSourceFilter &&
                    !teacherSources.some((s) => s.source === teacherSourceFilter) && (
                      <option value={teacherSourceFilter}>{teacherSourceFilter}</option>
                    )}
                  {teacherSources.map((s) => (
                    <option key={s.source} value={s.source}>
                      {s.source} ({s.count})
                    </option>
                  ))}
                </select>

                <label className="qb-check-label">
                  <input
                    type="checkbox"
                    checked={teacherDynamicOnly}
                    onChange={(e) => {
                      setTeacherDynamicOnly(e.target.checked);
                      setTeacherCurrentPage(1);
                      setTeacherActiveTab('all');
                    }}
                  />
                  Câu hỏi động
                </label>
              </form>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginTop: '0.7rem',
                  fontSize: '0.84rem',
                  color: '#4b5563',
                }}
              >
                <div>
                  Tổng số: <strong>{teacherScopedQuestions.length.toLocaleString('vi-VN')}</strong>{' '}
                  câu hỏi{teacherDynamicOnly ? ' động' : ''}
                  <span style={{ marginLeft: '0.75rem' }}>
                    TN ({teacherScopeTypeCounts.mcq}) · Đ/S ({teacherScopeTypeCounts.msq}) · TLN (
                    {teacherScopeTypeCounts.sa}) · TL ({teacherScopeTypeCounts.tl})
                  </span>
                  {teacherSourceFilter && (
                    <span className="qb-source-chip" title={`Nguồn: ${teacherSourceFilter}`}>
                      <span className="qb-source-chip__text">Nguồn: {teacherSourceFilter}</span>
                      <button
                        type="button"
                        className="qb-source-chip__clear"
                        aria-label="Bỏ lọc theo nguồn Ngân hàng GV"
                        onClick={() => {
                          setTeacherSourceFilter('');
                          setTeacherCurrentPage(1);
                        }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  )}
                </div>
                {teacherActivePath && (
                  <button
                    type="button"
                    className="admin-link-btn"
                    onClick={() => handleTeacherSelectScope({}, '', 'Tất cả câu hỏi GV', '')}
                  >
                    Tìm trong tất cả câu hỏi gv
                  </button>
                )}
              </div>
            </section>

            {teacherSelectedMap.size > 0 && (
              <div className="qb-selection-banner">
                <div>
                  Bạn đã chọn được <strong>{teacherSelectedCounts.mcq} câu trắc nghiệm</strong>;{' '}
                  <strong>{teacherSelectedCounts.msq} câu đúng sai</strong>;{' '}
                  <strong>{teacherSelectedCounts.sa} câu TLN</strong>
                  {teacherSelectedCounts.tl > 0 && (
                    <>
                      ; <strong>{teacherSelectedCounts.tl} câu tự luận</strong>
                    </>
                  )}
                  .
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => setTeacherSelectedMap(new Map())}
                  >
                    <Trash2 size={14} /> Bỏ chọn hết ({teacherSelectedMap.size})
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={handleSendToCreator}
                  >
                    <FilePlus2 size={14} /> Đưa {teacherSelectedMap.size} câu vào Tạo đề
                  </button>
                </div>
              </div>
            )}

            <div className="qb-tabs-bar">
              <div className="qb-tabs-group">
                {(
                  [
                    ['all', 'Tất cả'],
                    ['mcq', 'Trắc nghiệm'],
                    ['msq', 'Đúng/Sai'],
                    ['sa', 'Trả lời ngắn'],
                    ['tl', 'Tự luận'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`qb-tab-btn ${teacherActiveTab === key ? 'is-active' : ''}`}
                    onClick={() => {
                      setTeacherActiveTab(key);
                      setTeacherCurrentPage(1);
                    }}
                  >
                    {label} ({teacherSelectedCounts[key]}/{teacherPageCounts[key]})
                  </button>
                ))}
              </div>

              <div className="qb-bulk-actions">
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={teacherRandomCount}
                  onChange={(e) =>
                    setTeacherRandomCount(Math.max(1, Math.min(50, Number(e.target.value) || 10)))
                  }
                  className="qb-random-input"
                  aria-label="Số câu chọn ngẫu nhiên trên trang Ngân hàng GV"
                />
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={teacherPageQuestions.length === 0}
                  onClick={handleTeacherRandomPick}
                >
                  <Shuffle size={14} /> Chọn ngẫu nhiên
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={teacherPageQuestions.length === 0}
                  onClick={handleTeacherSelectAllPage}
                >
                  <CheckSquare size={14} /> Chọn tất cả trang
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger"
                  disabled={teacherPageQuestions.every(
                    (q) => !teacherSelectedMap.has(q.rawId ?? String(q.id)),
                  )}
                  onClick={handleTeacherDeselectPage}
                >
                  Bỏ chọn trang
                </button>
              </div>
            </div>

            {teacherLoading ? (
              <div className="admin-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                Đang tải câu hỏi từ Ngân hàng GV...
              </div>
            ) : teacherError ? (
              <div
                className="admin-alert is-error"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <span>{teacherError}</span>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => void loadTeacherBank(true)}
                >
                  Thử lại
                </button>
              </div>
            ) : teacherPageQuestions.length === 0 ? (
              <div
                className="admin-card"
                style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>👩‍🏫</div>
                <strong>
                  {teacherRawItems.length === 0
                    ? 'Ngân hàng GV chưa có câu hỏi nào'
                    : 'Không tìm thấy câu hỏi phù hợp'}
                </strong>
                <p style={{ margin: '0.35rem 0 0.85rem', fontSize: '0.86rem' }}>
                  {teacherRawItems.length === 0
                    ? 'Bấm "+ Thêm câu hỏi" để nhập câu hỏi hoặc Import JSON vào Ngân hàng GV.'
                    : 'Thử đổi từ khóa, mức độ, hoặc chọn chuyên đề khác ở thanh bên trái.'}
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => openAddModal('teacher', 'single')}
                  >
                    <Plus size={14} /> Thêm câu hỏi
                  </button>
                </div>
              </div>
            ) : (
              <div className="qb-cards-list">
                {teacherPageQuestions.map((question, idx) => (
                  <QuizBankCard
                    key={question.rawId ?? question.id}
                    question={question}
                    index={(teacherSafePage - 1) * PAGE_SIZE + idx}
                    isSelected={teacherSelectedMap.has(question.rawId ?? String(question.id))}
                    onToggleSelect={toggleTeacherSelectQuestion}
                    onFilterBySource={handleFilterByTeacherSource}
                    onEdit={openEditTeacherModal}
                    onDelete={(q) => void handleDeleteTeacherQuestion(q)}
                  />
                ))}
              </div>
            )}

            {teacherFilteredByType.length > PAGE_SIZE && (
              <div
                className="qb-pagination"
                role="navigation"
                aria-label="Phân trang câu hỏi Ngân hàng GV"
              >
                <button
                  type="button"
                  className="qb-page-btn"
                  disabled={teacherSafePage === 1}
                  onClick={() => setTeacherCurrentPage((p) => Math.max(1, p - 1))}
                >
                  « Trước
                </button>
                {teacherPageNumbers.map((page, idx) =>
                  page === '...' ? (
                    <span
                      key={`teacher-dots-${idx}`}
                      style={{ padding: '0 0.35rem', color: '#6b7280' }}
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      className={`qb-page-btn ${page === teacherSafePage ? 'is-active' : ''}`}
                      onClick={() => setTeacherCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  className="qb-page-btn"
                  disabled={teacherSafePage >= teacherTotalPages}
                  onClick={() => setTeacherCurrentPage((p) => Math.min(teacherTotalPages, p + 1))}
                >
                  Sau »
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeSelectedList.length > 0 && (
        <div className="qb-floating-actions">
          <button
            type="button"
            className="qb-float-btn qb-float-btn--purple"
            onClick={handleSendToCreator}
          >
            <FilePlus2 size={16} />
            <span>Đưa vào Tạo đề</span>
            <span className="qb-float-count">{activeSelectedList.length}</span>
          </button>

          <button
            type="button"
            className="qb-float-btn qb-float-btn--green"
            onClick={() => setShowExportModal(true)}
          >
            <Download size={16} />
            <span>Tải / In đề</span>
            <span className="qb-float-count">{activeSelectedList.length}</span>
          </button>

          <button
            type="button"
            className="qb-float-btn qb-float-btn--indigo"
            onClick={() => setShowQuickCreateModal(true)}
          >
            <Zap size={16} />
            <span>Xuất bản nhanh</span>
            <span className="qb-float-count">{activeSelectedList.length}</span>
          </button>
        </div>
      )}

      {showQuickCreateModal && (
        <QuickCreateExamModal
          isOpen={showQuickCreateModal}
          onClose={() => setShowQuickCreateModal(false)}
          selectedQuestions={activeSelectedList}
          defaultTitle={activeTitleHint}
          defaultGrade={activeGradeHint}
          sourceLabel={bankSource === 'teacher' ? 'Ngân hàng GV' : 'Ngân hàng D1'}
        />
      )}

      {showExportModal && (
        <ExportExamModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          selectedQuestions={activeSelectedList}
          defaultTitle={activeTitleHint}
        />
      )}

      {addModalOpen && (
        <D1AddQuestionModal
          isOpen={addModalOpen}
          initialTab={addModalTab}
          bankScope={addModalScope}
          editingRecord={editingRecord}
          defaultGrade={
            addModalScope === 'teacher' ? teacherScope.grade || 'Toán 9' : d1DefaultGrade
          }
          defaultChapter={
            addModalScope === 'teacher' ? teacherScope.chapter || '' : d1DefaultChapter
          }
          defaultLesson={addModalScope === 'teacher' ? teacherScope.lesson || '' : d1DefaultLesson}
          defaultQuestionType={
            addModalScope === 'teacher' ? teacherScope.questionType || '' : d1DefaultQuestionType
          }
          teacherTree={teacherTree}
          onClose={() => {
            setAddModalOpen(false);
            setEditingRecord(null);
          }}
          onSaved={({ insertedCount, targetGrade }) => {
            const label = addModalScope === 'teacher' ? 'Ngân hàng GV' : 'Ngân hàng D1';
            setEditingRecord(null);
            if (addModalScope === 'teacher') {
              setTeacherBanner(`✅ Đã lưu ${insertedCount} câu hỏi vào ${label} (${targetGrade})!`);
              void loadTeacherBank(true);
            } else {
              setD1Banner(`✅ Đã lưu ${insertedCount} câu hỏi vào ${label} (${targetGrade})!`);
              void refreshD1All();
            }
          }}
          onUpdated={(updated, syncSummary) => {
            const label = addModalScope === 'teacher' ? 'Ngân hàng GV' : 'Ngân hàng D1';
            const syncNoteParts: string[] = [];
            if (syncSummary && syncSummary.syncedExamCount > 0) {
              syncNoteParts.push(`đã đồng bộ ${syncSummary.syncedExamCount} đề thi`);
            }
            if (syncSummary && syncSummary.skippedSubmittedCount > 0) {
              syncNoteParts.push(
                `bỏ qua ${syncSummary.skippedSubmittedCount} đề chính thức đã có bài nộp`,
              );
            }
            const syncNote = syncNoteParts.length > 0 ? ` (${syncNoteParts.join('; ')})` : '';
            setEditingRecord(null);

            if (addModalScope === 'teacher') {
              setTeacherRawItems((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item)),
              );
              setTeacherSelectedMap((prev) => {
                if (!prev.has(updated.id)) return prev;
                const next = new Map(prev);
                next.set(updated.id, d1RecordToQuizBankQuestion(updated, 0));
                return next;
              });
              setTeacherBanner(`✅ Đã cập nhật câu hỏi #${updated.id} trong ${label}${syncNote}!`);
            } else {
              setSelectedMap((prev) => {
                const numId = Number.parseInt(updated.id, 10);
                if (!prev.has(numId)) return prev;
                const next = new Map(prev);
                next.set(numId, d1RecordToQuizBankQuestion(updated, 0));
                return next;
              });
              setD1Banner(`✅ Đã cập nhật câu hỏi #${updated.id} trong ${label}${syncNote}!`);
              void refreshD1All();
            }
          }}
        />
      )}
      {isAdmin && taxonomyModalOpen && (
        <D1TaxonomyManagerModal
          isOpen={taxonomyModalOpen}
          onClose={() => setTaxonomyModalOpen(false)}
          onChanged={(message) => {
            setD1Banner(message);
            handleSelectScope({}, '', 'Tất cả câu hỏi');
            void refreshD1All();
          }}
        />
      )}
    </div>
  );
}
