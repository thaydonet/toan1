import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import type {
  BankQuestionRecord,
  BankScope,
  ExamDifficulty,
  ExamQuestion,
  ExamQuestionType,
} from '@toan1/shared';
import {
  CheckSquare,
  Download,
  FileJson,
  FilePlus2,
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
  detectGradeFromSubjectName,
  fetchQuizBankQuestionsByType,
  fetchQuizBankStats,
  fetchQuizBankSubjects,
  searchQuizBankQuestions,
  toExamQuestion,
  type QuizBankQuestion,
  type QuizBankSearchScope,
  type QuizBankStats,
  type QuizBankSubject,
  type QuizBankTypeCounts,
} from '../../../lib/exam/quizbankApi';
import { D1AddQuestionModal } from './D1AddQuestionModal';
import { D1QuizBankSidebar } from './D1QuizBankSidebar';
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

function readInitialSource(isAdmin: boolean): 'mysql' | 'd1' | 'teacher' {
  if (typeof window === 'undefined') return 'mysql';
  const src = new URLSearchParams(window.location.search).get('source');
  if (src === 'd1') return 'd1';
  if (src === 'teacher' && !isAdmin) return 'teacher';
  return 'mysql';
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
  const [bankSource, setBankSource] = useState<'mysql' | 'd1' | 'teacher'>(() =>
    readInitialSource(isAdmin),
  );

  // ---------------- MySQL (api.hoc.io.vn) state ----------------
  const [initialLocation] = useState(loadSavedLocation);
  const [activeQuestionTypeId, setActiveQuestionTypeId] = useState(initialLocation.questionTypeId);
  const [activePath, setActivePath] = useState(initialLocation.path);
  const [activeName, setActiveName] = useState(initialLocation.name);
  const [activeSubjectName, setActiveSubjectName] = useState(initialLocation.subjectName);
  const [searchScope, setSearchScope] = useState<QuizBankSearchScope>(initialLocation.scope);

  const [subjects, setSubjects] = useState<QuizBankSubject[]>([]);
  const [stats, setStats] = useState<QuizBankStats | null>(null);

  const [questions, setQuestions] = useState<QuizBankQuestion[]>([]);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [questionTypeCounts, setQuestionTypeCounts] = useState<QuizBankTypeCounts | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [activeDifficulty, setActiveDifficulty] = useState<'all' | ExamDifficulty>('all');
  const [dynamicOnly, setDynamicOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | ExamQuestionType>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [randomCount, setRandomCount] = useState(10);

  const [selectedMap, setSelectedMap] = useState<Map<number, QuizBankQuestion>>(loadSelectedMap);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showQuickCreateModal, setShowQuickCreateModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const requestIdRef = useRef(0);

  // ---------------- D1 (Cloudflare D1) & Ngân hàng GV state ----------------
  const [d1RawItems, setD1RawItems] = useState<BankQuestionRecord[]>([]);
  const [d1LoadedOnce, setD1LoadedOnce] = useState(false);
  const [d1Loading, setD1Loading] = useState(false);
  const [d1Error, setD1Error] = useState('');
  const [d1SelectedMap, setD1SelectedMap] = useState<Map<string, QuizBankQuestion>>(new Map());

  const [teacherRawItems, setTeacherRawItems] = useState<BankQuestionRecord[]>([]);
  const [teacherLoadedOnce, setTeacherLoadedOnce] = useState(false);
  const [teacherLoading, setTeacherLoading] = useState(false);
  const [teacherError, setTeacherError] = useState('');
  const [teacherSelectedMap, setTeacherSelectedMap] = useState<Map<string, QuizBankQuestion>>(
    new Map(),
  );

  const [localBanner, setLocalBanner] = useState('');
  const [localScope, setLocalScope] = useState<D1BankScope>({});
  const [localActivePath, setLocalActivePath] = useState('');
  const [localActiveName, setLocalActiveName] = useState('');
  const [localActiveGrade, setLocalActiveGrade] = useState('');

  const [localSearchTerm, setLocalSearchTerm] = useState('');
  const [localSubmittedSearch, setLocalSubmittedSearch] = useState('');
  const [localDifficulty, setLocalDifficulty] = useState<'all' | ExamDifficulty>('all');
  const [localDynamicOnly, setLocalDynamicOnly] = useState(false);
  const [localActiveTab, setLocalActiveTab] = useState<'all' | ExamQuestionType>('all');
  const [localCurrentPage, setLocalCurrentPage] = useState(1);
  const [localRandomCount, setLocalRandomCount] = useState(10);
  const [localMobileDrawerOpen, setLocalMobileDrawerOpen] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState<'single' | 'json'>('single');
  const [editingLocalRecord, setEditingLocalRecord] = useState<BankQuestionRecord | null>(null);

  const loadD1Bank = useCallback(async (showSpinner = true) => {
    if (showSpinner) setD1Loading(true);
    setD1Error('');
    try {
      const res = await apiRequest<{ items: BankQuestionRecord[] }>('/api/v1/admin/bank?scope=d1');
      setD1RawItems(res.items ?? []);
      setD1LoadedOnce(true);
    } catch (err) {
      setD1Error(err instanceof Error ? err.message : 'Không tải được câu hỏi từ Ngân hàng D1.');
    } finally {
      if (showSpinner) setD1Loading(false);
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
    let active = true;
    void Promise.all([fetchQuizBankStats(), fetchQuizBankSubjects()])
      .then(([statsRes, subjectsRes]) => {
        if (!active) return;
        setStats(statsRes);
        setSubjects(subjectsRes);
      })
      .catch(() => {
        /* ignore stats error; main view shows error if search also fails */
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!d1LoadedOnce) {
      void loadD1Bank(bankSource === 'd1');
    }
  }, [bankSource, d1LoadedOnce, loadD1Bank]);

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
        activeDifficulty !== 'all' ||
        dynamicOnly ||
        !activeQuestionTypeId;

      const result = hasFilters
        ? await searchQuizBankQuestions({
            q: submittedSearch.trim(),
            subjectId: searchScope.subject_id,
            chapterId: searchScope.chapter_id,
            lessonId: searchScope.lesson_id,
            questionTypeId: activeQuestionTypeId || undefined,
            difficulty: activeDifficulty !== 'all' ? activeDifficulty : undefined,
            isDynamic: dynamicOnly ? true : undefined,
            page: currentPage,
            perPage: PAGE_SIZE,
          })
        : await fetchQuizBankQuestionsByType(activeQuestionTypeId, {
            page: currentPage,
            perPage: PAGE_SIZE,
          });

      if (reqId !== requestIdRef.current) return;
      setQuestions(result.data);
      setTotalQuestions(result.total);
      setQuestionTypeCounts(result.byType);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : 'Không tải được câu hỏi từ api.hoc.io.vn.');
      setQuestions([]);
      setTotalQuestions(0);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [
    submittedSearch,
    activeDifficulty,
    dynamicOnly,
    activeQuestionTypeId,
    searchScope,
    currentPage,
  ]);

  useEffect(() => {
    if (bankSource === 'mysql') {
      void loadQuestions();
    }
  }, [bankSource, loadQuestions]);

  // ---------------- MySQL Handlers & Computed ----------------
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

  const pageCounts = useMemo(
    () => ({
      all: questions.length,
      mcq: questions.filter((q) => q.type === 'mcq').length,
      msq: questions.filter((q) => q.type === 'msq').length,
      sa: questions.filter((q) => q.type === 'sa').length,
      tl: questions.filter((q) => q.type === 'tl').length,
    }),
    [questions],
  );

  const filteredQuestions = useMemo(() => {
    if (activeTab === 'all') return questions;
    return questions.filter((q) => q.type === activeTab);
  }, [questions, activeTab]);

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

  const handleSelectAllFiltered = () => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of filteredQuestions) next.set(q.id, q);
      return next;
    });
  };

  const handleDeselectPage = () => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of filteredQuestions) next.delete(q.id);
      return next;
    });
  };

  const handleClearAllSelection = () => {
    setSelectedMap(new Map());
  };

  const handleRandomPickFromPage = () => {
    const unselected = filteredQuestions.filter((q) => !selectedMap.has(q.id));
    const pool = unselected.length > 0 ? [...unselected] : [...filteredQuestions];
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

  const mysqlSelectedList = useMemo(() => Array.from(selectedMap.values()), [selectedMap]);
  const mysqlResolvedGradeHint = detectGradeFromSubjectName(activeSubjectName || activeName);
  const mysqlResolvedTitleHint = activeName
    ? `Đề ${activeName} (${mysqlSelectedList.length} câu)`
    : `Đề từ Ngân hàng (${mysqlSelectedList.length} câu)`;

  const totalPages = Math.max(1, Math.ceil(totalQuestions / PAGE_SIZE));
  const pageNumbers = useMemo(
    () => computePageNumbers(currentPage, totalPages),
    [currentPage, totalPages],
  );

  // ---------------- Local D1 & Ngân hàng GV Handlers & Computed ----------------
  const isTeacherBank = !isAdmin && bankSource === 'teacher';
  const activeLocalScope: BankScope = isTeacherBank ? 'teacher' : 'd1';
  const localBankLabel = isTeacherBank ? 'Ngân hàng GV' : 'Ngân hàng D1';
  const localAllLabel = isTeacherBank ? 'Tất cả câu hỏi GV' : 'Tất cả câu hỏi D1';
  const canManageActiveLocalBank = (!isAdmin && isTeacherBank) || (bankSource === 'd1' && isAdmin);

  const localRawItems = isTeacherBank ? teacherRawItems : d1RawItems;
  const localLoading = isTeacherBank ? teacherLoading : d1Loading;
  const localError = isTeacherBank ? teacherError : d1Error;
  const localSelectedMap = isTeacherBank ? teacherSelectedMap : d1SelectedMap;
  const setLocalSelectedMap = isTeacherBank ? setTeacherSelectedMap : setD1SelectedMap;

  const switchBankSource = (nextSource: 'mysql' | 'd1' | 'teacher') => {
    if (isAdmin && nextSource === 'teacher') return;
    if (nextSource !== bankSource) {
      if (nextSource === 'd1' || nextSource === 'teacher') {
        setLocalScope({});
        setLocalActivePath('');
        setLocalActiveName('');
        setLocalActiveGrade('');
        setLocalSearchTerm('');
        setLocalSubmittedSearch('');
        setLocalDifficulty('all');
        setLocalDynamicOnly(false);
        setLocalActiveTab('all');
        setLocalCurrentPage(1);
        setLocalBanner('');
        setLocalMobileDrawerOpen(false);
      }
      setBankSource(nextSource);
    }
  };

  const localTree = useMemo(() => buildD1SidebarTree(localRawItems), [localRawItems]);

  const localExistingGrades = useMemo(() => {
    const set = new Set<string>();
    for (const item of localRawItems) {
      const g = item.grade.trim();
      if (g) set.add(g);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'vi'));
  }, [localRawItems]);

  const localExistingChapters = useMemo(() => {
    const set = new Set<string>();
    for (const item of localRawItems) {
      const ch = item.chapter.trim();
      if (ch && ch !== 'Chung') set.add(ch);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'vi'));
  }, [localRawItems]);

  const localExistingLessons = useMemo(() => {
    const set = new Set<string>();
    for (const item of localRawItems) {
      const l = item.lesson.trim();
      if (l && l !== 'Chung') set.add(l);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'vi'));
  }, [localRawItems]);

  const localMappedQuestions = useMemo(
    () => localRawItems.map((record, idx) => d1RecordToQuizBankQuestion(record, idx)),
    [localRawItems],
  );

  const localGlobalStats = useMemo(() => {
    let mcq = 0;
    let msq = 0;
    let sa = 0;
    let tl = 0;
    let dynamic = 0;
    for (const q of localMappedQuestions) {
      if (q.type === 'mcq') mcq += 1;
      else if (q.type === 'msq') msq += 1;
      else if (q.type === 'sa') sa += 1;
      else if (q.type === 'tl') tl += 1;
      if (q.isDynamic) dynamic += 1;
    }
    return { total: localMappedQuestions.length, mcq, msq, sa, tl, dynamic };
  }, [localMappedQuestions]);

  const localScopedQuestions = useMemo(() => {
    const kw = localSubmittedSearch.trim().toLowerCase();
    return localMappedQuestions.filter((q) => {
      if (localScope.grade && (q.subjectName || 'Khác') !== localScope.grade) return false;
      if (localScope.chapter && (q.chapterName || 'Chung') !== localScope.chapter) return false;
      if (localScope.lesson && (q.lessonName || 'Chung') !== localScope.lesson) return false;
      if (localScope.questionType && (q.questionTypeName || '') !== localScope.questionType) {
        return false;
      }
      if (localDifficulty !== 'all' && q.difficulty !== localDifficulty) return false;
      if (localDynamicOnly && !q.isDynamic) return false;
      if (!kw) return true;
      return (
        q.question.toLowerCase().includes(kw) ||
        (q.rawId ?? String(q.id)).toLowerCase().includes(kw) ||
        (q.subjectName ?? '').toLowerCase().includes(kw) ||
        (q.chapterName ?? '').toLowerCase().includes(kw) ||
        (q.lessonName ?? '').toLowerCase().includes(kw) ||
        (q.questionTypeName ?? '').toLowerCase().includes(kw)
      );
    });
  }, [localMappedQuestions, localScope, localDifficulty, localDynamicOnly, localSubmittedSearch]);

  const localScopeTypeCounts = useMemo<QuizBankTypeCounts>(() => {
    const counts: QuizBankTypeCounts = { mcq: 0, msq: 0, sa: 0, tl: 0 };
    for (const q of localScopedQuestions) {
      counts[q.type] += 1;
    }
    return counts;
  }, [localScopedQuestions]);

  const localFilteredByType = useMemo(() => {
    if (localActiveTab === 'all') return localScopedQuestions;
    return localScopedQuestions.filter((q) => q.type === localActiveTab);
  }, [localScopedQuestions, localActiveTab]);

  const localTotalPages = Math.max(1, Math.ceil(localFilteredByType.length / PAGE_SIZE));
  const localSafePage = Math.min(localCurrentPage, localTotalPages);

  const localPageQuestions = useMemo(() => {
    const start = (localSafePage - 1) * PAGE_SIZE;
    return localFilteredByType.slice(start, start + PAGE_SIZE);
  }, [localFilteredByType, localSafePage]);

  const localPageCounts = useMemo(
    () => ({
      all: localScopedQuestions.length,
      mcq: localScopeTypeCounts.mcq,
      msq: localScopeTypeCounts.msq,
      sa: localScopeTypeCounts.sa,
      tl: localScopeTypeCounts.tl,
    }),
    [localScopedQuestions.length, localScopeTypeCounts],
  );

  const localSelectedCounts = useMemo(() => {
    let mcq = 0;
    let msq = 0;
    let sa = 0;
    let tl = 0;
    localSelectedMap.forEach((q) => {
      if (q.type === 'mcq') mcq += 1;
      else if (q.type === 'msq') msq += 1;
      else if (q.type === 'sa') sa += 1;
      else if (q.type === 'tl') tl += 1;
    });
    return { all: localSelectedMap.size, mcq, msq, sa, tl };
  }, [localSelectedMap]);

  const localPageNumbers = useMemo(
    () => computePageNumbers(localSafePage, localTotalPages),
    [localSafePage, localTotalPages],
  );

  const toggleLocalSelectQuestion = useCallback(
    (question: QuizBankQuestion) => {
      const key = question.rawId ?? String(question.id);
      setLocalSelectedMap((prev) => {
        const next = new Map(prev);
        if (next.has(key)) next.delete(key);
        else next.set(key, question);
        return next;
      });
    },
    [setLocalSelectedMap],
  );

  const handleLocalSelectScope = (
    scope: D1BankScope,
    path: string,
    name: string,
    gradeName: string,
  ) => {
    setLocalScope(scope);
    setLocalActivePath(path);
    setLocalActiveName(name);
    setLocalActiveGrade(gradeName);
    setLocalCurrentPage(1);
    setLocalMobileDrawerOpen(false);
  };

  const handleLocalSearchSubmit = (e: SyntheticEvent) => {
    e.preventDefault();
    setLocalCurrentPage(1);
    setLocalSubmittedSearch(localSearchTerm.trim());
  };

  const handleLocalSelectAllPage = () => {
    setLocalSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of localPageQuestions) {
        next.set(q.rawId ?? String(q.id), q);
      }
      return next;
    });
  };

  const handleLocalDeselectPage = () => {
    setLocalSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of localPageQuestions) {
        next.delete(q.rawId ?? String(q.id));
      }
      return next;
    });
  };

  const handleLocalRandomPick = () => {
    const unselected = localPageQuestions.filter(
      (q) => !localSelectedMap.has(q.rawId ?? String(q.id)),
    );
    const pool = unselected.length > 0 ? [...unselected] : [...localPageQuestions];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = pool[i];
      const b = pool[j];
      if (a && b) {
        pool[i] = b;
        pool[j] = a;
      }
    }
    const picked = pool.slice(0, Math.min(localRandomCount, pool.length));
    setLocalSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of picked) {
        next.set(q.rawId ?? String(q.id), q);
      }
      return next;
    });
  };

  const handleDeleteLocalQuestion = async (question: QuizBankQuestion) => {
    if (!canManageActiveLocalBank) return;
    const rawId = question.rawId ?? String(question.id);
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Xóa câu hỏi này khỏi ${localBankLabel}?`)
    ) {
      return;
    }
    try {
      await apiRequest(`/api/v1/admin/bank/${encodeURIComponent(rawId)}`, { method: 'DELETE' });
      if (isTeacherBank) {
        setTeacherRawItems((prev) => prev.filter((item) => item.id !== rawId));
      } else {
        setD1RawItems((prev) => prev.filter((item) => item.id !== rawId));
      }
      setLocalSelectedMap((prev) => {
        const next = new Map(prev);
        next.delete(rawId);
        return next;
      });
      setLocalBanner(`✅ Đã xóa câu hỏi khỏi ${localBankLabel}.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : `Không thể xóa câu hỏi khỏi ${localBankLabel}.`;
      if (isTeacherBank) setTeacherError(msg);
      else setD1Error(msg);
    }
  };

  const localSelectedList = useMemo(
    () => Array.from(localSelectedMap.values()),
    [localSelectedMap],
  );
  const localResolvedGradeHint = detectGradeFromSubjectName(localActiveGrade || localActiveName);
  const localResolvedTitleHint =
    localActiveName && localActivePath
      ? `Đề ${localActiveName} (${localSelectedList.length} câu)`
      : `Đề từ ${localBankLabel} (${localSelectedList.length} câu)`;

  const activeSelectedList = bankSource === 'mysql' ? mysqlSelectedList : localSelectedList;
  const activeTitleHint = bankSource === 'mysql' ? mysqlResolvedTitleHint : localResolvedTitleHint;
  const activeGradeHint = bankSource === 'mysql' ? mysqlResolvedGradeHint : localResolvedGradeHint;

  const handleSendToCreator = () => {
    if (activeSelectedList.length === 0) return;
    const examQuestions = activeSelectedList.map((q) =>
      toExamQuestion(q, { materializeDynamic: false }),
    );
    onSendToExamCreator(examQuestions, activeTitleHint, activeGradeHint);
  };

  const openLocalAddModal = (tab: 'single' | 'json') => {
    if (!canManageActiveLocalBank) return;
    setEditingLocalRecord(null);
    setAddModalTab(tab);
    setAddModalOpen(true);
  };

  const openLocalEditModal = (question: QuizBankQuestion) => {
    if (!canManageActiveLocalBank) return;
    const rawId = question.rawId ?? String(question.id);
    const record = localRawItems.find((item) => item.id === rawId);
    if (!record) return;
    setEditingLocalRecord(record);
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
            className={`admin-btn ${bankSource === 'mysql' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => switchBankSource('mysql')}
          >
            🌐 Ngân hàng api.hoc.io.vn (Toán 10–12)
            {stats ? ` (${stats.total_questions.toLocaleString('vi-VN')})` : ''}
          </button>
          <button
            type="button"
            className={`admin-btn ${bankSource === 'd1' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => switchBankSource('d1')}
          >
            ☁️ Ngân hàng D1 (Toán 1–9 · Học kỳ 1, 2)
            {d1LoadedOnce ? ` (${d1RawItems.length})` : ''}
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

      {bankSource === 'mysql' ? (
        <div className="qb-layout">
          <aside className="qb-sidebar-desktop" aria-label="Cây thư mục ngân hàng câu hỏi">
            <QuizBankSidebar
              activePath={activePath}
              onSelectScope={handleSelectScope}
              onSelectQuestionType={handleSelectQuestionType}
            />
          </aside>

          {mobileDrawerOpen && (
            <div
              className="qb-mobile-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Menu dạng toán"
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

            {stats && (
              <section className="qb-stats-card" aria-label="Tổng quan ngân hàng câu hỏi">
                <div className="qb-stats-row">
                  <strong>Tổng quan kho api.hoc.io.vn:</strong>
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
                  {activeName || 'Ngân hàng câu hỏi Toán'}
                </h2>
                <a href="/dau-truong-toan/phong/?host=1" className="admin-btn admin-btn-secondary">
                  🎮 Mở Game Show PIN 6 số
                </a>
              </div>
              <p className="qb-subtitle">
                Tìm trong: <strong>{activeName || 'Tất cả câu hỏi'}</strong>. Nhập nội dung hoặc ID
                câu hỏi.
              </p>

              <form onSubmit={handleSearchSubmit} className="qb-search-bar">
                <div className="qb-search-input-wrap">
                  <input
                    type="search"
                    className="qb-search-input"
                    aria-label="Tìm kiếm câu hỏi"
                    placeholder="Tìm kiếm theo nội dung hoặc ID câu hỏi..."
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
                    onClick={() => setActiveTab(key)}
                  >
                    {label} ({selectedCounts[key]}/{pageCounts[key]})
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
                  disabled={filteredQuestions.length === 0}
                  onClick={handleRandomPickFromPage}
                >
                  <Shuffle size={14} /> Chọn ngẫu nhiên
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={filteredQuestions.length === 0}
                  onClick={handleSelectAllFiltered}
                >
                  <CheckSquare size={14} /> Chọn tất cả trang
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger"
                  disabled={filteredQuestions.every((q) => !selectedMap.has(q.id))}
                  onClick={handleDeselectPage}
                >
                  Bỏ chọn trang
                </button>
              </div>
            </div>

            {loading ? (
              <div className="admin-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                Đang tải câu hỏi từ api.hoc.io.vn...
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
            ) : filteredQuestions.length === 0 ? (
              <div
                className="admin-card"
                style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>📝</div>
                <strong>Không tìm thấy câu hỏi phù hợp</strong>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.86rem' }}>
                  Thử đổi từ khóa, mức độ, hoặc chọn chuyên đề khác ở thanh bên trái.
                </p>
              </div>
            ) : (
              <div className="qb-cards-list">
                {filteredQuestions.map((question, idx) => (
                  <QuizBankCard
                    key={question.id}
                    question={question}
                    index={(currentPage - 1) * PAGE_SIZE + idx}
                    isSelected={selectedMap.has(question.id)}
                    onToggleSelect={toggleSelectQuestion}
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
          <aside className="qb-sidebar-desktop" aria-label={`Cây thư mục ${localBankLabel}`}>
            <D1QuizBankSidebar
              items={localRawItems}
              loading={localLoading}
              activePath={localActivePath}
              bankScope={activeLocalScope}
              canManage={canManageActiveLocalBank}
              onSelectScope={handleLocalSelectScope}
            />
          </aside>

          {localMobileDrawerOpen && (
            <div
              className="qb-mobile-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label={`Menu dạng toán ${localBankLabel}`}
            >
              <div className="qb-mobile-panel">
                <button
                  type="button"
                  onClick={() => setLocalMobileDrawerOpen(false)}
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
                  items={localRawItems}
                  loading={localLoading}
                  activePath={localActivePath}
                  bankScope={activeLocalScope}
                  canManage={canManageActiveLocalBank}
                  onSelectScope={handleLocalSelectScope}
                />
              </div>
              <div style={{ flex: 1 }} onClick={() => setLocalMobileDrawerOpen(false)} />
            </div>
          )}

          <div className="qb-main">
            <button
              type="button"
              className="qb-mobile-drawer-btn"
              onClick={() => setLocalMobileDrawerOpen(true)}
            >
              <Menu size={16} /> Menu dạng toán {isTeacherBank ? 'GV' : 'D1'}
            </button>

            {localBanner && (
              <div
                className="admin-alert is-success"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span>{localBanner}</span>
                <button type="button" className="admin-link-btn" onClick={() => setLocalBanner('')}>
                  Đóng
                </button>
              </div>
            )}

            <section className="qb-stats-card" aria-label={`Tổng quan ${localBankLabel}`}>
              <div className="qb-stats-row">
                <strong>
                  {isTeacherBank
                    ? 'Tổng quan Ngân hàng GV (riêng tư):'
                    : 'Tổng quan kho Cloudflare D1:'}
                </strong>
                <span>
                  Tổng số câu hỏi:{' '}
                  <strong style={{ color: '#4f46e5' }}>
                    {localGlobalStats.total.toLocaleString('vi-VN')}
                  </strong>
                </span>
                <span style={{ color: '#475569', fontSize: '0.82rem' }}>
                  Trắc nghiệm (<strong>{localGlobalStats.mcq}</strong>) · Đúng/Sai (
                  <strong>{localGlobalStats.msq}</strong>) · TLN (
                  <strong>{localGlobalStats.sa}</strong>) · Tự luận (
                  <strong>{localGlobalStats.tl}</strong>) · Câu động (
                  <strong>{localGlobalStats.dynamic}</strong>)
                </span>
              </div>

              {isTeacherBank ? (
                <div style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 600 }}>
                  🔒 Ngân hàng riêng của <strong>{currentUserName || 'bạn'}</strong> · Chỉ mình bạn
                  xem, thêm/sửa/xóa và sử dụng để tạo đề.
                </div>
              ) : (
                !isAdmin && (
                  <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
                    👁️ Chế độ giáo viên: Xem và chọn câu hỏi tạo đề · Chỉ Admin mới có quyền thêm,
                    sửa hoặc xóa câu hỏi trong Ngân hàng D1 chung.
                  </div>
                )
              )}

              {localTree.length > 0 && (
                <div className="qb-subject-chips">
                  {localTree.map((gradeNode) => (
                    <button
                      key={gradeNode.path}
                      type="button"
                      className="qb-subject-chip"
                      onClick={() =>
                        handleLocalSelectScope(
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
                  {localActiveName || localAllLabel}
                </h2>
                {canManageActiveLocalBank ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary"
                      onClick={() => openLocalAddModal('single')}
                    >
                      <Plus size={14} /> Thêm câu hỏi
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => openLocalAddModal('json')}
                    >
                      <FileJson size={14} /> Import JSON
                    </button>
                  </div>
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

              <p className="qb-subtitle">
                Tìm trong: <strong>{localActiveName || localAllLabel}</strong>. Nhập nội dung, chủ
                đề hoặc ID câu hỏi.
              </p>

              <form onSubmit={handleLocalSearchSubmit} className="qb-search-bar">
                <div className="qb-search-input-wrap">
                  <input
                    type="search"
                    className="qb-search-input"
                    aria-label={`Tìm kiếm câu hỏi ${localBankLabel}`}
                    placeholder="Tìm kiếm theo nội dung, bài học, dang_toan hoặc ID..."
                    value={localSearchTerm}
                    onChange={(e) => setLocalSearchTerm(e.target.value)}
                  />
                  <button type="submit" className="admin-btn admin-btn-primary">
                    <Search size={15} /> Tìm kiếm
                  </button>
                </div>

                <select
                  aria-label={`Mức độ câu hỏi ${localBankLabel}`}
                  className="qb-select"
                  value={localDifficulty}
                  onChange={(e) => {
                    setLocalDifficulty(e.target.value as 'all' | ExamDifficulty);
                    setLocalCurrentPage(1);
                  }}
                >
                  <option value="all">Tất cả mức độ</option>
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>

                <label className="qb-check-label">
                  <input
                    type="checkbox"
                    checked={localDynamicOnly}
                    onChange={(e) => {
                      setLocalDynamicOnly(e.target.checked);
                      setLocalCurrentPage(1);
                      setLocalActiveTab('all');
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
                  Tổng số: <strong>{localScopedQuestions.length.toLocaleString('vi-VN')}</strong>{' '}
                  câu hỏi{localDynamicOnly ? ' động' : ''}
                  <span style={{ marginLeft: '0.75rem' }}>
                    TN ({localScopeTypeCounts.mcq}) · Đ/S ({localScopeTypeCounts.msq}) · TLN (
                    {localScopeTypeCounts.sa}) · TL ({localScopeTypeCounts.tl})
                  </span>
                </div>
                {localActivePath && (
                  <button
                    type="button"
                    className="admin-link-btn"
                    onClick={() => handleLocalSelectScope({}, '', localAllLabel, '')}
                  >
                    Tìm trong {localAllLabel.toLowerCase()}
                  </button>
                )}
              </div>
            </section>

            {localSelectedMap.size > 0 && (
              <div className="qb-selection-banner">
                <div>
                  Bạn đã chọn được <strong>{localSelectedCounts.mcq} câu trắc nghiệm</strong>;{' '}
                  <strong>{localSelectedCounts.msq} câu đúng sai</strong>;{' '}
                  <strong>{localSelectedCounts.sa} câu TLN</strong>
                  {localSelectedCounts.tl > 0 && (
                    <>
                      ; <strong>{localSelectedCounts.tl} câu tự luận</strong>
                    </>
                  )}
                  .
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => setLocalSelectedMap(new Map())}
                  >
                    <Trash2 size={14} /> Bỏ chọn hết ({localSelectedMap.size})
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={handleSendToCreator}
                  >
                    <FilePlus2 size={14} /> Đưa {localSelectedMap.size} câu vào Tạo đề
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
                    className={`qb-tab-btn ${localActiveTab === key ? 'is-active' : ''}`}
                    onClick={() => {
                      setLocalActiveTab(key);
                      setLocalCurrentPage(1);
                    }}
                  >
                    {label} ({localSelectedCounts[key]}/{localPageCounts[key]})
                  </button>
                ))}
              </div>

              <div className="qb-bulk-actions">
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={localRandomCount}
                  onChange={(e) =>
                    setLocalRandomCount(Math.max(1, Math.min(50, Number(e.target.value) || 10)))
                  }
                  className="qb-random-input"
                  aria-label={`Số câu chọn ngẫu nhiên trên trang ${localBankLabel}`}
                />
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={localPageQuestions.length === 0}
                  onClick={handleLocalRandomPick}
                >
                  <Shuffle size={14} /> Chọn ngẫu nhiên
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={localPageQuestions.length === 0}
                  onClick={handleLocalSelectAllPage}
                >
                  <CheckSquare size={14} /> Chọn tất cả trang
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger"
                  disabled={localPageQuestions.every(
                    (q) => !localSelectedMap.has(q.rawId ?? String(q.id)),
                  )}
                  onClick={handleLocalDeselectPage}
                >
                  Bỏ chọn trang
                </button>
              </div>
            </div>

            {localLoading ? (
              <div className="admin-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                Đang tải câu hỏi từ {localBankLabel}...
              </div>
            ) : localError ? (
              <div
                className="admin-alert is-error"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <span>{localError}</span>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => void (isTeacherBank ? loadTeacherBank(true) : loadD1Bank(true))}
                >
                  Thử lại
                </button>
              </div>
            ) : localPageQuestions.length === 0 ? (
              <div
                className="admin-card"
                style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>
                  {isTeacherBank ? '👩‍🏫' : '☁️'}
                </div>
                <strong>
                  {localRawItems.length === 0
                    ? `${localBankLabel} chưa có câu hỏi nào`
                    : 'Không tìm thấy câu hỏi phù hợp'}
                </strong>
                <p style={{ margin: '0.35rem 0 0.85rem', fontSize: '0.86rem' }}>
                  {localRawItems.length === 0
                    ? canManageActiveLocalBank
                      ? `Bấm "+ Thêm câu hỏi" hoặc "Import JSON" để nạp đề/câu hỏi vào ${localBankLabel}.`
                      : `${localBankLabel} hiện chưa có câu hỏi nào.`
                    : 'Thử đổi từ khóa, mức độ, hoặc chọn chuyên đề khác ở thanh bên trái.'}
                </p>
                {canManageActiveLocalBank && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary"
                      onClick={() => openLocalAddModal('single')}
                    >
                      <Plus size={14} /> Thêm câu hỏi
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() => openLocalAddModal('json')}
                    >
                      <FileJson size={14} /> Import JSON
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="qb-cards-list">
                {localPageQuestions.map((question, idx) => (
                  <QuizBankCard
                    key={question.rawId ?? question.id}
                    question={question}
                    index={(localSafePage - 1) * PAGE_SIZE + idx}
                    isSelected={localSelectedMap.has(question.rawId ?? String(question.id))}
                    onToggleSelect={toggleLocalSelectQuestion}
                    onEdit={canManageActiveLocalBank ? openLocalEditModal : undefined}
                    onDelete={
                      canManageActiveLocalBank
                        ? (q) => void handleDeleteLocalQuestion(q)
                        : undefined
                    }
                  />
                ))}
              </div>
            )}

            {localFilteredByType.length > PAGE_SIZE && (
              <div
                className="qb-pagination"
                role="navigation"
                aria-label={`Phân trang câu hỏi ${localBankLabel}`}
              >
                <button
                  type="button"
                  className="qb-page-btn"
                  disabled={localSafePage === 1}
                  onClick={() => setLocalCurrentPage((p) => Math.max(1, p - 1))}
                >
                  « Trước
                </button>
                {localPageNumbers.map((page, idx) =>
                  page === '...' ? (
                    <span
                      key={`local-dots-${idx}`}
                      style={{ padding: '0 0.35rem', color: '#6b7280' }}
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      className={`qb-page-btn ${page === localSafePage ? 'is-active' : ''}`}
                      onClick={() => setLocalCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  className="qb-page-btn"
                  disabled={localSafePage >= localTotalPages}
                  onClick={() => setLocalCurrentPage((p) => Math.min(localTotalPages, p + 1))}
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
          sourceLabel={
            bankSource === 'teacher'
              ? 'Ngân hàng GV'
              : bankSource === 'd1'
                ? 'Ngân hàng D1'
                : 'api.hoc.io.vn'
          }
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
          bankScope={activeLocalScope}
          editingRecord={editingLocalRecord}
          defaultGrade={localScope.grade || 'Toán 9'}
          defaultChapter={localScope.chapter || 'Học kỳ 1'}
          defaultLesson={localScope.lesson || ''}
          defaultQuestionType={localScope.questionType || ''}
          existingGrades={localExistingGrades}
          existingChapters={localExistingChapters}
          existingLessons={localExistingLessons}
          onClose={() => {
            setAddModalOpen(false);
            setEditingLocalRecord(null);
          }}
          onSaved={({ insertedCount, targetGrade }) => {
            setEditingLocalRecord(null);
            setLocalBanner(
              `✅ Đã lưu ${insertedCount} câu hỏi vào ${localBankLabel} (${targetGrade})!`,
            );
            if (isTeacherBank) {
              void loadTeacherBank(true);
            } else {
              void loadD1Bank(true);
            }
          }}
          onUpdated={(updated, syncSummary) => {
            if (isTeacherBank) {
              setTeacherRawItems((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item)),
              );
            } else {
              setD1RawItems((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item)),
              );
            }
            setLocalSelectedMap((prev) => {
              if (!prev.has(updated.id)) return prev;
              const next = new Map(prev);
              next.set(updated.id, d1RecordToQuizBankQuestion(updated, 0));
              return next;
            });
            setEditingLocalRecord(null);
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
            setLocalBanner(
              `✅ Đã cập nhật câu hỏi #${updated.id} trong ${localBankLabel}${syncNote}!`,
            );
          }}
        />
      )}
    </div>
  );
}
