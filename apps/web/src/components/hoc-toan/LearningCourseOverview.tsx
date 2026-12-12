import { useEffect, useMemo, useState } from 'react';
import {
  EDUCATION_LEVELS,
  chapterReviewLabel,
  chapterUnitLabel,
  getExternalGradeCatalog,
  getLearningCatalog,
  getLessonQuizQuestions,
  getLevelForGrade,
  gradeRoute,
  learningCatalogs,
  learningTitle,
  lessonPath,
  progressRoute,
  summarizeLearning,
  type EducationLevelId,
  type LearningSummary,
} from '../../lib/hoc-toan/service';
import { useLearningProgress } from '../../lib/hoc-toan/useLearningProgress';
import { ArrowRight, CheckCircle2, ExternalLink, Layers3 } from './LearningIcons';
import { ThptBankPracticePanel } from './ThptBankPracticePanel';
import './hoc-toan.css';

const EMPTY_SUMMARY: LearningSummary = {
  read: false,
  practiced: false,
  best: null,
  latest: null,
  completed: false,
  needsReview: false,
};

export function LearningCourseOverview() {
  const [level, setLevel] = useState<EducationLevelId>('tieu-hoc');
  const [grade, setGrade] = useState<number>(1);
  const [volume, setVolume] = useState<number>(1);
  const progress = useLearningProgress();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const capParam = params.get('cap');
    const lopParam = params.get('lop');
    const parsedGrade = lopParam ? Number.parseInt(lopParam, 10) : Number.NaN;

    if (Number.isInteger(parsedGrade) && parsedGrade >= 1 && parsedGrade <= 12) {
      setLevel(getLevelForGrade(parsedGrade));
      setGrade(parsedGrade);
      setVolume(1);
      return;
    }

    if (capParam === 'tieu-hoc' || capParam === 'thcs' || capParam === 'thpt') {
      const levelMeta = EDUCATION_LEVELS.find((item) => item.id === capParam);
      if (levelMeta) {
        setLevel(levelMeta.id);
        setGrade(levelMeta.grades[0] ?? 1);
        setVolume(1);
      }
    }
  }, []);

  const currentLevelMeta =
    EDUCATION_LEVELS.find((item) => item.id === level) ?? EDUCATION_LEVELS[0]!;
  const isExternal = currentLevelMeta.mode === 'external';

  const externalCatalog = isExternal
    ? (getExternalGradeCatalog(grade) ?? getExternalGradeCatalog(currentLevelMeta.grades[0] ?? 6))
    : undefined;

  const catalog = !isExternal ? (getLearningCatalog(grade) ?? learningCatalogs[0]!) : undefined;

  const learningLessons = useMemo(
    () => (catalog ? catalog.chapters.flatMap((c) => c.lessons) : []),
    [catalog],
  );
  const volumeOneCount = useMemo(
    () =>
      catalog ? catalog.chapters.filter((c) => c.volume === 1).flatMap((c) => c.lessons).length : 0,
    [catalog],
  );

  const summaries = useMemo(
    () =>
      Object.fromEntries(
        learningLessons.map((l) => [l.slug, summarizeLearning(progress.events, l.slug)]),
      ),
    [progress.events, learningLessons],
  );

  const summaryOf = (slug: string): LearningSummary => summaries[slug] ?? EMPTY_SUMMARY;

  const completed = Object.values(summaries).filter((summary) => summary.completed).length;
  const nextLesson =
    learningLessons.find((l) => summaryOf(l.slug).needsReview) ??
    learningLessons.find((l) => !summaryOf(l.slug).completed) ??
    learningLessons[0];
  const hasStarted = learningLessons.some(
    (l) => summaryOf(l.slug).read || summaryOf(l.slug).practiced,
  );
  const questionCount = learningLessons.reduce(
    (sum, lesson) => sum + getLessonQuizQuestions(lesson).length,
    0,
  );

  const extLessons = useMemo(
    () => (externalCatalog ? externalCatalog.chapters.flatMap((c) => c.lessons) : []),
    [externalCatalog],
  );
  const extVolOneCount = useMemo(
    () =>
      externalCatalog
        ? externalCatalog.chapters.filter((c) => c.volume === 1).flatMap((c) => c.lessons).length
        : 0,
    [externalCatalog],
  );
  const extVolTwoCount = useMemo(
    () =>
      externalCatalog
        ? externalCatalog.chapters.filter((c) => c.volume === 2).flatMap((c) => c.lessons).length
        : 0,
    [externalCatalog],
  );
  const extVolThreeCount = useMemo(
    () =>
      externalCatalog
        ? externalCatalog.chapters.filter((c) => c.volume === 3).flatMap((c) => c.lessons).length
        : 0,
    [externalCatalog],
  );
  const extRegularChapterCount = useMemo(
    () => (externalCatalog ? externalCatalog.chapters.filter((c) => c.volume !== 3).length : 0),
    [externalCatalog],
  );
  const extSpecialChapterCount = useMemo(
    () => (externalCatalog ? externalCatalog.chapters.filter((c) => c.volume === 3).length : 0),
    [externalCatalog],
  );

  const extVolumeTabs = useMemo(() => {
    const tabs: Array<{ value: number; label: string; hint: string }> = [
      { value: 1, label: 'Tập 1', hint: `Bài 1–${extVolOneCount}` },
      {
        value: 2,
        label: 'Tập 2',
        hint: `Bài ${extVolOneCount + 1}–${extVolOneCount + extVolTwoCount}`,
      },
    ];
    if (extVolThreeCount > 0) {
      tabs.push({
        value: 3,
        label: 'Chuyên đề',
        hint: `${extVolThreeCount} bài`,
      });
    }
    return tabs;
  }, [extVolOneCount, extVolTwoCount, extVolThreeCount]);

  const selectLevel = (nextLevel: EducationLevelId) => {
    const meta = EDUCATION_LEVELS.find((item) => item.id === nextLevel);
    setLevel(nextLevel);
    setGrade(meta?.grades[0] ?? 1);
    setVolume(1);
  };

  return (
    <div className="learn-shell math-home">
      <section className="home-section" id="hoc-toan">
        <div className="home-container">
          <div className="home-section-heading">
            <div>
              <span className="home-eyebrow">LỘ TRÌNH TOÁN PHỔ THÔNG · LỚP 1 ĐẾN LỚP 12</span>
              <h1>Học Toán Lớp 1–12</h1>
              <p>
                Chọn cấp học và lớp: Tiểu học học trực tiếp theo sách Kết nối tri thức; THCS
                (booktoan.com/toanc2/) và THPT (booktoan.com/sachtoan/) liên kết mở tab mới.
              </p>
            </div>
            {isExternal && currentLevelMeta.externalUrl ? (
              <a
                className="home-text-link"
                href={currentLevelMeta.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Mở {externalCatalog?.sourceLabel ?? 'booktoan.com'}/ <ExternalLink size={16} />
              </a>
            ) : (
              <a className="home-text-link" href={progressRoute(grade)}>
                Xem tiến độ <ArrowRight size={17} />
              </a>
            )}
          </div>

          <div className="home-level-tabs" role="tablist" aria-label="Chọn cấp học">
            {EDUCATION_LEVELS.map((item) => {
              const isSelected = level === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-level={item.id}
                  className={`home-level-tab ${isSelected ? 'active' : ''}`}
                  onClick={() => selectLevel(item.id)}
                >
                  <div className="home-level-tab-top">
                    <strong>{item.label}</strong>
                    <span className="home-level-badge">{item.subtitle}</span>
                  </div>
                  <span className="home-level-range">{item.gradeRangeLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="home-volume-tabs home-grade-tabs" aria-label="Chọn lớp học">
            {currentLevelMeta.grades.map((g) => {
              const ext = isExternal ? getExternalGradeCatalog(g) : undefined;
              const loc = !isExternal ? getLearningCatalog(g) : undefined;
              const lessonTotal = ext
                ? ext.chapters.flatMap((c) => c.lessons).length
                : (loc?.chapters.flatMap((c) => c.lessons).length ?? 0);
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={grade === g}
                  data-grade={g}
                  className={grade === g ? 'active' : ''}
                  onClick={() => {
                    setGrade(g);
                    setVolume(1);
                  }}
                >
                  Toán {g}
                  <span>{isExternal ? `${lessonTotal} bài ↗` : `${lessonTotal} bài`}</span>
                </button>
              );
            })}
          </div>

          {isExternal && externalCatalog ? (
            <div className="home-course grade-theme" data-grade={externalCatalog.grade}>
              <div className="home-course-heading">
                <div className="home-course-mark">
                  {externalCatalog.grade}
                  <small>TOÁN</small>
                </div>
                <div className="home-course-title">
                  <span className="home-pill">
                    {currentLevelMeta.shortLabel.toLocaleUpperCase('vi')} · MỞ TRÊN BOOKTOAN.COM
                    (TAB MỚI)
                  </span>
                  <h3>
                    {externalCatalog.title} · {externalCatalog.textbook}
                  </h3>
                  <p>
                    Tập 1 &amp; Tập 2
                    {extSpecialChapterCount > 0 ? ` · ${extSpecialChapterCount} chuyên đề` : ''} ·{' '}
                    {extRegularChapterCount} chương · {extLessons.length} bài học · Nguồn:{' '}
                    {externalCatalog.sourceLabel}/
                  </p>
                </div>
                <a
                  href={externalCatalog.gradeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="home-button small"
                >
                  Mở Toán {externalCatalog.grade} trên Booktoan <ExternalLink size={16} />
                </a>
              </div>

              <div className="home-resume home-external-notice">
                <div>
                  <ExternalLink size={16} />
                  <span>
                    Bài học Toán {currentLevelMeta.shortLabel} ({currentLevelMeta.gradeRangeLabel})
                    được liên kết trực tiếp tới hệ thống học tập trên{' '}
                    <strong>{externalCatalog.sourceLabel}/</strong> và mở ở tab mới.
                  </span>
                </div>
                <a href={externalCatalog.portalUrl} target="_blank" rel="noopener noreferrer">
                  Mở trang chủ Toán {currentLevelMeta.shortLabel} ↗
                </a>
              </div>

              <div className="home-volume-tabs" aria-label={externalCatalog.title}>
                {extVolumeTabs.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={volume === item.value}
                    className={volume === item.value ? 'active' : ''}
                    onClick={() => setVolume(item.value)}
                  >
                    {item.label}
                    <span>{item.hint}</span>
                  </button>
                ))}
                <span className="home-course-hint">
                  <ExternalLink size={15} /> Nhấn bài học để mở trên Booktoan
                </span>
              </div>

              <div className="home-chapters">
                {externalCatalog.chapters.map((chapter) =>
                  chapter.volume === volume ? (
                    <article className="home-chapter" key={chapter.slug}>
                      <div className="home-chapter-top">
                        <span>
                          {(chapter.unitLabel ?? 'Chương').toLocaleUpperCase('vi')} {chapter.number}
                        </span>
                        <span>{chapter.lessons.length} bài</span>
                      </div>
                      <h4>{chapter.title}</h4>
                      <div className="home-chapter-lessons">
                        {chapter.lessons.map((lesson) => (
                          <a
                            key={lesson.url}
                            href={lesson.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span>{String(lesson.number).padStart(2, '0')}</span>
                            <span>{lesson.title}</span>
                            <ExternalLink size={14} />
                          </a>
                        ))}
                      </div>
                      {chapter.reviewUrl && (
                        <a
                          className="home-chapter-check"
                          href={chapter.reviewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {chapter.reviewTitle ?? 'Ôn tập chương'} <ExternalLink size={15} />
                        </a>
                      )}
                    </article>
                  ) : null,
                )}
              </div>
              {level === 'thpt' &&
                (externalCatalog.grade === 10 ||
                  externalCatalog.grade === 11 ||
                  externalCatalog.grade === 12) && (
                  <ThptBankPracticePanel grade={externalCatalog.grade} />
                )}
            </div>
          ) : (
            catalog && (
              <div className="home-course grade-theme" data-grade={catalog.grade}>
                <div className="home-course-heading">
                  <div className="home-course-mark">
                    {catalog.grade}
                    <small>TOÁN</small>
                  </div>
                  <div className="home-course-title">
                    <span className="home-pill">TIỂU HỌC · KẾT NỐI TRI THỨC</span>
                    <h3>Toán {catalog.grade} · Kết nối tri thức</h3>
                    <p>
                      Tập 1 &amp; Tập 2 · {catalog.chapters.length}{' '}
                      {chapterUnitLabel(catalog.grade).toLocaleLowerCase('vi')} ·{' '}
                      {learningLessons.length} bài · {questionCount} câu tự luyện
                    </p>
                  </div>
                  <a href={gradeRoute(catalog.grade)} className="home-button small">
                    Mở lộ trình <ArrowRight size={17} />
                  </a>
                </div>

                {hasStarted && nextLesson && (
                  <div className="home-resume">
                    <div>
                      <CheckCircle2 size={18} />
                      <span>
                        Đã hoàn thành {completed}/{learningLessons.length} bài · Tiếp theo:{' '}
                        {learningTitle(nextLesson)}
                      </span>
                    </div>
                    <a href={lessonPath(nextLesson.slug)}>Tiếp tục học →</a>
                  </div>
                )}

                <div className="home-volume-tabs" aria-label={`Toán ${catalog.grade}`}>
                  {[1, 2].map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={volume === value}
                      className={volume === value ? 'active' : ''}
                      onClick={() => setVolume(value)}
                    >
                      Tập {value}
                      <span>
                        {value === 1
                          ? `Bài 1–${volumeOneCount}`
                          : `Bài ${volumeOneCount + 1}–${learningLessons.length}`}
                      </span>
                    </button>
                  ))}
                  <span className="home-course-hint">
                    <Layers3 size={15} /> Học theo thứ tự của sách
                  </span>
                </div>

                <div className="home-chapters">
                  {catalog.chapters.map((chapter, index) =>
                    chapter.volume === volume ? (
                      <article className="home-chapter" key={chapter.slug}>
                        <div className="home-chapter-top">
                          <span>
                            {chapterUnitLabel(catalog.grade).toLocaleUpperCase('vi')} {index + 1}
                          </span>
                          <span>{chapter.lessons.length} bài</span>
                        </div>
                        <h4>{chapter.title}</h4>
                        <div className="home-chapter-lessons">
                          {chapter.lessons.map((lesson) => (
                            <a key={lesson.slug} href={lessonPath(lesson.slug)}>
                              <span>{String(lesson.number).padStart(2, '0')}</span>
                              <span>{lesson.title}</span>
                              {summaryOf(lesson.slug).completed ? (
                                <CheckCircle2 size={15} />
                              ) : (
                                <ArrowRight size={14} />
                              )}
                            </a>
                          ))}
                        </div>
                        {(!chapter.theoryOnly || chapter.review) && (
                          <a
                            className="home-chapter-check"
                            href={lessonPath(`chuong-${chapter.slug}`)}
                          >
                            {chapterReviewLabel(catalog.grade)} <ArrowRight size={15} />
                          </a>
                        )}
                      </article>
                    ) : null,
                  )}
                </div>
              </div>
            )
          )}
        </div>
      </section>
    </div>
  );
}
