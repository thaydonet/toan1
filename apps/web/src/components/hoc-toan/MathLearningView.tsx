import { useEffect, useMemo, useState } from 'react';
import {
  EDUCATION_LEVELS,
  chapterReviewLabel,
  chapterUnitLabel,
  extractPeriodicExamsForCatalog,
  findLessonInCatalog,
  getLessonQuizQuestionsInCatalog,
  gradeLearningEventInCatalog,
  gradeRoute,
  learningTitle,
  lessonPathForGrade,
  normalizeVietnameseText,
  periodicExamRunnerUrl,
  progressRoute,
  questionsForTargetInCatalog,
  summarizeLearningInCatalog,
  type LearningCatalog,
  type LearningChapter,
  type LearningSummary,
} from '../../lib/hoc-toan/catalog-helpers';
import { awardLearningAction } from '../../lib/hoc-toan/rewards-bridge';
import { buildCommunityContextUrl } from '../../lib/community/api';
import { useLearningProgress } from '../../lib/hoc-toan/useLearningProgress';
import { useVietnameseSpeech } from '../../lib/hoc-toan/useVietnameseSpeech';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Menu,
  X,
} from './LearningIcons';
import LearningQuiz, { createEventId } from './LearningQuiz';
import LearningTheory from './LearningTheory';
import MathContent from './MathContent';
import MathVisualSvg from './MathVisualSvg';
import PrintableWorksheet from './PrintableWorksheet';
import ManipulativeHost from './manipulatives/ManipulativeHost';
import './hoc-toan.css';
import './hoc-toan-h1.css';

const EMPTY_SUMMARY: LearningSummary = {
  read: false,
  practiced: false,
  best: null,
  latest: null,
  completed: false,
  needsReview: false,
};

const ACTIVITY_STORAGE_KEY = 'toan1:hoc-toan-activities:v1';

interface MathLearningViewProps {
  grade: number;
  catalog: LearningCatalog;
  slug?: string;
  isProgress?: boolean;
}

export function MathLearningView({
  grade,
  catalog,
  slug,
  isProgress = false,
}: MathLearningViewProps) {
  const resolvedGrade = catalog.grade || grade;
  const levelId = 'tieu-hoc' as const;
  const levelMeta = EDUCATION_LEVELS.find((item) => item.id === levelId) ?? EDUCATION_LEVELS[0]!;
  const unitLabel = chapterUnitLabel(resolvedGrade);
  const reviewLabel = chapterReviewLabel(resolvedGrade);
  const learningLessons = useMemo(
    () => catalog.chapters.flatMap((chapter) => chapter.lessons),
    [catalog],
  );
  const gradePeriodicExams = useMemo(() => extractPeriodicExamsForCatalog(catalog), [catalog]);
  const coursePath = gradeRoute(resolvedGrade);
  const volumeOneCount = useMemo(
    () => catalog.chapters.filter((c) => c.volume === 1).flatMap((c) => c.lessons).length,
    [catalog],
  );
  const volumeTwoCount = learningLessons.length - volumeOneCount;

  const candidate = slug ? findLessonInCatalog(catalog, slug) : undefined;
  const lesson =
    candidate && learningLessons.some((l) => l.slug === candidate.slug) ? candidate : undefined;
  const chapter: LearningChapter | undefined = slug
    ? catalog.chapters.find((c) => `chuong-${c.slug}` === slug)
    : undefined;

  const hasExploreTab = Boolean(lesson?.manipulative && !lesson.theoryOnly && !lesson.bankTabs);

  const progress = useLearningProgress(catalog);
  const [tab, setTab] = useState<'explore' | 'theory' | 'practice' | 'check'>(
    hasExploreTab ? 'explore' : 'theory',
  );
  const [viewMode, setViewMode] = useState<'detail' | 'journey'>('detail');
  const [search, setSearch] = useState('');
  const [volume, setVolume] = useState(0);
  const [activityChecks, setActivityChecks] = useState<Record<string, boolean[]>>({});
  const [tocOpen, setTocOpen] = useState(false);

  useEffect(() => {
    setTab(hasExploreTab ? 'explore' : 'theory');
    setTocOpen(false);
  }, [slug, hasExploreTab]);

  useEffect(() => {
    if (!tocOpen || typeof window === 'undefined') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setTocOpen(false);
      }
    };

    const mobileMq = window.matchMedia('(max-width: 760px)');
    const desktopMq = window.matchMedia('(min-width: 761px)');
    const prevOverflow = document.body.style.overflow;

    if (mobileMq.matches) {
      document.body.style.overflow = 'hidden';
    }

    const handleDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setTocOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    desktopMq.addEventListener('change', handleDesktopChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      desktopMq.removeEventListener('change', handleDesktopChange);
      document.body.style.overflow = prevOverflow;
    };
  }, [tocOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setActivityChecks({});
    try {
      const raw = window.localStorage.getItem(`${ACTIVITY_STORAGE_KEY}:${progress.owner}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, boolean[]>;
        if (parsed && typeof parsed === 'object') setActivityChecks(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, [progress.owner]);

  const ageBand =
    lesson?.ageBand ?? (resolvedGrade <= 2 ? 'early' : resolvedGrade === 3 ? 'middle' : 'upper');
  const speech = useVietnameseSpeech(ageBand);

  const summaries = useMemo(
    () =>
      Object.fromEntries(
        learningLessons.map((l) => [
          l.slug,
          summarizeLearningInCatalog(catalog, progress.events, l.slug),
        ]),
      ),
    [catalog, progress.events, learningLessons],
  );
  const summaryOf = (itemSlug: string): LearningSummary => summaries[itemSlug] ?? EMPTY_SUMMARY;

  const completeCount = Object.values(summaries).filter((s) => s.completed).length;
  const vol1Completed = catalog.chapters
    .filter((c) => c.volume === 1)
    .flatMap((c) => c.lessons)
    .filter((l) => summaryOf(l.slug).completed).length;
  const vol2Completed = catalog.chapters
    .filter((c) => c.volume === 2)
    .flatMap((c) => c.lessons)
    .filter((l) => summaryOf(l.slug).completed).length;
  const vol1Pct = volumeOneCount > 0 ? Math.round((vol1Completed / volumeOneCount) * 100) : 0;
  const vol2Pct = volumeTwoCount > 0 ? Math.round((vol2Completed / volumeTwoCount) * 100) : 0;

  const nextLesson =
    learningLessons.find((l) => summaryOf(l.slug).needsReview) ??
    learningLessons.find((l) => !summaryOf(l.slug).completed) ??
    learningLessons[0];

  const currentChapter = lesson
    ? catalog.chapters.find((c) => c.lessons.some((item) => item.slug === lesson.slug))
    : chapter;
  const displayLessons = currentChapter?.theoryOnly ? currentChapter.lessons : learningLessons;
  const displayCompleted = displayLessons.filter((item) => summaryOf(item.slug).completed).length;

  const chapterQuestions = useMemo(() => {
    if (!chapter || !slug) return [];
    try {
      return questionsForTargetInCatalog(catalog, slug);
    } catch {
      return [];
    }
  }, [catalog, chapter, slug]);

  const lessonQuestions = useMemo(
    () => (lesson ? getLessonQuizQuestionsInCatalog(catalog, lesson) : []),
    [catalog, lesson],
  );

  // Aggregate weak skills (< 80%) across recorded check events in this grade for /tien-do/
  const weakSkills = useMemo(() => {
    if (!isProgress) return [];
    const stats: Record<string, { correct: number; total: number }> = {};
    for (const ev of progress.events) {
      if (ev.kind !== 'check') continue;
      try {
        const graded = gradeLearningEventInCatalog(catalog, ev);
        for (const [skillId, part] of Object.entries(graded.skills)) {
          const entry = (stats[skillId] ??= { correct: 0, total: 0 });
          entry.correct += part.correct;
          entry.total += part.total;
        }
      } catch {
        // Ignore events from other grades
      }
    }
    return Object.entries(stats)
      .filter(([, s]) => s.total > 0 && s.correct / s.total < 0.8)
      .map(([skillId, s]) => {
        const matchedLesson = catalog.chapters
          .flatMap((c) => c.lessons)
          .find((l) => l.skills.some((sk) => sk.id === skillId));
        const skillTitle = matchedLesson?.skills.find((sk) => sk.id === skillId)?.title ?? skillId;
        return {
          skillId,
          skillTitle,
          lessonSlug: matchedLesson?.slug,
          lessonTitle: matchedLesson ? learningTitle(matchedLesson) : undefined,
          pct: Math.round((s.correct / s.total) * 100),
          correct: s.correct,
          total: s.total,
        };
      });
  }, [catalog, isProgress, progress.events]);

  const toggleActivityStep = (actSlug: string, totalSteps: number, stepIndex: number) => {
    setActivityChecks((prev) => {
      const current = prev[actSlug] ?? Array.from({ length: totalSteps }, () => false);
      const nextSteps = Array.from({ length: totalSteps }, (_, idx) =>
        idx === stepIndex ? !current[idx] : Boolean(current[idx]),
      );
      const next = { ...prev, [actSlug]: nextSteps };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(
            `${ACTIVITY_STORAGE_KEY}:${progress.owner}`,
            JSON.stringify(next),
          );
        } catch {
          // Ignore storage error
        }
      }
      if (nextSteps.every(Boolean)) {
        awardLearningAction({
          owner: progress.owner,
          kind: 'activity',
          target: `activity-${resolvedGrade}-${actSlug}`,
          grade: resolvedGrade,
        });
      }
      return next;
    });
  };

  const renderProgressBadge = (itemSlug: string) => {
    const item = summaryOf(itemSlug);
    return (
      <span className={`learn-badge ${item.completed ? 'done' : item.needsReview ? 'review' : ''}`}>
        {item.completed
          ? 'Đã hoàn thành'
          : item.needsReview
            ? 'Cần ôn lại'
            : item.read
              ? 'Đã đọc'
              : item.practiced
                ? 'Đã luyện'
                : 'Chưa học'}
        {item.best !== null ? ` · ${item.best}%` : ''}
      </span>
    );
  };

  const recordRead = (targetSlug: string) => {
    progress.record({
      id: createEventId(),
      target: targetSlug,
      kind: 'read',
      createdAt: new Date().toISOString(),
    });
  };

  const handlePracticeReward = (targetSlug: string) => {
    awardLearningAction({
      owner: progress.owner,
      kind: 'practice',
      target: targetSlug,
      grade: resolvedGrade,
    });
  };

  const lessonIndex = lesson ? learningLessons.findIndex((item) => item.slug === lesson.slug) : -1;
  const prevLesson = lessonIndex > 0 ? learningLessons[lessonIndex - 1] : undefined;
  const nextSeqLesson =
    lessonIndex >= 0 && lessonIndex < learningLessons.length - 1
      ? learningLessons[lessonIndex + 1]
      : undefined;

  const renderChapterSidebar = (
    targetChapter: LearningChapter | undefined,
    activeLessonSlug?: string,
    duration?: number,
  ) => {
    const isChapterReviewPage = activeLessonSlug === undefined;
    return (
      <>
        <div className="learn-toc-mobile-bar">
          <button
            type="button"
            className="learn-toc-toggle"
            aria-expanded={tocOpen}
            aria-controls="learn-chapter-sidebar"
            aria-label="Mở mục lục các bài học trong chương"
            onClick={() => setTocOpen((prev) => !prev)}
          >
            <span className="learn-toc-toggle__icon" aria-hidden="true">
              <Menu size={20} />
            </span>
            <span className="learn-toc-toggle__text">
              <strong>Mục lục bài học</strong>
              {targetChapter && <small>{targetChapter.title}</small>}
            </span>
            {targetChapter && (
              <span className="learn-toc-toggle__count">{targetChapter.lessons.length} bài</span>
            )}
          </button>
        </div>

        <div
          className={`learn-sidebar-backdrop ${tocOpen ? 'is-open' : ''}`}
          aria-hidden="true"
          onClick={() => setTocOpen(false)}
        />

        <aside
          id="learn-chapter-sidebar"
          className={`learn-panel learn-sidebar ${tocOpen ? 'is-open' : ''}`}
          aria-label="Mục lục các bài học trong chương"
        >
          <div className="learn-sidebar-head">
            <h2>{targetChapter?.title}</h2>
            <button
              type="button"
              className="learn-sidebar-close"
              onClick={() => setTocOpen(false)}
              aria-label="Đóng mục lục"
            >
              <X size={20} />
            </button>
          </div>
          {targetChapter?.lessons.map((item) => (
            <a
              key={item.slug}
              className={item.slug === activeLessonSlug ? 'active' : ''}
              href={lessonPathForGrade(resolvedGrade, item.slug)}
              onClick={() => setTocOpen(false)}
            >
              <span>{learningTitle(item)}</span>
              {summaryOf(item.slug).completed && <CheckCircle2 size={16} />}
            </a>
          ))}
          {isChapterReviewPage
            ? targetChapter && (
                <a
                  className="active"
                  href={lessonPathForGrade(resolvedGrade, `chuong-${targetChapter.slug}`)}
                  onClick={() => setTocOpen(false)}
                >
                  {reviewLabel}
                </a>
              )
            : targetChapter &&
              (!targetChapter.theoryOnly || targetChapter.review) && (
                <a
                  href={lessonPathForGrade(resolvedGrade, `chuong-${targetChapter.slug}`)}
                  onClick={() => setTocOpen(false)}
                >
                  {reviewLabel} →
                </a>
              )}
          {duration !== undefined && (
            <p>
              <Clock3 size={15} /> Khoảng {duration} phút
            </p>
          )}
        </aside>
      </>
    );
  };

  const activeStars = progress.streak?.stars ?? progress.localSummary.stars;
  const activeStreak = progress.streak?.currentStreak ?? progress.localSummary.currentStreak;
  const isOverviewPage = !lesson && !chapter && !isProgress;
  const showDetailSections = isProgress || viewMode === 'detail' || search.trim().length > 0;

  return (
    <div className="learn-shell grade-theme" data-grade={resolvedGrade} data-age-band={ageBand}>
      <div className="learn-main">
        <nav className="learn-breadcrumb" aria-label="Đường dẫn">
          <a href="/hoc-toan/">Học Toán</a>
          <span>/</span>
          <a href={`/hoc-toan/?cap=${levelId}`}>{levelMeta.label}</a>
          <span>/</span>
          <a href={coursePath}>Lớp {resolvedGrade}</a>
          {lesson && currentChapter && (
            <>
              <span>/</span>
              <a href={lessonPathForGrade(resolvedGrade, `chuong-${currentChapter.slug}`)}>
                {currentChapter.title}
              </a>
            </>
          )}
          {(lesson || chapter || isProgress) && (
            <>
              <span>/</span>
              <span>{lesson?.title ?? chapter?.title ?? 'Tiến độ'}</span>
            </>
          )}
        </nav>

        {slug && !lesson && !chapter ? (
          <section className="learn-panel">
            <h1>Không tìm thấy bài học</h1>
            <a className="learn-text-link" href={coursePath}>
              Về danh mục Toán {resolvedGrade}
            </a>
          </section>
        ) : (
          <>
            <section className="learn-hero">
              <div>
                <span className="learn-eyebrow">
                  <GraduationCap size={18} /> TOÁN {resolvedGrade} · KẾT NỐI TRI THỨC
                </span>
                <h1>
                  {lesson
                    ? learningTitle(lesson)
                    : (chapter?.title ??
                      (isProgress
                        ? `Tiến độ Toán ${resolvedGrade}`
                        : 'Hiểu kiến thức. Luyện vững từng dạng.'))}
                </h1>
                <p>
                  {lesson
                    ? lesson.objectives.join(' ')
                    : chapter
                      ? chapter.theoryOnly
                        ? chapter.lessons.map((item) => item.title).join(' · ')
                        : `Kiểm tra kiến thức của ${unitLabel.toLocaleLowerCase('vi')} và xác định bài cần ôn lại.`
                      : `Tập 1 & Tập 2 · Học theo ${learningLessons.length} bài, khám phá học cụ tương tác, luyện từng dạng và kiểm tra cuối ${unitLabel.toLocaleLowerCase('vi')}.`}
                </p>
                <div className="learn-actions">
                  {nextLesson && (
                    <a
                      className="learn-button"
                      href={lessonPathForGrade(resolvedGrade, nextLesson.slug)}
                    >
                      {completeCount === 0 ? 'Bắt đầu học' : 'Tiếp tục học'}{' '}
                      <ArrowRight size={17} />
                    </a>
                  )}
                  <a className="learn-button light" href={progressRoute(resolvedGrade)}>
                    Xem tiến độ
                  </a>
                  <a
                    className="learn-button light"
                    href={`${progressRoute(resolvedGrade)}#in-phieu`}
                  >
                    🖨️ In phiếu A4
                  </a>
                </div>
                {isOverviewPage && (
                  <div className="learn-actions learn-view-switcher">
                    <button
                      type="button"
                      className={`learn-button secondary ${viewMode === 'detail' ? 'active' : ''}`}
                      onClick={() => setViewMode('detail')}
                    >
                      ☷ Mục lục bài học
                    </button>
                    <button
                      type="button"
                      className={`learn-button secondary ${viewMode === 'journey' ? 'active' : ''}`}
                      onClick={() => setViewMode('journey')}
                    >
                      🗺️ Bản đồ hành trình
                    </button>
                  </div>
                )}
              </div>

              <div className="learn-hero-stats">
                <BookOpen size={30} />
                <strong>
                  {displayCompleted}/{displayLessons.length}
                </strong>
                <span>bài hoàn thành</span>
                <progress
                  max={Math.max(1, displayLessons.length)}
                  value={displayCompleted}
                  aria-label="Số bài hoàn thành"
                />
                <small>
                  {lesson?.theoryOnly || chapter?.theoryOnly
                    ? 'Xác nhận đã đọc lý thuyết để ghi nhận tiến độ.'
                    : 'Đọc bài và đạt ít nhất 80% kiểm tra cuối bài.'}
                </small>
              </div>
            </section>

            <div className="learn-save" role="status">
              <span>
                {progress.status} · ⭐ {activeStars} sao · 🔥 {activeStreak} ngày liên tiếp
              </span>
              {progress.isSignedIn ? (
                <button
                  type="button"
                  className="learn-text-link"
                  onClick={progress.syncNow}
                  disabled={progress.syncState === 'syncing'}
                >
                  {progress.syncState === 'syncing'
                    ? 'Đang đồng bộ D1…'
                    : `Đồng bộ ngay (${progress.user?.fullName || 'Tài khoản'})`}
                </button>
              ) : (
                <span>
                  Lưu tự động trên trình duyệt ·{' '}
                  <a
                    className="learn-text-link"
                    href={`/tai-khoan/?next=${encodeURIComponent(progressRoute(resolvedGrade))}`}
                  >
                    Đăng nhập đồng bộ D1 →
                  </a>
                </span>
              )}
            </div>

            {progress.lastReward && (
              <div className="learn-reward-toast" role="status">
                <span>
                  🎉 <strong>+{progress.lastReward.stars} ⭐ sao</strong> ·{' '}
                  <strong>+{progress.lastReward.coins} xu</strong> ({progress.lastReward.reason})
                </span>
                <button
                  type="button"
                  className="learn-text-link"
                  onClick={progress.clearRewardNotification}
                  aria-label="Đóng thông báo thưởng"
                >
                  ✕
                </button>
              </div>
            )}

            {isOverviewPage && viewMode === 'journey' && search.trim() === '' && (
              <section className="learn-journey" aria-label="Bản đồ hành trình học tập">
                {catalog.chapters.map((item, index) => {
                  const done = item.lessons.filter(
                    (entry) => summaryOf(entry.slug).completed,
                  ).length;
                  const firstTarget =
                    item.lessons.find((entry) => !summaryOf(entry.slug).completed)?.slug ??
                    item.lessons[0]?.slug ??
                    '';
                  const isDoneAll = item.lessons.length > 0 && done === item.lessons.length;
                  return (
                    <a
                      className={`learn-journey-step ${isDoneAll ? 'is-complete' : ''}`}
                      href={lessonPathForGrade(resolvedGrade, firstTarget)}
                      key={item.slug}
                    >
                      <span>{isDoneAll ? '★' : index + 1}</span>
                      <strong>{item.title}</strong>
                      <small>
                        Tập {item.volume} · {done}/{item.lessons.length} bài hoàn thành
                      </small>
                    </a>
                  );
                })}
              </section>
            )}

            {lesson ? (
              <div className="learn-layout">
                {renderChapterSidebar(currentChapter, lesson.slug, lesson.duration)}

                <div className="learn-content">
                  {lesson.bankTabs ? (
                    <>
                      <div className="learn-tabs" role="tablist" aria-label="Nội dung bài học">
                        {(['theory', 'practice', 'check'] as const).map((value) => (
                          <button
                            key={value}
                            type="button"
                            id={`learn-tab-${value}`}
                            role="tab"
                            aria-controls={`learn-section-${value}`}
                            aria-selected={tab === value}
                            className={tab === value ? 'active' : ''}
                            onClick={() => setTab(value)}
                          >
                            {value === 'theory'
                              ? 'Lý thuyết'
                              : value === 'practice'
                                ? 'Luyện tập nhanh'
                                : 'Kiểm tra bài học'}
                          </button>
                        ))}
                      </div>
                      <div
                        role="tabpanel"
                        id={`learn-section-${tab}`}
                        aria-labelledby={`learn-tab-${tab}`}
                      >
                        {tab === 'theory' || tab === 'explore' ? (
                          <LearningTheory
                            lesson={lesson}
                            read={summaryOf(lesson.slug).read}
                            disabled={false}
                            onRead={() => recordRead(lesson.slug)}
                          />
                        ) : (
                          <LearningQuiz
                            key={`${lesson.slug}-${tab}`}
                            catalog={catalog}
                            target={lesson.slug}
                            questions={lessonQuestions}
                            mode={tab}
                            generatorIds={lesson.generatorIds}
                            ageBand={ageBand}
                            onComplete={progress.record}
                            onPracticeReward={() => handlePracticeReward(lesson.slug)}
                            disabled={false}
                            showScratchpad={ageBand === 'middle' || ageBand === 'upper'}
                            titleOverride={
                              tab === 'practice' ? 'Luyện tập nhanh' : 'Kiểm tra bài học'
                            }
                          />
                        )}
                      </div>
                    </>
                  ) : lesson.theoryOnly ? (
                    <LearningTheory
                      key={lesson.slug}
                      lesson={lesson}
                      read={summaryOf(lesson.slug).read}
                      disabled={false}
                      onRead={() => recordRead(lesson.slug)}
                    />
                  ) : (
                    <>
                      <div className="learn-tabs" role="tablist" aria-label="Nội dung bài học">
                        {(hasExploreTab
                          ? (['explore', 'theory', 'practice', 'check'] as const)
                          : (['theory', 'practice', 'check'] as const)
                        ).map((value) => (
                          <button
                            key={value}
                            type="button"
                            id={`learn-tab-${value}`}
                            role="tab"
                            aria-controls={`learn-section-${value}`}
                            aria-selected={tab === value}
                            className={tab === value ? 'active' : ''}
                            onClick={() => {
                              speech.stop();
                              setTab(value);
                            }}
                          >
                            {value === 'explore'
                              ? '1. Khám phá'
                              : value === 'theory'
                                ? `${hasExploreTab ? '2. ' : ''}Lý thuyết & ví dụ`
                                : value === 'practice'
                                  ? `${hasExploreTab ? '3. ' : ''}Luyện tập`
                                  : `${hasExploreTab ? '4. ' : ''}Kiểm tra cuối bài`}
                          </button>
                        ))}
                      </div>

                      <div
                        role="tabpanel"
                        id={`learn-section-${tab}`}
                        aria-labelledby={`learn-tab-${tab}`}
                      >
                        {tab === 'explore' && lesson.manipulative ? (
                          <section className="learn-panel">
                            <h2>Khám phá trực quan</h2>
                            <p className="learn-muted">
                              Thao tác trực tiếp trên học cụ và hoàn thành các nhiệm vụ trước khi
                              xem quy tắc toán học.
                            </p>
                            <ManipulativeHost spec={lesson.manipulative} />
                            <div className="learn-actions" style={{ marginTop: 16 }}>
                              <button
                                type="button"
                                className="learn-button"
                                onClick={() => {
                                  recordRead(lesson.slug);
                                  setTab('theory');
                                }}
                              >
                                Tôi đã hiểu · Xem lý thuyết <ArrowRight size={17} />
                              </button>
                              {renderProgressBadge(lesson.slug)}
                            </div>
                          </section>
                        ) : tab === 'theory' ? (
                          <>
                            {lesson.visual && <MathVisualSvg visual={lesson.visual} />}
                            {!hasExploreTab && lesson.manipulative && (
                              <ManipulativeHost spec={lesson.manipulative} />
                            )}
                            <section className="learn-panel">
                              <div className="learn-row">
                                <div>
                                  <h2>Trước khi học</h2>
                                  <p>{lesson.prerequisites}</p>
                                </div>
                                {speech.supported && (
                                  <button
                                    type="button"
                                    className="learn-speech-button"
                                    onClick={() =>
                                      speech.speak(
                                        [
                                          lesson.title,
                                          lesson.ttsSummary ?? lesson.theory.join(' '),
                                          ...(lesson.summaryCard ?? []),
                                        ].join('. '),
                                        `lesson-theory-${lesson.slug}`,
                                      )
                                    }
                                  >
                                    {speech.speakingId === `lesson-theory-${lesson.slug}`
                                      ? '⏹️ Dừng đọc'
                                      : '🔊 Nghe đọc bài'}
                                  </button>
                                )}
                              </div>
                              <h2>Kiến thức cần nhớ</h2>
                              {lesson.theory.map((text, i) => (
                                <MathContent key={i} content={text} className="learn-paragraph" />
                              ))}
                            </section>

                            {lesson.summaryCard?.length ? (
                              <section className="learn-panel learn-summary">
                                <h2>Tóm tắt nhanh</h2>
                                <ul>
                                  {lesson.summaryCard.map((item, index) => (
                                    <li key={index}>
                                      <MathContent content={item} inline />
                                    </li>
                                  ))}
                                </ul>
                              </section>
                            ) : null}

                            {lesson.commonMistakes?.length ? (
                              <section className="learn-panel">
                                <h2>Lỗi thường gặp</h2>
                                {lesson.commonMistakes.map((mistake, index) => (
                                  <div className="learn-mistake" key={index}>
                                    <p>
                                      <strong>Dễ sai:</strong>{' '}
                                      <MathContent content={mistake.wrong} inline />
                                    </p>
                                    <p>
                                      <strong>Vì sao:</strong>{' '}
                                      <MathContent content={mistake.why} inline />
                                    </p>
                                    <p>
                                      <strong>Cách sửa:</strong>{' '}
                                      <MathContent content={mistake.fix} inline />
                                    </p>
                                  </div>
                                ))}
                              </section>
                            ) : null}

                            {lesson.skills.map((skill) => (
                              <section className="learn-panel" key={skill.id}>
                                <h2>{skill.title}</h2>
                                <div className="learn-method">
                                  <strong>Phương pháp</strong>
                                  <MathContent content={skill.method} />
                                </div>
                                {skill.examples.map((example, i) => (
                                  <div className="learn-example" key={i}>
                                    <h3>Ví dụ {i + 1}</h3>
                                    <MathContent content={example.question} />
                                    <details>
                                      <summary>Xem lời giải từng bước</summary>
                                      <MathContent content={example.solution} />
                                    </details>
                                  </div>
                                ))}
                              </section>
                            ))}

                            <section className="learn-panel">
                              <div className="learn-actions">
                                <button
                                  type="button"
                                  className="learn-button"
                                  onClick={() => {
                                    recordRead(lesson.slug);
                                    setTab('practice');
                                  }}
                                >
                                  Đã học lý thuyết · Luyện ngay <ArrowRight size={17} />
                                </button>
                                {renderProgressBadge(lesson.slug)}
                              </div>
                            </section>
                          </>
                        ) : (
                          <LearningQuiz
                            key={`${lesson.slug}-${tab}`}
                            catalog={catalog}
                            target={lesson.slug}
                            questions={lessonQuestions}
                            mode={tab === 'check' ? 'check' : 'practice'}
                            generatorIds={lesson.generatorIds}
                            ageBand={ageBand}
                            onComplete={progress.record}
                            onPracticeReward={() => handlePracticeReward(lesson.slug)}
                            disabled={false}
                            showScratchpad={ageBand === 'middle' || ageBand === 'upper'}
                          />
                        )}
                      </div>
                    </>
                  )}

                  <section className="learn-panel learn-cross-links">
                    <div className="learn-row">
                      <div>
                        <h3>Luyện thêm &amp; Ôn thi Toán {resolvedGrade}</h3>
                        <p className="learn-muted">
                          Thử thách phản xạ qua trò chơi hoặc làm đề kiểm tra định kì bám sát SGK.
                        </p>
                      </div>
                      <div className="learn-actions">
                        <a className="learn-button secondary" href="/games/">
                          🎮 Chơi game luyện toán
                        </a>
                        <a className="learn-button secondary" href={`${coursePath}#de-dinh-ki`}>
                          📘 Đề kiểm tra học kì
                        </a>
                        <a className="learn-button secondary" href="/thi-toan/">
                          🏆 Thi tính nhẩm
                        </a>
                      </div>
                    </div>
                  </section>

                  <div className="learn-actions">
                    {prevLesson && (
                      <a
                        className="learn-button secondary"
                        href={lessonPathForGrade(resolvedGrade, prevLesson.slug)}
                      >
                        ← Bài trước
                      </a>
                    )}
                    {nextSeqLesson && (
                      <a
                        className="learn-button secondary"
                        href={lessonPathForGrade(resolvedGrade, nextSeqLesson.slug)}
                      >
                        Bài tiếp theo →
                      </a>
                    )}
                    <a
                      className="learn-button secondary"
                      href={buildCommunityContextUrl({
                        contextType: 'lesson',
                        contextRef: lessonPathForGrade(resolvedGrade, lesson.slug),
                        contextTitle: learningTitle(lesson),
                        grade: `Lớp ${resolvedGrade}`,
                      })}
                    >
                      💬 Thảo luận bài này
                    </a>
                  </div>
                </div>
              </div>
            ) : chapter ? (
              chapter.review ? (
                <div className="learn-layout">
                  {renderChapterSidebar(chapter, undefined, undefined)}

                  <div className="learn-content">
                    <section className="learn-panel">
                      <h2>{chapter.review.title}</h2>
                      <p>
                        Ôn lại các bài trong {unitLabel.toLocaleLowerCase('vi')} trước khi luyện tập
                        và kiểm tra tổng hợp.
                      </p>
                      <div className="learn-lesson-list">
                        {chapter.lessons.map((item) => (
                          <a
                            className="learn-lesson-card"
                            key={item.slug}
                            href={lessonPathForGrade(resolvedGrade, item.slug)}
                          >
                            {learningTitle(item)}
                          </a>
                        ))}
                      </div>
                    </section>

                    <div className="learn-tabs" role="tablist" aria-label="Nội dung ôn cuối chương">
                      {(['theory', 'practice', 'check'] as const).map((value) => (
                        <button
                          key={value}
                          type="button"
                          id={`learn-tab-${value}`}
                          role="tab"
                          aria-controls={`learn-section-${value}`}
                          aria-selected={tab === value}
                          className={tab === value ? 'active' : ''}
                          onClick={() => setTab(value)}
                        >
                          {value === 'theory'
                            ? 'Thẻ ghi nhớ & Lý thuyết'
                            : value === 'practice'
                              ? 'Luyện tập nhanh'
                              : `Kiểm tra cuối ${unitLabel.toLocaleLowerCase('vi')}`}
                        </button>
                      ))}
                    </div>

                    <div
                      role="tabpanel"
                      id={`learn-section-${tab}`}
                      aria-labelledby={`learn-tab-${tab}`}
                    >
                      {tab === 'theory' || tab === 'explore' ? (
                        <LearningTheory lesson={chapter.review} read={false} disabled={false} />
                      ) : (
                        <LearningQuiz
                          key={`${chapter.review.slug}-${tab}`}
                          catalog={catalog}
                          target={slug!}
                          questions={chapterQuestions}
                          mode={tab}
                          generatorIds={chapter.review.generatorIds}
                          ageBand={ageBand}
                          onComplete={progress.record}
                          onPracticeReward={() => handlePracticeReward(slug!)}
                          disabled={false}
                          showScratchpad={ageBand === 'middle' || ageBand === 'upper'}
                          titleOverride={
                            tab === 'practice'
                              ? 'Luyện tập nhanh'
                              : `Kiểm tra cuối ${unitLabel.toLocaleLowerCase('vi')}`
                          }
                        />
                      )}
                    </div>
                  </div>
                </div>
              ) : chapter.theoryOnly ? (
                <section className="learn-panel">
                  <h2>{chapter.title}</h2>
                  <div className="learn-lesson-list">
                    {chapter.lessons.map((item) => (
                      <a
                        className="learn-lesson-card"
                        key={item.slug}
                        href={lessonPathForGrade(resolvedGrade, item.slug)}
                      >
                        {learningTitle(item)}
                        <ArrowRight size={18} />
                      </a>
                    ))}
                  </div>
                </section>
              ) : (
                <LearningQuiz
                  key={slug}
                  catalog={catalog}
                  target={slug!}
                  questions={chapterQuestions}
                  mode="check"
                  ageBand={ageBand}
                  onComplete={progress.record}
                  disabled={false}
                />
              )
            ) : (
              <>
                {isProgress && (
                  <>
                    <section className="learn-panel learn-progress-summary">
                      <h2>Tổng quan tiến độ Toán {resolvedGrade}</h2>
                      <div className="learn-progress-metrics">
                        <div className="learn-metric-card">
                          <span>Tập 1</span>
                          <strong>{vol1Pct}%</strong>
                          <small>
                            {vol1Completed}/{volumeOneCount} bài hoàn thành
                          </small>
                        </div>
                        <div className="learn-metric-card">
                          <span>Tập 2</span>
                          <strong>{vol2Pct}%</strong>
                          <small>
                            {vol2Completed}/{volumeTwoCount} bài hoàn thành
                          </small>
                        </div>
                        <div className="learn-metric-card">
                          <span>Sao thưởng</span>
                          <strong>⭐ {activeStars}</strong>
                          <small>Chuỗi học: 🔥 {activeStreak} ngày</small>
                        </div>
                      </div>
                    </section>

                    <section className="learn-panel">
                      <h2>Bản đồ kỹ năng &amp; bài cần ôn lại (&lt; 80%)</h2>
                      <p>
                        Kết quả kiểm tra gần nhất giúp chọn đúng kỹ năng và bài cần củng cố. Dữ liệu
                        tiến độ được lưu trực tiếp trên thiết bị của bạn.
                      </p>
                      {weakSkills.length > 0 && (
                        <div className="learn-actions" style={{ marginBottom: 12 }}>
                          {weakSkills.map((sk) => (
                            <a
                              key={sk.skillId}
                              href={
                                sk.lessonSlug
                                  ? lessonPathForGrade(resolvedGrade, sk.lessonSlug)
                                  : coursePath
                              }
                              className="learn-button secondary"
                            >
                              Luyện ngay: {sk.skillTitle} ({sk.pct}% · {sk.correct}/{sk.total})
                            </a>
                          ))}
                        </div>
                      )}
                      <div className="learn-actions">
                        {learningLessons
                          .filter((l) => summaryOf(l.slug).needsReview)
                          .map((l) => (
                            <a
                              key={l.slug}
                              href={lessonPathForGrade(resolvedGrade, l.slug)}
                              className="learn-button secondary"
                            >
                              {l.title} · {summaryOf(l.slug).latest}%
                            </a>
                          ))}
                      </div>
                      {weakSkills.length === 0 &&
                        !learningLessons.some((l) => summaryOf(l.slug).needsReview) && (
                          <p>
                            Chưa có kỹ năng hay bài cần ôn lại. Hãy làm kiểm tra cuối bài để xác
                            định mức độ thành thạo.
                          </p>
                        )}
                    </section>

                    <section className="learn-panel printable-worksheet-panel" id="in-phieu">
                      <PrintableWorksheet catalog={catalog} />
                    </section>
                  </>
                )}

                <label className="learn-search">
                  Tìm bài học (có dấu hoặc không dấu)
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Ví dụ: cong, tru, nhan, chia, phan so, dien tich…"
                  />
                </label>

                {showDetailSections && (
                  <>
                    <div className="learn-volume-filter" aria-label="Chọn tập sách">
                      {[
                        { value: 0, label: 'Cả hai tập' },
                        { value: 1, label: `Tập 1 · Bài 1–${volumeOneCount}` },
                        {
                          value: 2,
                          label: `Tập 2 · Bài ${volumeOneCount + 1}–${learningLessons.length}`,
                        },
                      ].map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          aria-pressed={volume === item.value}
                          className={volume === item.value ? 'active' : ''}
                          onClick={() => setVolume(item.value)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    {catalog.chapters.map((item, index) => {
                      if (volume && item.volume !== volume) return null;
                      const items = item.lessons.filter((l) =>
                        normalizeVietnameseText(l.title).includes(normalizeVietnameseText(search)),
                      );
                      if (!items.length) return null;
                      return (
                        <section className="learn-panel" key={item.slug}>
                          <span className="learn-muted">
                            Tập {item.volume} · {unitLabel} {index + 1}
                          </span>
                          <div className="learn-row">
                            <h2>
                              <span className="learn-chapter-number">{index + 1}</span>
                              {item.title}
                            </h2>
                            {(!item.theoryOnly || item.review) && (
                              <a
                                className="learn-text-link"
                                href={lessonPathForGrade(resolvedGrade, `chuong-${item.slug}`)}
                              >
                                {reviewLabel} →
                              </a>
                            )}
                          </div>
                          <div className="learn-lesson-list">
                            {items.map((l) => {
                              const qTotal = getLessonQuizQuestionsInCatalog(catalog, l).length;
                              return (
                                <a
                                  key={l.slug}
                                  href={lessonPathForGrade(resolvedGrade, l.slug)}
                                  className="learn-lesson-card"
                                >
                                  <BookOpen size={20} />
                                  <div>
                                    <h3>{learningTitle(l)}</h3>
                                    <span className="learn-muted">
                                      {l.duration} phút
                                      {qTotal > 0 && <> · {qTotal} câu tự luyện</>}
                                    </span>
                                  </div>
                                  {renderProgressBadge(l.slug)}
                                  <ArrowRight size={18} />
                                </a>
                              );
                            })}
                          </div>
                        </section>
                      );
                    })}

                    {!catalog.chapters
                      .filter((c) => !volume || c.volume === volume)
                      .flatMap((c) => c.lessons)
                      .some((l) =>
                        normalizeVietnameseText(l.title).includes(normalizeVietnameseText(search)),
                      ) && <p>Không tìm thấy bài phù hợp trong tập đã chọn.</p>}
                  </>
                )}

                {!isProgress && gradePeriodicExams.length > 0 && (
                  <section className="learn-panel learn-periodic-panel" id="de-dinh-ki">
                    <div className="learn-row">
                      <div>
                        <h2>
                          Đề ôn thi học kì Toán {resolvedGrade} ({gradePeriodicExams.length} đề định
                          kì)
                        </h2>
                        <p className="learn-muted">
                          Đủ 4 kì (Giữa HK1, Cuối HK1, Giữa HK2, Cuối năm) bám sát SGK Kết nối tri
                          thức · Làm trực tuyến và xem đáp án ngay.
                        </p>
                      </div>
                      <a className="learn-text-link" href="/hoc-toan/?cap=tieu-hoc#de-dinh-ki">
                        Xem đề các lớp khác tại /hoc-toan/ →
                      </a>
                    </div>
                    <div className="learn-exam-grid">
                      {gradePeriodicExams.map((exam) => (
                        <article className="learn-exam-card" key={exam.slug} data-term={exam.term}>
                          <div className="learn-exam-card__meta">
                            <span className="learn-exam-term">{exam.termLabel}</span>
                            <span className="learn-muted">
                              {exam.duration} phút · {exam.questions.length} câu hỏi
                            </span>
                          </div>
                          <h4>{exam.title}</h4>
                          <p className="learn-muted">{exam.scope}</p>
                          <a className="learn-button" href={periodicExamRunnerUrl(exam.slug)}>
                            Làm bài ngay <ArrowRight size={16} />
                          </a>
                        </article>
                      ))}
                    </div>
                  </section>
                )}

                {!isProgress && (
                  <section className="learn-panel">
                    <h2>Hoạt động thực hành trải nghiệm</h2>
                    <p className="learn-muted">
                      Đánh dấu từng bước đã thực hiện để hoàn thành hoạt động và nhận +2 ⭐ sao ·
                      +10 xu.
                    </p>
                    {catalog.activities
                      .filter((activity) => !volume || activity.volume === volume)
                      .map((activity) => {
                        const checked =
                          activityChecks[activity.slug] ?? activity.steps.map(() => false);
                        const doneCount = checked.filter(Boolean).length;
                        const allDone =
                          activity.steps.length > 0 && doneCount === activity.steps.length;
                        return (
                          <details className="learn-activity" key={activity.slug}>
                            <summary>
                              <span>Tập {activity.volume}</span> {activity.title}{' '}
                              <small className={`learn-badge ${allDone ? 'done' : ''}`}>
                                {allDone
                                  ? 'Đã hoàn thành (+2 ⭐)'
                                  : `${doneCount}/${activity.steps.length} bước`}
                              </small>
                            </summary>
                            <ul className="learn-activity-checklist">
                              {activity.steps.map((step, sIdx) => (
                                <li key={step}>
                                  <label>
                                    <input
                                      type="checkbox"
                                      checked={Boolean(checked[sIdx])}
                                      onChange={() =>
                                        toggleActivityStep(
                                          activity.slug,
                                          activity.steps.length,
                                          sIdx,
                                        )
                                      }
                                    />
                                    <span>{step}</span>
                                  </label>
                                </li>
                              ))}
                            </ul>
                            <p>
                              <strong>Sản phẩm:</strong> {activity.deliverable}
                            </p>
                            {activity.manipulative && (
                              <ManipulativeHost spec={activity.manipulative} />
                            )}
                          </details>
                        );
                      })}
                    <p className="learn-reference">
                      Danh mục đối chiếu:{' '}
                      <a href={catalog.referenceUrl} target="_blank" rel="noopener noreferrer">
                        {resolvedGrade <= 5
                          ? `SGK Toán ${resolvedGrade} Kết nối tri thức Tập 1, Tập 2 – NXB Giáo dục Việt Nam`
                          : `Toán ${resolvedGrade} Kết nối tri thức Tập 1, Tập 2 – Booktoan`}
                      </a>
                      . Nội dung lý thuyết, ví dụ và câu tự luyện trên trang được biên soạn riêng.
                    </p>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
