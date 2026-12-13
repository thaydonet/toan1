import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import type {
  BankQuestionRecord,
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

function readInitialSource(): 'mysql' | 'd1' {
  if (typeof window === 'undefined') return 'mysql';
  return new URLSearchParams(window.location.search).get('source') === 'd1' ? 'd1' : 'mysql';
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
  onSendToExamCreator: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function QuizBankTab({ onSendToExamCreator }: QuizBankTabProps) {
  const [bankSource, setBankSource] = useState<'mysql' | 'd1'>(readInitialSource);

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

  // ---------------- D1 (Cloudflare D1) state ----------------
  const [d1RawItems, setD1RawItems] = useState<BankQuestionRecord[]>([]);
  const [d1LoadedOnce, setD1LoadedOnce] = useState(false);
  const [d1Loading, setD1Loading] = useState(false);
  const [d1Error, setD1Error] = useState('');
  const [d1Banner, setD1Banner] = useState('');

  const [d1Scope, setD1Scope] = useState<D1BankScope>({});
  const [d1ActivePath, setD1ActivePath] = useState('');
  const [d1ActiveName, setD1ActiveName] = useState('Tất cả câu hỏi D1');
  const [d1ActiveGrade, setD1ActiveGrade] = useState('');

  const [d1SearchTerm, setD1SearchTerm] = useState('');
  const [d1SubmittedSearch, setD1SubmittedSearch] = useState('');
  const [d1Difficulty, setD1Difficulty] = useState<'all' | ExamDifficulty>('all');
  const [d1DynamicOnly, setD1DynamicOnly] = useState(false);
  const [d1ActiveTab, setD1ActiveTab] = useState<'all' | ExamQuestionType>('all');
  const [d1CurrentPage, setD1CurrentPage] = useState(1);
  const [d1RandomCount, setD1RandomCount] = useState(10);
  const [d1SelectedMap, setD1SelectedMap] = useState<Map<string, QuizBankQuestion>>(new Map());
  const [d1MobileDrawerOpen, setD1MobileDrawerOpen] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState<'single' | 'json'>('single');
  const [editingD1Record, setEditingD1Record] = useState<BankQuestionRecord | null>(null);

  const loadD1Bank = useCallback(async (showSpinner = true) => {
    if (showSpinner) setD1Loading(true);
    setD1Error('');
    try {
      const res = await apiRequest<{ items: BankQuestionRecord[] }>('/api/v1/admin/bank');
      setD1RawItems(res.items ?? []);
      setD1LoadedOnce(true);
    } catch (err) {
      setD1Error(err instanceof Error ? err.message : 'Không tải được câu hỏi từ Ngân hàng D1.');
    } finally {
      if (showSpinner) setD1Loading(false);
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

  // ---------------- D1 Handlers & Computed ----------------
  const d1Tree = useMemo(() => buildD1SidebarTree(d1RawItems), [d1RawItems]);

  const d1ExistingChapters = useMemo(() => {
    const set = new Set<string>();
    for (const item of d1RawItems) {
      const ch = item.chapter.trim();
      if (ch && ch !== 'Chung') set.add(ch);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'vi'));
  }, [d1RawItems]);

  const d1ExistingLessons = useMemo(() => {
    const set = new Set<string>();
    for (const item of d1RawItems) {
      const l = item.lesson.trim();
      if (l && l !== 'Chung') set.add(l);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'vi'));
  }, [d1RawItems]);

  const d1MappedQuestions = useMemo(
    () => d1RawItems.map((record, idx) => d1RecordToQuizBankQuestion(record, idx)),
    [d1RawItems],
  );

  const d1GlobalStats = useMemo(() => {
    let mcq = 0;
    let msq = 0;
    let sa = 0;
    let tl = 0;
    let dynamic = 0;
    for (const q of d1MappedQuestions) {
      if (q.type === 'mcq') mcq += 1;
      else if (q.type === 'msq') msq += 1;
      else if (q.type === 'sa') sa += 1;
      else if (q.type === 'tl') tl += 1;
      if (q.isDynamic) dynamic += 1;
    }
    return { total: d1MappedQuestions.length, mcq, msq, sa, tl, dynamic };
  }, [d1MappedQuestions]);

  const d1ScopedQuestions = useMemo(() => {
    const kw = d1SubmittedSearch.trim().toLowerCase();
    return d1MappedQuestions.filter((q) => {
      if (d1Scope.grade && (q.subjectName || 'Khác') !== d1Scope.grade) return false;
      if (d1Scope.chapter && (q.chapterName || 'Chung') !== d1Scope.chapter) return false;
      if (d1Scope.lesson && (q.lessonName || 'Chung') !== d1Scope.lesson) return false;
      if (d1Scope.questionType && (q.questionTypeName || '') !== d1Scope.questionType) {
        return false;
      }
      if (d1Difficulty !== 'all' && q.difficulty !== d1Difficulty) return false;
      if (d1DynamicOnly && !q.isDynamic) return false;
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
  }, [d1MappedQuestions, d1Scope, d1Difficulty, d1DynamicOnly, d1SubmittedSearch]);

  const d1ScopeTypeCounts = useMemo<QuizBankTypeCounts>(() => {
    const counts: QuizBankTypeCounts = { mcq: 0, msq: 0, sa: 0, tl: 0 };
    for (const q of d1ScopedQuestions) {
      counts[q.type] += 1;
    }
    return counts;
  }, [d1ScopedQuestions]);

  const d1FilteredByType = useMemo(() => {
    if (d1ActiveTab === 'all') return d1ScopedQuestions;
    return d1ScopedQuestions.filter((q) => q.type === d1ActiveTab);
  }, [d1ScopedQuestions, d1ActiveTab]);

  const d1TotalPages = Math.max(1, Math.ceil(d1FilteredByType.length / PAGE_SIZE));
  const d1SafePage = Math.min(d1CurrentPage, d1TotalPages);

  const d1PageQuestions = useMemo(() => {
    const start = (d1SafePage - 1) * PAGE_SIZE;
    return d1FilteredByType.slice(start, start + PAGE_SIZE);
  }, [d1FilteredByType, d1SafePage]);

  const d1PageCounts = useMemo(
    () => ({
      all: d1ScopedQuestions.length,
      mcq: d1ScopeTypeCounts.mcq,
      msq: d1ScopeTypeCounts.msq,
      sa: d1ScopeTypeCounts.sa,
      tl: d1ScopeTypeCounts.tl,
    }),
    [d1ScopedQuestions.length, d1ScopeTypeCounts],
  );

  const d1SelectedCounts = useMemo(() => {
    let mcq = 0;
    let msq = 0;
    let sa = 0;
    let tl = 0;
    d1SelectedMap.forEach((q) => {
      if (q.type === 'mcq') mcq += 1;
      else if (q.type === 'msq') msq += 1;
      else if (q.type === 'sa') sa += 1;
      else if (q.type === 'tl') tl += 1;
    });
    return { all: d1SelectedMap.size, mcq, msq, sa, tl };
  }, [d1SelectedMap]);

  const d1PageNumbers = useMemo(
    () => computePageNumbers(d1SafePage, d1TotalPages),
    [d1SafePage, d1TotalPages],
  );

  const toggleD1SelectQuestion = useCallback((question: QuizBankQuestion) => {
    const key = question.rawId ?? String(question.id);
    setD1SelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(key)) next.delete(key);
      else next.set(key, question);
      return next;
    });
  }, []);

  const handleD1SelectScope = (
    scope: D1BankScope,
    path: string,
    name: string,
    gradeName: string,
  ) => {
    setD1Scope(scope);
    setD1ActivePath(path);
    setD1ActiveName(name);
    setD1ActiveGrade(gradeName);
    setD1CurrentPage(1);
    setD1MobileDrawerOpen(false);
  };

  const handleD1SearchSubmit = (e: SyntheticEvent) => {
    e.preventDefault();
    setD1CurrentPage(1);
    setD1SubmittedSearch(d1SearchTerm.trim());
  };

  const handleD1SelectAllPage = () => {
    setD1SelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of d1PageQuestions) {
        next.set(q.rawId ?? String(q.id), q);
      }
      return next;
    });
  };

  const handleD1DeselectPage = () => {
    setD1SelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of d1PageQuestions) {
        next.delete(q.rawId ?? String(q.id));
      }
      return next;
    });
  };

  const handleD1RandomPick = () => {
    const unselected = d1PageQuestions.filter((q) => !d1SelectedMap.has(q.rawId ?? String(q.id)));
    const pool = unselected.length > 0 ? [...unselected] : [...d1PageQuestions];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = pool[i];
      const b = pool[j];
      if (a && b) {
        pool[i] = b;
        pool[j] = a;
      }
    }
    const picked = pool.slice(0, Math.min(d1RandomCount, pool.length));
    setD1SelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of picked) {
        next.set(q.rawId ?? String(q.id), q);
      }
      return next;
    });
  };

  const handleDeleteD1Question = async (question: QuizBankQuestion) => {
    const rawId = question.rawId ?? String(question.id);
    if (typeof window !== 'undefined' && !window.confirm('Xóa câu hỏi này khỏi Ngân hàng D1?')) {
      return;
    }
    try {
      await apiRequest(`/api/v1/admin/bank/${encodeURIComponent(rawId)}`, { method: 'DELETE' });
      setD1RawItems((prev) => prev.filter((item) => item.id !== rawId));
      setD1SelectedMap((prev) => {
        const next = new Map(prev);
        next.delete(rawId);
        return next;
      });
      setD1Banner('✅ Đã xóa câu hỏi khỏi Ngân hàng D1.');
    } catch (err) {
      setD1Error(err instanceof Error ? err.message : 'Không thể xóa câu hỏi khỏi D1.');
    }
  };

  const d1SelectedList = useMemo(() => Array.from(d1SelectedMap.values()), [d1SelectedMap]);
  const d1ResolvedGradeHint = detectGradeFromSubjectName(d1ActiveGrade || d1ActiveName);
  const d1ResolvedTitleHint =
    d1ActiveName && d1ActivePath
      ? `Đề ${d1ActiveName} (${d1SelectedList.length} câu)`
      : `Đề từ Ngân hàng D1 (${d1SelectedList.length} câu)`;

  const activeSelectedList = bankSource === 'd1' ? d1SelectedList : mysqlSelectedList;
  const activeTitleHint =
    bankSource === 'd1' ? d1ResolvedTitleHint : mysqlResolvedTitleHint;
  const activeGradeHint =
    bankSource === 'd1' ? d1ResolvedGradeHint : mysqlResolvedGradeHint;

  const handleSendToCreator = () => {
    if (activeSelectedList.length === 0) return;
    const examQuestions = activeSelectedList.map((q) =>
      toExamQuestion(q, { materializeDynamic: false }),
    );
    onSendToExamCreator(examQuestions, activeTitleHint, activeGradeHint);
  };

  const openD1AddModal = (tab: 'single' | 'json') => {
    setEditingD1Record(null);
    setAddModalTab(tab);
    setAddModalOpen(true);
  };

  const openD1EditModal = (question: QuizBankQuestion) => {
    const rawId = question.rawId ?? String(question.id);
    const record = d1RawItems.find((item) => item.id === rawId);
    if (!record) return;
    setEditingD1Record(record);
    setAddModalTab('single');
    setAddModalOpen(true);
  };

  return (
    <div>
      {/* Source Switcher + Quick Add / Import Bar */}
      <div className="qb-source-bar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            className={`admin-btn ${bankSource === 'mysql' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setBankSource('mysql')}
          >
            🌐 Ngân hàng api.hoc.io.vn (Toán 10–12)
            {stats ? ` (${stats.total_questions.toLocaleString('vi-VN')})` : ''}
          </button>
          <button
            type="button"
            className={`admin-btn ${bankSource === 'd1' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setBankSource('d1')}
          >
            ☁️ Ngân hàng D1 (Toán 1–9 · Học kỳ 1, 2)
            {d1LoadedOnce ? ` (${d1RawItems.length})` : ''}
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => openD1AddModal('single')}
          >
            <Plus size={15} /> Thêm câu hỏi
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => openD1AddModal('json')}
          >
            <FileJson size={15} /> Import JSON
          </button>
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
          <aside className="qb-sidebar-desktop" aria-label="Cây thư mục ngân hàng D1">
            <D1QuizBankSidebar
              items={d1RawItems}
              loading={d1Loading}
              activePath={d1ActivePath}
              onSelectScope={handleD1SelectScope}
            />
          </aside>

          {d1MobileDrawerOpen && (
            <div
              className="qb-mobile-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Menu dạng toán D1"
            >
              <div className="qb-mobile-panel">
                <button
                  type="button"
                  onClick={() => setD1MobileDrawerOpen(false)}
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
                  items={d1RawItems}
                  loading={d1Loading}
                  activePath={d1ActivePath}
                  onSelectScope={handleD1SelectScope}
                />
              </div>
              <div style={{ flex: 1 }} onClick={() => setD1MobileDrawerOpen(false)} />
            </div>
          )}

          <div className="qb-main">
            <button
              type="button"
              className="qb-mobile-drawer-btn"
              onClick={() => setD1MobileDrawerOpen(true)}
            >
              <Menu size={16} /> Menu dạng toán D1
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
                <button
                  type="button"
                  className="admin-link-btn"
                  onClick={() => setD1Banner('')}
                >
                  Đóng
                </button>
              </div>
            )}

            <section className="qb-stats-card" aria-label="Tổng quan ngân hàng D1">
              <div className="qb-stats-row">
                <strong>Tổng quan kho Cloudflare D1:</strong>
                <span>
                  Tổng số câu hỏi:{' '}
                  <strong style={{ color: '#4f46e5' }}>
                    {d1GlobalStats.total.toLocaleString('vi-VN')}
                  </strong>
                </span>
                <span style={{ color: '#475569', fontSize: '0.82rem' }}>
                  Trắc nghiệm (<strong>{d1GlobalStats.mcq}</strong>) · Đúng/Sai (
                  <strong>{d1GlobalStats.msq}</strong>) · TLN (<strong>{d1GlobalStats.sa}</strong>
                  ) · Tự luận (<strong>{d1GlobalStats.tl}</strong>) · Câu động (
                  <strong>{d1GlobalStats.dynamic}</strong>)
                </span>
              </div>

              {d1Tree.length > 0 && (
                <div className="qb-subject-chips">
                  {d1Tree.map((gradeNode) => (
                    <button
                      key={gradeNode.path}
                      type="button"
                      className="qb-subject-chip"
                      onClick={() =>
                        handleD1SelectScope(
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
                  {d1ActiveName || 'Ngân hàng câu hỏi D1'}
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => openD1AddModal('single')}
                  >
                    <Plus size={14} /> Thêm câu hỏi
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => openD1AddModal('json')}
                  >
                    <FileJson size={14} /> Import JSON
                  </button>
                </div>
              </div>

              <p className="qb-subtitle">
                Tìm trong: <strong>{d1ActiveName || 'Tất cả câu hỏi D1'}</strong>. Nhập nội dung,
                chủ đề hoặc ID câu hỏi.
              </p>

              <form onSubmit={handleD1SearchSubmit} className="qb-search-bar">
                <div className="qb-search-input-wrap">
                  <input
                    type="search"
                    className="qb-search-input"
                    aria-label="Tìm kiếm câu hỏi D1"
                    placeholder="Tìm kiếm theo nội dung, bài học, dang_toan hoặc ID..."
                    value={d1SearchTerm}
                    onChange={(e) => setD1SearchTerm(e.target.value)}
                  />
                  <button type="submit" className="admin-btn admin-btn-primary">
                    <Search size={15} /> Tìm kiếm
                  </button>
                </div>

                <select
                  aria-label="Mức độ câu hỏi D1"
                  className="qb-select"
                  value={d1Difficulty}
                  onChange={(e) => {
                    setD1Difficulty(e.target.value as 'all' | ExamDifficulty);
                    setD1CurrentPage(1);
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
                    checked={d1DynamicOnly}
                    onChange={(e) => {
                      setD1DynamicOnly(e.target.checked);
                      setD1CurrentPage(1);
                      setD1ActiveTab('all');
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
                  Tổng số: <strong>{d1ScopedQuestions.length.toLocaleString('vi-VN')}</strong> câu
                  hỏi{d1DynamicOnly ? ' động' : ''}
                  <span style={{ marginLeft: '0.75rem' }}>
                    TN ({d1ScopeTypeCounts.mcq}) · Đ/S ({d1ScopeTypeCounts.msq}) · TLN (
                    {d1ScopeTypeCounts.sa}) · TL ({d1ScopeTypeCounts.tl})
                  </span>
                </div>
                {d1ActivePath && (
                  <button
                    type="button"
                    className="admin-link-btn"
                    onClick={() => handleD1SelectScope({}, '', 'Tất cả câu hỏi D1', '')}
                  >
                    Tìm trong tất cả câu hỏi D1
                  </button>
                )}
              </div>
            </section>

            {d1SelectedMap.size > 0 && (
              <div className="qb-selection-banner">
                <div>
                  Bạn đã chọn được <strong>{d1SelectedCounts.mcq} câu trắc nghiệm</strong>;{' '}
                  <strong>{d1SelectedCounts.msq} câu đúng sai</strong>;{' '}
                  <strong>{d1SelectedCounts.sa} câu TLN</strong>
                  {d1SelectedCounts.tl > 0 && (
                    <>
                      ; <strong>{d1SelectedCounts.tl} câu tự luận</strong>
                    </>
                  )}
                  .
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => setD1SelectedMap(new Map())}
                  >
                    <Trash2 size={14} /> Bỏ chọn hết ({d1SelectedMap.size})
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={handleSendToCreator}
                  >
                    <FilePlus2 size={14} /> Đưa {d1SelectedMap.size} câu vào Tạo đề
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
                    className={`qb-tab-btn ${d1ActiveTab === key ? 'is-active' : ''}`}
                    onClick={() => {
                      setD1ActiveTab(key);
                      setD1CurrentPage(1);
                    }}
                  >
                    {label} ({d1SelectedCounts[key]}/{d1PageCounts[key]})
                  </button>
                ))}
              </div>

              <div className="qb-bulk-actions">
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={d1RandomCount}
                  onChange={(e) =>
                    setD1RandomCount(Math.max(1, Math.min(50, Number(e.target.value) || 10)))
                  }
                  className="qb-random-input"
                  aria-label="Số câu chọn ngẫu nhiên trên trang D1"
                />
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={d1PageQuestions.length === 0}
                  onClick={handleD1RandomPick}
                >
                  <Shuffle size={14} /> Chọn ngẫu nhiên
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={d1PageQuestions.length === 0}
                  onClick={handleD1SelectAllPage}
                >
                  <CheckSquare size={14} /> Chọn tất cả trang
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger"
                  disabled={d1PageQuestions.every(
                    (q) => !d1SelectedMap.has(q.rawId ?? String(q.id)),
                  )}
                  onClick={handleD1DeselectPage}
                >
                  Bỏ chọn trang
                </button>
              </div>
            </div>

            {d1Loading ? (
              <div className="admin-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                Đang tải câu hỏi từ Ngân hàng D1...
              </div>
            ) : d1Error ? (
              <div
                className="admin-alert is-error"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <span>{d1Error}</span>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => void loadD1Bank()}
                >
                  Thử lại
                </button>
              </div>
            ) : d1PageQuestions.length === 0 ? (
              <div
                className="admin-card"
                style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>☁️</div>
                <strong>
                  {d1RawItems.length === 0
                    ? 'Ngân hàng D1 chưa có câu hỏi nào'
                    : 'Không tìm thấy câu hỏi phù hợp'}
                </strong>
                <p style={{ margin: '0.35rem 0 0.85rem', fontSize: '0.86rem' }}>
                  {d1RawItems.length === 0
                    ? 'Bấm "+ Thêm câu hỏi" hoặc "Import JSON" để nạp đề/câu hỏi vào Ngân hàng D1.'
                    : 'Thử đổi từ khóa, mức độ, hoặc chọn chuyên đề khác ở thanh bên trái.'}
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => openD1AddModal('single')}
                  >
                    <Plus size={14} /> Thêm câu hỏi
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => openD1AddModal('json')}
                  >
                    <FileJson size={14} /> Import JSON
                  </button>
                </div>
              </div>
            ) : (
              <div className="qb-cards-list">
                {d1PageQuestions.map((question, idx) => (
                  <QuizBankCard
                    key={question.rawId ?? question.id}
                    question={question}
                    index={(d1SafePage - 1) * PAGE_SIZE + idx}
                    isSelected={d1SelectedMap.has(question.rawId ?? String(question.id))}
                    onToggleSelect={toggleD1SelectQuestion}
                    onEdit={openD1EditModal}
                    onDelete={(q) => void handleDeleteD1Question(q)}
                  />
                ))}
              </div>
            )}

            {d1FilteredByType.length > PAGE_SIZE && (
              <div className="qb-pagination" role="navigation" aria-label="Phân trang câu hỏi D1">
                <button
                  type="button"
                  className="qb-page-btn"
                  disabled={d1SafePage === 1}
                  onClick={() => setD1CurrentPage((p) => Math.max(1, p - 1))}
                >
                  « Trước
                </button>
                {d1PageNumbers.map((page, idx) =>
                  page === '...' ? (
                    <span
                      key={`d1-dots-${idx}`}
                      style={{ padding: '0 0.35rem', color: '#6b7280' }}
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      className={`qb-page-btn ${page === d1SafePage ? 'is-active' : ''}`}
                      onClick={() => setD1CurrentPage(page)}
                    >
                      {page}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  className="qb-page-btn"
                  disabled={d1SafePage >= d1TotalPages}
                  onClick={() => setD1CurrentPage((p) => Math.min(d1TotalPages, p + 1))}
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
          sourceLabel={bankSource === 'd1' ? 'Ngân hàng D1' : 'api.hoc.io.vn'}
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
          editingRecord={editingD1Record}
          defaultGrade={d1Scope.grade || 'Toán 9'}
          defaultChapter={d1Scope.chapter || 'Học kỳ 1'}
          defaultLesson={d1Scope.lesson || ''}
          defaultQuestionType={d1Scope.questionType || ''}
          existingChapters={d1ExistingChapters}
          existingLessons={d1ExistingLessons}
          onClose={() => {
            setAddModalOpen(false);
            setEditingD1Record(null);
          }}
          onSaved={({ insertedCount, targetGrade }) => {
            setEditingD1Record(null);
            setBankSource('d1');
            setD1Banner(
              `✅ Đã lưu ${insertedCount} câu hỏi vào Ngân hàng D1 (${targetGrade})!`,
            );
            void loadD1Bank(true);
          }}
          onUpdated={(updated) => {
            setD1RawItems((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item)),
            );
            setD1SelectedMap((prev) => {
              if (!prev.has(updated.id)) return prev;
              const next = new Map(prev);
              next.set(updated.id, d1RecordToQuizBankQuestion(updated, 0));
              return next;
            });
            setEditingD1Record(null);
            setD1Banner(`✅ Đã cập nhật câu hỏi #${updated.id} trong Ngân hàng D1!`);
          }}
        />
      )}
    </div>
  );
}
