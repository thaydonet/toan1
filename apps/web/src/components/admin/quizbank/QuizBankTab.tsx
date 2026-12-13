import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import type { ExamDifficulty, ExamQuestion, ExamQuestionType } from '@toan1/shared';
import {
  CheckSquare,
  Download,
  FilePlus2,
  Menu,
  Search,
  Shuffle,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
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

interface QuizBankTabProps {
  onSendToExamCreator: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function QuizBankTab({ onSendToExamCreator }: QuizBankTabProps) {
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
    void loadQuestions();
  }, [loadQuestions]);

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
      const a = pool[i]!;
      const b = pool[j]!;
      pool[i] = b;
      pool[j] = a;
    }
    const picked = pool.slice(0, Math.min(randomCount, pool.length));
    setSelectedMap((prev) => {
      const next = new Map(prev);
      for (const q of picked) next.set(q.id, q);
      return next;
    });
  };

  const selectedList = useMemo(() => Array.from(selectedMap.values()), [selectedMap]);
  const resolvedGradeHint = detectGradeFromSubjectName(activeSubjectName || activeName);
  const resolvedTitleHint = activeName
    ? `Đề ${activeName} (${selectedList.length} câu)`
    : `Đề từ Ngân hàng (${selectedList.length} câu)`;

  const handleSendToCreator = () => {
    if (selectedList.length === 0) return;
    const examQuestions = selectedList.map((q) => toExamQuestion(q, { materializeDynamic: false }));
    onSendToExamCreator(examQuestions, resolvedTitleHint, resolvedGradeHint);
  };

  const totalPages = Math.max(1, Math.ceil(totalQuestions / PAGE_SIZE));
  const pageNumbers = useMemo(() => {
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
  }, [currentPage, totalPages]);

  return (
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
                  <strong>{stats.by_type.msq}</strong>) · TLN (<strong>{stats.by_type.sa}</strong>)
                  · Tự luận (<strong>{stats.by_type.tl}</strong>)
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
            Tìm trong: <strong>{activeName || 'Tất cả câu hỏi'}</strong>. Nhập nội dung hoặc ID câu
            hỏi.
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

      {selectedMap.size > 0 && (
        <div className="qb-floating-actions">
          <button
            type="button"
            className="qb-float-btn qb-float-btn--purple"
            onClick={handleSendToCreator}
          >
            <FilePlus2 size={16} />
            <span>Đưa vào Tạo đề</span>
            <span className="qb-float-count">{selectedMap.size}</span>
          </button>

          <button
            type="button"
            className="qb-float-btn qb-float-btn--green"
            onClick={() => setShowExportModal(true)}
          >
            <Download size={16} />
            <span>Tải / In đề</span>
            <span className="qb-float-count">{selectedMap.size}</span>
          </button>

          <button
            type="button"
            className="qb-float-btn qb-float-btn--indigo"
            onClick={() => setShowQuickCreateModal(true)}
          >
            <Zap size={16} />
            <span>Xuất bản nhanh</span>
            <span className="qb-float-count">{selectedMap.size}</span>
          </button>
        </div>
      )}

      {showQuickCreateModal && (
        <QuickCreateExamModal
          isOpen={showQuickCreateModal}
          onClose={() => setShowQuickCreateModal(false)}
          selectedQuestions={selectedList}
          defaultTitle={resolvedTitleHint}
          defaultGrade={resolvedGradeHint}
        />
      )}

      {showExportModal && (
        <ExportExamModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          selectedQuestions={selectedList}
          defaultTitle={resolvedTitleHint}
        />
      )}
    </div>
  );
}
