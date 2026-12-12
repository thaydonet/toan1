import { useMemo, useState } from 'react';
import {
  EDUCATION_LEVELS,
  chapterReviewLabel,
  chapterUnitLabel,
  findLearningLesson,
  getCatalogsForLevel,
  getLearningCatalog,
  getLessonQuizQuestions,
  gradeRoute,
  learningCatalogs,
  learningTitle,
  lessonPath,
  progressRoute,
  questionsForTarget,
  summarizeLearning,
  type LearningChapter,
  type LearningSummary,
} from '../../lib/hoc-toan/service';
import {
  periodicExamRunnerUrl,
  thiToanPeriodicUrl,
} from '../../lib/hoc-toan/periodic-exams';
import { useLearningProgress } from '../../lib/hoc-toan/useLearningProgress';
import { ArrowRight, BookOpen, CheckCircle2, Clock3, GraduationCap } from './LearningIcons';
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
function normalizeSearchText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi');
}

interface MathLearningViewProps {
  grade: number;
  slug?: string;
  isProgress?: boolean;
}

export function MathLearningView({ grade, slug, isProgress = false }: MathLearningViewProps) {
  const catalog = getLearningCatalog(grade) ?? getLearningCatalog(1) ?? learningCatalogs[0]!;
  const resolvedGrade = catalog.grade;
  const levelId = 'tieu-hoc' as const;
  const levelMeta = EDUCATION_LEVELS.find((item) => item.id === levelId) ?? EDUCATION_LEVELS[0]!;
  const levelCatalogs = getCatalogsForLevel(levelId);
  const unitLabel = chapterUnitLabel(resolvedGrade);
  const reviewLabel = chapterReviewLabel(resolvedGrade);
  const learningLessons = useMemo(
    () => catalog.chapters.flatMap((chapter) => chapter.lessons),
    [catalog],
  );
  const coursePath = gradeRoute(resolvedGrade);
  const volumeOneCount = catalog.chapters
    .filter((c) => c.volume === 1)
    .flatMap((c) => c.lessons).length;

  const progress = useLearningProgress();
  const [tab, setTab] = useState<'theory' | 'practice' | 'check'>('theory');
  const [viewMode, setViewMode] = useState<'journey' | 'detail'>('journey');
  const [search, setSearch] = useState('');
  const [volume, setVolume] = useState(0);

  const candidate = slug ? findLearningLesson(slug) : undefined;
  const lesson =
    candidate && learningLessons.some((l) => l.slug === candidate.slug) ? candidate : undefined;
  const chapter: LearningChapter | undefined = slug
    ? catalog.chapters.find((c) => `chuong-${c.slug}` === slug)
    : undefined;

  const summaries = useMemo(
    () =>
      Object.fromEntries(
        learningLessons.map((l) => [l.slug, summarizeLearning(progress.events, l.slug)]),
      ),
    [progress.events, learningLessons],
  );
  const summaryOf = (itemSlug: string): LearningSummary => summaries[itemSlug] ?? EMPTY_SUMMARY;

  const completeCount = Object.values(summaries).filter((s) => s.completed).length;
  const nextLesson =
    learningLessons.find((l) => summaryOf(l.slug).needsReview) ??
    learningLessons.find((l) => !summaryOf(l.slug).completed) ??
    learningLessons[0];

  const currentChapter = lesson
    ? catalog.chapters.find((c) => c.lessons.some((item) => item.slug === lesson.slug))
    : chapter;
  const displayLessons = currentChapter?.theoryOnly ? currentChapter.lessons : learningLessons;
  const displayCompleted = displayLessons.filter((item) => summaryOf(item.slug).completed).length;
  const ageBand = resolvedGrade <= 2 ? 'early' : resolvedGrade === 3 ? 'middle' : 'upper';

  const chapterQuestions = useMemo(() => {
    if (!chapter || !slug) return [];
    try {
      return questionsForTarget(slug);
    } catch {
      return [];
    }
  }, [chapter, slug]);

  const lessonQuestions = useMemo(() => (lesson ? getLessonQuizQuestions(lesson) : []), [lesson]);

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

  const lessonIndex = lesson ? learningLessons.findIndex((item) => item.slug === lesson.slug) : -1;
  const prevLesson = lessonIndex > 0 ? learningLessons[lessonIndex - 1] : undefined;
  const nextSeqLesson =
    lessonIndex >= 0 && lessonIndex < learningLessons.length - 1
      ? learningLessons[lessonIndex + 1]
      : undefined;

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
              <a href={lessonPath(`chuong-${currentChapter.slug}`)}>{currentChapter.title}</a>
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
                      (isProgress ? 'Tiến độ của tôi' : 'Hiểu kiến thức. Luyện vững từng dạng.'))}
                </h1>
                <p>
                  {lesson
                    ? lesson.objectives.join(' ')
                    : chapter
                      ? chapter.theoryOnly
                        ? chapter.lessons.map((item) => item.title).join(' · ')
                        : `Kiểm tra kiến thức của ${unitLabel.toLocaleLowerCase('vi')} và xác định bài cần ôn lại.`
                      : `Tập 1 & Tập 2 · Học theo ${learningLessons.length} bài, luyện từng dạng và kiểm tra cuối ${unitLabel.toLocaleLowerCase('vi')}.`}
                </p>
                <div className="learn-actions">
                  {nextLesson && (
                    <a className="learn-button" href={lessonPath(nextLesson.slug)}>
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
                <div className="learn-actions learn-view-switcher">
                  <button type="button" className={`learn-button secondary ${viewMode === 'journey' ? 'active' : ''}`} onClick={() => setViewMode('journey')}>🗺️ Bản đồ hành trình</button>
                  <button type="button" className={`learn-button secondary ${viewMode === 'detail' ? 'active' : ''}`} onClick={() => setViewMode('detail')}>☷ Mục lục chi tiết</button>
                </div>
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
                {progress.status}
                {progress.streak ? (
                  <>
                    {' '}
                    · ⭐ {progress.streak.stars} sao · 🔥 {progress.streak.currentStreak} ngày liên
                    tiếp
                  </>
                ) : null}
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

            {!lesson && !chapter && !isProgress && (
              <div className="learn-grades" style={{ marginBottom: 20 }}>
                {levelCatalogs.map((course) => (
                  <a
                    key={course.grade}
                    href={gradeRoute(course.grade)}
                    className={`learn-panel grade-theme ${
                      course.grade === resolvedGrade ? 'is-current' : ''
                    }`}
                    data-grade={course.grade}
                  >
                    <h2>Toán {course.grade}</h2>
                    <p>
                      Kết nối tri thức · {course.chapters.length}{' '}
                      {chapterUnitLabel(course.grade).toLocaleLowerCase('vi')} ·{' '}
                      {course.chapters.flatMap((c) => c.lessons).length} bài
                    </p>
                    <span>
                      {course.grade === resolvedGrade ? 'Đang xem lộ trình' : 'Vào học →'}
                    </span>
                  </a>
                ))}
              </div>
            )}

                         {!lesson && !chapter && !isProgress && viewMode === 'journey' && (
               <section className="learn-journey" aria-label="Bản đồ hành trình học tập">
                 {catalog.chapters.map((item, index) => {
                   const done = item.lessons.filter((entry) => summaryOf(entry.slug).completed).length;
                   return <a className="learn-journey-step" href={lessonPath(item.lessons[0]?.slug ?? '')} key={item.slug}><span>{index + 1}</span><strong>{item.title}</strong><small>{done}/{item.lessons.length} bài hoàn thành</small></a>;
                 })}
               </section>
             )}

             {lesson ? (
              <div className="learn-layout">
                <aside className="learn-panel learn-sidebar">
                  <h2>{currentChapter?.title}</h2>
                  {currentChapter?.lessons.map((item) => (
                    <a
                      key={item.slug}
                      className={item.slug === lesson.slug ? 'active' : ''}
                      href={lessonPath(item.slug)}
                    >
                      <span>{learningTitle(item)}</span>
                      {summaryOf(item.slug).completed && <CheckCircle2 size={16} />}
                    </a>
                  ))}
                  {currentChapter && (!currentChapter.theoryOnly || currentChapter.review) && (
                    <a href={lessonPath(`chuong-${currentChapter.slug}`)}>{reviewLabel} →</a>
                  )}
                  <p>
                    <Clock3 size={15} /> Khoảng {lesson.duration} phút
                  </p>
                </aside>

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
                        {tab === 'theory' ? (
                          <LearningTheory
                            lesson={lesson}
                            read={summaryOf(lesson.slug).read}
                            disabled={false}
                            onRead={() => recordRead(lesson.slug)}
                          />
                        ) : (
                          <LearningQuiz
                            key={`${lesson.slug}-${tab}`}
                            target={lesson.slug}
                            questions={lessonQuestions}
                            mode={tab}
                            onComplete={progress.record}
                            disabled={false}
                            showScratchpad={lesson.ageBand === 'middle' || lesson.ageBand === 'upper'}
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
                              ? 'Lý thuyết & ví dụ'
                              : value === 'practice'
                                ? 'Luyện tập'
                                : 'Kiểm tra cuối bài'}
                          </button>
                        ))}
                      </div>

                      <div
                        role="tabpanel"
                        id={`learn-section-${tab}`}
                        aria-labelledby={`learn-tab-${tab}`}
                      >
                        {tab === 'theory' ? (
                          <>
                            {lesson.visual && <MathVisualSvg visual={lesson.visual} />}
                            {lesson.manipulative && <ManipulativeHost spec={lesson.manipulative} />}
                            <section className="learn-panel">
                              <h2>Trước khi học</h2>
                              <p>{lesson.prerequisites}</p>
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
                                    <li key={index}>{item}</li>
                                  ))}
                                </ul>
                              </section>
                            ) : null}

                            {lesson.commonMistakes?.length ? (
                              <section className="learn-panel">
                                <h2>Lỗi thường gặp</h2>
                                {lesson.commonMistakes.map((mistake, index) => (
                                  <div className="learn-mistake" key={index}>
                                    <p><strong>Dễ sai:</strong> {mistake.wrong}</p>
                                    <p><strong>Vì sao:</strong> {mistake.why}</p>
                                    <p><strong>Cách sửa:</strong> {mistake.fix}</p>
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
                            target={lesson.slug}
                            questions={lessonQuestions}
                            mode={tab}
                            onComplete={progress.record}
                            disabled={false}
                            showScratchpad={lesson.ageBand === 'middle' || lesson.ageBand === 'upper'}
                          />
                        )}
                      </div>
                    </>
                  )}

                  <div className="learn-actions">
                    {prevLesson && (
                      <a className="learn-button secondary" href={lessonPath(prevLesson.slug)}>
                        ← Bài trước
                      </a>
                    )}
                    {nextSeqLesson && (
                      <a className="learn-button secondary" href={lessonPath(nextSeqLesson.slug)}>
                        Bài tiếp theo →
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : chapter ? (
              chapter.review ? (
                <div className="learn-layout">
                  <aside className="learn-panel learn-sidebar">
                    <h2>{chapter.title}</h2>
                    {chapter.lessons.map((item) => (
                      <a key={item.slug} href={lessonPath(item.slug)}>
                        <span>{learningTitle(item)}</span>
                        {summaryOf(item.slug).completed && <CheckCircle2 size={16} />}
                      </a>
                    ))}
                    <a className="active" href={lessonPath(`chuong-${chapter.slug}`)}>
                      {reviewLabel}
                    </a>
                  </aside>

                  <div className="learn-content">
                    <section className="learn-panel">
                      <h2>{chapter.review.title}</h2>
                      <p>
                        Ôn lại các bài trong {unitLabel.toLocaleLowerCase('vi')} trước khi luyện tập
                        và kiểm tra.
                      </p>
                      <div className="learn-lesson-list">
                        {chapter.lessons.map((item) => (
                          <a
                            className="learn-lesson-card"
                            key={item.slug}
                            href={lessonPath(item.slug)}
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
                            ? 'Lý thuyết'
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
                      {tab === 'theory' ? (
                        <LearningTheory lesson={chapter.review} read={false} disabled={false} />
                      ) : (
                        <LearningQuiz
                          key={`${chapter.review.slug}-${tab}`}
                          target={slug!}
                          questions={chapterQuestions}
                          mode={tab}
                          onComplete={progress.record}
                          disabled={false}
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
                      <a className="learn-lesson-card" key={item.slug} href={lessonPath(item.slug)}>
                        {learningTitle(item)}
                        <ArrowRight size={18} />
                      </a>
                    ))}
                  </div>
                </section>
              ) : (
                <LearningQuiz
                  key={slug}
                  target={slug!}
                  questions={chapterQuestions}
                  mode="check"
                  onComplete={progress.record}
                  disabled={false}
                />
              )
            ) : (
              <>
                {isProgress && (
                  <>
                    <section className="learn-panel">
                      <h2>Ưu tiên ôn lại</h2>
                      <p>
                        Kết quả kiểm tra gần nhất giúp chọn bài cần củng cố. Dữ liệu tiến độ được lưu
                        trực tiếp trên thiết bị của bạn.
                      </p>
                      <div className="learn-actions">
                        {learningLessons
                          .filter((l) => summaryOf(l.slug).needsReview)
                          .map((l) => (
                            <a
                              key={l.slug}
                              href={lessonPath(l.slug)}
                              className="learn-button secondary"
                            >
                              {l.title} · {summaryOf(l.slug).latest}%
                            </a>
                          ))}
                      </div>
                      {!learningLessons.some((l) => summaryOf(l.slug).needsReview) && (
                        <p>
                          Chưa có bài cần ôn lại. Hãy làm kiểm tra sau khi học để xác định mức độ hiểu
                          bài.
                        </p>
                      )}
                    </section>
                    <section className="learn-panel printable-worksheet-panel" id="in-phieu">
                      <PrintableWorksheet catalog={catalog} />
                    </section>
                  </>
                )}

                <label className="learn-search">
                  Tìm bài học
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Ví dụ: cộng, trừ, nhân, chia, phân số, diện tích…"
                  />
                </label>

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
                    normalizeSearchText(l.title).includes(normalizeSearchText(search)),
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
                          <a className="learn-text-link" href={lessonPath(`chuong-${item.slug}`)}>
                            {reviewLabel} →
                          </a>
                        )}
                      </div>
                      <div className="learn-lesson-list">
                        {items.map((l) => {
                          const qTotal = getLessonQuizQuestions(l).length;
                          return (
                            <a key={l.slug} href={lessonPath(l.slug)} className="learn-lesson-card">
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
                    normalizeSearchText(l.title).includes(normalizeSearchText(search)),
                  ) && <p>Không tìm thấy bài phù hợp trong tập đã chọn.</p>}

                {!isProgress && (
                  <section className="learn-panel">
                    <h2>Hoạt động thực hành trải nghiệm</h2>
                    <p className="learn-muted">
                      Thực hành thêm sau mỗi tập với các nhiệm vụ dưới đây.
                    </p>
                    {catalog.activities
                      .filter((activity) => !volume || activity.volume === volume)
                      .map((activity) => (
                        <details className="learn-activity" key={activity.slug}>
                          <summary>
                            <span>Tập {activity.volume}</span> {activity.title}
                          </summary>
                          <ol>
                            {activity.steps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                          <p>
                            <strong>Sản phẩm:</strong> {activity.deliverable}
                          </p>
                          {activity.manipulative && <ManipulativeHost spec={activity.manipulative} />}
                        </details>
                      ))}
                    {catalog.periodicExams?.length ? (
                      <div className="learn-exam-list">
                        <div className="learn-row">
                          <h3>Khối Ôn thi Định kì — 4 đề kiểm tra</h3>
                          <a className="learn-text-link" href={thiToanPeriodicUrl(resolvedGrade)}>
                            Xem đủ 20 đề tại /thi-toan/ ↗
                          </a>
                        </div>
                        <div className="learn-exam-grid">
                          {catalog.periodicExams.map((exam) => (
                            <article className="learn-exam-card" key={exam.slug}>
                              <div className="learn-exam-card__meta">
                                <span className="learn-badge">{exam.duration} phút</span>
                                <span className="learn-muted">
                                  {exam.questionIds.length} câu hỏi
                                </span>
                              </div>
                              <h4>{exam.title}</h4>
                              <p className="learn-muted">{exam.scope}</p>
                              <a className="learn-button" href={periodicExamRunnerUrl(exam.slug)}>
                                Làm bài trên /thi-toan/ <ArrowRight size={16} />
                              </a>
                            </article>
                          ))}
                        </div>
                      </div>
                    ) : null}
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

