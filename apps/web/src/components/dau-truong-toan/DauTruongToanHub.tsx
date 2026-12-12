import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExamDifficulty, ExamQuestion } from '@toan1/shared';
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  ARENA_LEVEL_SECTIONS,
  getArenaGradeById,
  getArenaLevelSections,
  getArenaQuestionsForGrade,
  type ArenaBankQuestion,
  type ArenaLevelFilter,
} from '../../data/dau-truong-toan/arena-bank';
import { getLearningCatalog } from '../../lib/hoc-toan/service';
import {
  fetchQuizBankChapters,
  fetchQuizBankQuestionsByGrade,
  fetchQuizBankStats,
  fetchQuizBankSubjects,
  type QuizBankChapter,
  type QuizBankStats,
} from '../../lib/exam/quizbankApi';
import {
  generateArenaQuestion,
  type ArenaClassGrade,
  type ArenaGradeInfo,
} from '../../lib/math-arena';
import ExamMathContent from '../exam/ExamMathContent';
import './dau-truong-toan.css';

const FILTER_OPTIONS: readonly { id: ArenaLevelFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả (12 lớp)' },
  { id: 'tieu-hoc', label: '🌱 Tiểu học (Lớp 1–5)' },
  { id: 'thcs', label: '📐 THCS (Lớp 6–9)' },
  { id: 'thpt', label: '🎓 THPT (Lớp 10–12)' },
];

type RoomMode = 'exam10' | 'speed60';

function examQuestionToArenaQuestion(q: ExamQuestion): ArenaBankQuestion {
  const letters = ['A', 'B', 'C', 'D'] as const;
  const options = [q.option_a ?? '', q.option_b ?? '', q.option_c ?? '', q.option_d ?? ''];
  const correctLetter = (q.correct_option ?? 'A').trim().toUpperCase();
  const idx = letters.indexOf(correctLetter as (typeof letters)[number]);
  return {
    id: q.id,
    prompt: q.question,
    options,
    answerIndex: idx >= 0 ? idx : 0,
    ...(q.explanation ? { explanation: q.explanation } : {}),
  };
}

function buildFallbackQuestions(gradeId: ArenaClassGrade, count = 10): ArenaBankQuestion[] {
  const list: ArenaBankQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const generated = generateArenaQuestion(gradeId);
    const answerIndex = generated.options.indexOf(generated.answer);
    list.push({
      id: `${generated.id}-${i}`,
      prompt: generated.prompt,
      options: generated.options.map((n) => String(n)),
      answerIndex: answerIndex >= 0 ? answerIndex : 0,
      explanation: `Đáp án đúng là ${generated.answer}.`,
    });
  }
  return list;
}

function GradeQuizRunner({
  grade,
  questions,
  mode,
  onReloadSet,
}: {
  grade: ArenaGradeInfo;
  questions: readonly ArenaBankQuestion[];
  mode: RoomMode;
  onReloadSet?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [done, setDone] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);

  const current = questions[index];

  const reset = () => {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setAnswered(0);
    setDone(false);
    setTimeLeft(60);
  };

  useEffect(() => {
    if (mode !== 'speed60' || done) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, done]);

  const handlePick = (optIdx: number) => {
    if (picked !== null || !current || done) return;
    setPicked(optIdx);
    setAnswered((prev) => prev + 1);
    if (optIdx === current.answerIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setDone(true);
      return;
    }
    setIndex((prev) => prev + 1);
    setPicked(null);
  };

  if (done || !current) {
    return (
      <div className="dt-empty-box">
        <h3>
          Hoàn thành Đấu trường {grade.label}: {score}/{mode === 'speed60' ? answered : questions.length}{' '}
          câu đúng
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', justifyContent: 'center' }}>
          <button type="button" className="dt-cta-btn" onClick={reset}>
            Thi lại bộ này
          </button>
          {onReloadSet && (
            <button type="button" className="dt-close-btn" onClick={onReloadSet}>
              <RefreshCw size={14} /> Đổi bộ câu hỏi mới
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="dt-quiz">
      <div className="dt-quiz__meta">
        <span>
          Câu {index + 1}/{questions.length}
        </span>
        {mode === 'speed60' && <span>⏱️ Còn {timeLeft}s</span>}
        <span>Điểm đúng: {score}</span>
      </div>
      <div className="dt-quiz__prompt">
        <ExamMathContent content={current.prompt} />
      </div>
      <div className="dt-quiz__options">
        {current.options.map((opt, optIdx) => {
          let cls = 'dt-quiz__opt';
          if (picked !== null) {
            if (optIdx === current.answerIndex) cls += ' is-correct';
            else if (optIdx === picked) cls += ' is-wrong';
          }
          const letter = ['A', 'B', 'C', 'D'][optIdx] ?? String(optIdx + 1);
          return (
            <button
              key={`${current.id}-${optIdx}`}
              type="button"
              className={cls}
              onClick={() => handlePick(optIdx)}
              disabled={picked !== null}
            >
              <span style={{ marginRight: '0.4rem', fontWeight: 800 }}>{letter}.</span>
              <ExamMathContent content={opt} inline />
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {current.explanation && (
            <div
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: '0.75rem',
                background: '#f4faf6',
                border: '1px solid #c4dfcf',
                fontSize: '0.9rem',
              }}
            >
              <strong style={{ display: 'block', marginBottom: '0.2rem' }}>Giải thích:</strong>
              <ExamMathContent content={current.explanation} />
            </div>
          )}
          <div>
            <button type="button" className="dt-cta-btn" onClick={handleNext}>
              {index + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function DauTruongToanHub() {
  const [levelFilter, setLevelFilter] = useState<ArenaLevelFilter>('all');
  const [selectedGradeId, setSelectedGradeId] = useState<ArenaClassGrade | null>(null);
  const [roomMode, setRoomMode] = useState<RoomMode>('exam10');
  const [bankStats, setBankStats] = useState<QuizBankStats | null>(null);

  const [chapters, setChapters] = useState<QuizBankChapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<number>(0);
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | ExamDifficulty>('all');
  const [roomQuestions, setRoomQuestions] = useState<ArenaBankQuestion[]>([]);
  const [roomSourceLabel, setRoomSourceLabel] = useState('');
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomNonce, setRoomNonce] = useState(0);

  const roomRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('lop');
    const matched = getArenaGradeById(param);
    if (matched) {
      setSelectedGradeId(matched.id);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchQuizBankStats()
      .then((data) => {
        if (active) setBankStats(data);
      })
      .catch(() => {
        /* ignore offline */
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleSections = useMemo(() => getArenaLevelSections(levelFilter), [levelFilter]);
  const selectedGrade = useMemo(() => getArenaGradeById(selectedGradeId), [selectedGradeId]);

  const gradeNumber = useMemo(() => {
    if (!selectedGrade) return 0;
    const match = /(\d+)/.exec(selectedGrade.id);
    return match?.[1] ? Number.parseInt(match[1], 10) : 0;
  }, [selectedGrade]);

  // Load chapters when a THPT grade (10-12) is opened
  useEffect(() => {
    setSelectedChapterId(0);
    setSelectedDifficulty('all');
    if (gradeNumber < 10 || gradeNumber > 12) {
      setChapters([]);
      return;
    }
    let active = true;
    void fetchQuizBankSubjects()
      .then((subjects) => {
        const match = subjects.find(
          (s) => s.grade === gradeNumber || new RegExp(`toán\\s*${gradeNumber}\\b`, 'i').test(s.name),
        );
        if (!match) return [];
        return fetchQuizBankChapters(match.id);
      })
      .then((list) => {
        if (active) setChapters(list);
      })
      .catch(() => {
        if (active) setChapters([]);
      });
    return () => {
      active = false;
    };
  }, [gradeNumber]);

  const loadRoomQuestions = useCallback(async () => {
    if (!selectedGrade) {
      setRoomQuestions([]);
      return;
    }

    const staticSlot = getArenaQuestionsForGrade(selectedGrade.id);
    if (staticSlot.length > 0) {
      setRoomQuestions([...staticSlot]);
      setRoomSourceLabel('Ngân hàng Đấu trường');
      return;
    }

    setRoomLoading(true);
    try {
      if (gradeNumber >= 10 && gradeNumber <= 12) {
        const res = await fetchQuizBankQuestionsByGrade(gradeNumber as 10 | 11 | 12, {
          chapterId: selectedChapterId || undefined,
          difficulty: selectedDifficulty !== 'all' ? selectedDifficulty : undefined,
          onlyMcq: true,
          count: 10,
        });
        if (res.questions.length > 0) {
          setRoomQuestions(res.questions.map(examQuestionToArenaQuestion));
          setRoomSourceLabel('Ngân hàng api.hoc.io.vn');
          return;
        }
      } else if (gradeNumber >= 1 && gradeNumber <= 5) {
        const catalog = getLearningCatalog(gradeNumber);
        const primaryQuestions =
          catalog?.chapters.flatMap((c) => c.lessons.flatMap((l) => l.questions)) ?? [];
        if (primaryQuestions.length > 0) {
          const pool = [...primaryQuestions];
          for (let i = pool.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            const a = pool[i]!;
            const b = pool[j]!;
            pool[i] = b;
            pool[j] = a;
          }
          setRoomQuestions(
            pool.slice(0, 10).map((q) => ({
              id: q.id,
              prompt: q.prompt,
              options: q.options,
              answerIndex: Number.isInteger(q.correct) ? q.correct : 0,
              ...(q.explanation ? { explanation: q.explanation } : {}),
            })),
          );
          setRoomSourceLabel(`Kho Toán ${gradeNumber} Kết nối tri thức`);
          return;
        }
      }
    } catch {
      /* fall back to generated math arena questions */
    } finally {
      setRoomLoading(false);
    }

    setRoomQuestions(buildFallbackQuestions(selectedGrade.id, 10));
    setRoomSourceLabel('Câu hỏi rèn luyện tự sinh');
  }, [selectedGrade, gradeNumber, selectedChapterId, selectedDifficulty]);

  useEffect(() => {
    void loadRoomQuestions();
  }, [loadRoomQuestions, roomNonce]);

  const selectGrade = (gradeId: ArenaClassGrade) => {
    setSelectedGradeId(gradeId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('lop', gradeId);
      window.history.replaceState({}, '', url.toString());
      window.requestAnimationFrame(() => {
        roomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  };

  const clearSelectedGrade = () => {
    setSelectedGradeId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('lop');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const getThptLiveCount = (gradeNum: number): number | null => {
    if (!bankStats || gradeNum < 10 || gradeNum > 12) return null;
    const match = bankStats.by_subject.find((s) =>
      new RegExp(`toán\\s*${gradeNum}\\b`, 'i').test(s.name),
    );
    return match ? match.count : null;
  };

  return (
    <div className="dt-shell">
      <section className="dt-hero">
        <nav className="dt-breadcrumb" aria-label="Breadcrumb">
          <a href="/">Trang chủ</a>
          <span aria-hidden="true">/</span>
          <a href="/thi-toan/">Thi Toán</a>
          <span aria-hidden="true">/</span>
          <span>Đấu trường Toán theo lớp</span>
        </nav>

        <div className="dt-hero__row">
          <div>
            <span className="dt-badge">🏆 ĐẤU TRƯỜNG TOÁN HỌC THEO LỚP</span>
            <h1 className="dt-title">Đấu Trường Toán Lớp 1 – 12</h1>
            <p className="dt-sub">
              Phân chia theo từng lớp từ Lớp 1 đến Lớp 12 (Tiểu học, THCS, THPT). Lớp 10–12 lấy
              trực tiếp câu hỏi từ Ngân hàng Toán api.hoc.io.vn.
            </p>
          </div>

          <a href="/thi-toan/" className="dt-back-link">
            <ArrowLeft size={16} /> Về kho đề thi /thi-toan/
          </a>
        </div>
      </section>

      <div className="dt-filter-bar" role="tablist" aria-label="Lọc theo cấp học">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={levelFilter === opt.id}
            className={`dt-filter-btn ${levelFilter === opt.id ? 'is-active' : ''}`}
            onClick={() => setLevelFilter(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {selectedGrade && (
        <section
          ref={roomRef}
          className="dt-room"
          aria-label={`Phòng Đấu trường ${selectedGrade.label}`}
        >
          <div className="dt-room__head">
            <div>
              <span className="arena-badge">
                {ARENA_LEVEL_SECTIONS.find((s) => s.id === selectedGrade.level)?.emoji}{' '}
                {ARENA_LEVEL_SECTIONS.find((s) => s.id === selectedGrade.level)?.title}
              </span>
              <h2 className="dt-room__title">Đấu trường Toán {selectedGrade.label}</h2>
              <p className="dt-room__sub">
                Trọng tâm: {selectedGrade.sub}
                {roomSourceLabel ? ` · Nguồn: ${roomSourceLabel}` : ''}
              </p>
            </div>

            <button type="button" className="dt-close-btn" onClick={clearSelectedGrade}>
              <X size={15} /> Chọn lớp khác
            </button>
          </div>

          <div className="dt-modes">
            <button
              type="button"
              className={`dt-mode-chip ${roomMode === 'exam10' ? 'is-active' : ''}`}
              onClick={() => setRoomMode('exam10')}
            >
              <Trophy size={14} /> 🏆 Bộ 10 câu
            </button>
            <button
              type="button"
              className={`dt-mode-chip ${roomMode === 'speed60' ? 'is-active' : ''}`}
              onClick={() => setRoomMode('speed60')}
            >
              <Clock3 size={14} /> ⚡ Thi nhanh 60s
            </button>
            <button
              type="button"
              className="dt-mode-chip"
              onClick={() => setRoomNonce((n) => n + 1)}
            >
              <RefreshCw size={14} /> 🔄 Đổi bộ câu hỏi mới
            </button>
          </div>

          {gradeNumber >= 10 && gradeNumber <= 12 && (
            <div className="dt-controls-row">
              <select
                aria-label="Lọc theo chương"
                className="dt-select"
                value={selectedChapterId}
                onChange={(e) => setSelectedChapterId(Number(e.target.value))}
              >
                <option value={0}>Tất cả chuyên đề / chương</option>
                {chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Mức độ câu hỏi"
                className="dt-select"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value as 'all' | ExamDifficulty)}
              >
                <option value="all">Tất cả mức độ</option>
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>
          )}

          {roomLoading ? (
            <div className="dt-empty-box">
              <Sparkles size={24} color="#009e63" />
              <h3>Đang lấy bộ câu hỏi {selectedGrade.label}...</h3>
            </div>
          ) : roomQuestions.length === 0 ? (
            <div className="dt-empty-box">
              <Sparkles size={26} color="#009e63" />
              <h3>Bộ câu hỏi Đấu trường {selectedGrade.label} đang được chuẩn bị</h3>
              <a href="/thi-toan/" className="dt-cta-btn">
                📝 Làm đề thi trực tuyến tại /thi-toan/
              </a>
            </div>
          ) : (
            <GradeQuizRunner
              key={`${selectedGrade.id}-${roomMode}-${roomNonce}-${selectedChapterId}-${selectedDifficulty}`}
              grade={selectedGrade}
              questions={roomQuestions}
              mode={roomMode}
              onReloadSet={() => setRoomNonce((n) => n + 1)}
            />
          )}
        </section>
      )}

      <div className="dt-sections">
        {visibleSections.map((section) => (
          <section key={section.id} className="dt-section" aria-label={section.title}>
            <div className="dt-section__head">
              <div>
                <h2 className="dt-section__title">
                  {section.emoji} {section.title}
                </h2>
                <p className="dt-section__sub">{section.subtitle}</p>
              </div>
              <span className="dt-section__count">{section.grades.length} lớp</span>
            </div>

            <div className="dt-grade-grid">
              {section.grades.map((item) => {
                const match = /(\d+)/.exec(item.id);
                const gNum = match?.[1] ? Number.parseInt(match[1], 10) : 0;
                const liveCount = getThptLiveCount(gNum);
                const staticCount = getArenaQuestionsForGrade(item.id).length;
                const isSelected = selectedGradeId === item.id;
                const isReady = staticCount > 0 || (liveCount !== null && liveCount > 0) || gNum <= 5;

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`dt-grade-card ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => selectGrade(item.id)}
                  >
                    <div className="dt-grade-card__top">
                      <span className="dt-grade-card__title">{item.label}</span>
                      <Trophy size={16} opacity={isSelected ? 1 : 0.45} />
                    </div>
                    <p className="dt-grade-card__sub">{item.sub}</p>
                    <span className={`dt-status-pill ${isReady ? 'is-ready' : 'is-pending'}`}>
                      {liveCount !== null && liveCount > 0 ? (
                        <>
                          <CheckCircle2 size={13} /> {liveCount.toLocaleString('vi-VN')} câu hỏi
                        </>
                      ) : staticCount > 0 ? (
                        <>
                          <CheckCircle2 size={13} /> {staticCount} câu hỏi
                        </>
                      ) : gNum >= 1 && gNum <= 5 ? (
                        <>
                          <CheckCircle2 size={13} /> Kho Toán {gNum}
                        </>
                      ) : (
                        <>
                          <Clock3 size={13} /> Luyện tập tự sinh
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
