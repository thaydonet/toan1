import { useEffect, useMemo, useState } from 'react';
import {
  EDUCATION_LEVELS,
  chapterReviewLabel,
  chapterUnitLabel,
  extractPeriodicExamsForCatalog,
  getLevelForGrade,
  gradeRoute,
  learningTitle,
  lessonPathForGrade,
  normalizeVietnameseText,
  periodicExamRunnerUrl,
  progressRoute,
  summarizeLearningInCatalog,
  type EducationLevelId,
  type LearningCatalog,
  type LearningQuestion,
  type LearningSummary,
} from '../../lib/hoc-toan/catalog-helpers';
import { loadGradeCatalog } from '../../lib/hoc-toan/catalogs/loader';
import { primaryGradeIndex } from '../../lib/hoc-toan/primary-index';
import { awardLearningAction } from '../../lib/hoc-toan/rewards-bridge';
import {
  SECONDARY_PROGRESS_STORAGE_KEY,
  secondaryGradeCatalogs,
  secondarySearchEntries,
} from '../../lib/hoc-toan/secondary-index';
import { useLearningProgress } from '../../lib/hoc-toan/useLearningProgress';
import { ArrowRight, CheckCircle2, Clock3, Layers3 } from './LearningIcons';
import LearningQuiz, { shuffleLearningQuestions } from './LearningQuiz';
import { ThptBankPracticePanel } from './ThptBankPracticePanel';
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

export function LearningCourseOverview() {
  const [level, setLevel] = useState<EducationLevelId>('tieu-hoc');
  const [grade, setGrade] = useState<number>(1);
  const [volume, setVolume] = useState<number>(1);
  const [activeCatalog, setActiveCatalog] = useState<LearningCatalog | undefined>(undefined);
  const [globalSearch, setGlobalSearch] = useState('');
  const [quickChallengeOpen, setQuickChallengeOpen] = useState(false);
  const [quickQuestions, setQuickQuestions] = useState<LearningQuestion[]>([]);
  const [secondaryDoneMap, setSecondaryDoneMap] = useState<Record<string, string>>({});
  const progress = useLearningProgress(activeCatalog);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const capParam = params.get('cap');
    const lopParam = params.get('lop');
    const parsedGrade = lopParam ? Number.parseInt(lopParam, 10) : Number.NaN;

    if (Number.isInteger(parsedGrade) && parsedGrade >= 1 && parsedGrade <= 12) {
      setLevel(getLevelForGrade(parsedGrade));
      setGrade(parsedGrade);
      setVolume(1);
    } else if (capParam === 'tieu-hoc' || capParam === 'thcs' || capParam === 'thpt') {
      const levelMeta = EDUCATION_LEVELS.find((item) => item.id === capParam);
      if (levelMeta) {
        setLevel(levelMeta.id);
        setGrade(levelMeta.grades[0] ?? 1);
        setVolume(1);
      }
    }

    if (window.location.hash === '#de-dinh-ki') {
      requestAnimationFrame(() => {
        document
          .getElementById('de-dinh-ki')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, []);

  useEffect(() => {
    setSecondaryDoneMap({});
    try {
      const raw = window.localStorage.getItem(
        `${SECONDARY_PROGRESS_STORAGE_KEY}:${progress.owner}`,
      );
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object') setSecondaryDoneMap(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, [progress.owner]);

  const currentLevelMeta =
    EDUCATION_LEVELS.find((item) => item.id === level) ?? EDUCATION_LEVELS[0]!;
  const isPrimary = level === 'tieu-hoc';
  const isThcs = level === 'thcs';
  const isThpt = level === 'thpt';

  useEffect(() => {
    if (!isPrimary || grade < 1 || grade > 5) return;
    let cancelled = false;
    void loadGradeCatalog(grade).then((loaded) => {
      if (!cancelled && loaded) {
        setActiveCatalog(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [grade, isPrimary]);

  const secondaryCatalog = !isPrimary
    ? (secondaryGradeCatalogs.find((c) => c.grade === grade) ??
      secondaryGradeCatalogs.find((c) => c.grade === (currentLevelMeta.grades[0] ?? 6)))
    : undefined;

  const activeGradeIndex = useMemo(
    () => primaryGradeIndex.find((g) => g.grade === grade) ?? primaryGradeIndex[0]!,
    [grade],
  );

  const catalog = isPrimary && activeCatalog?.grade === grade ? activeCatalog : undefined;
  const gradePeriodicExams = useMemo(
    () => (catalog ? extractPeriodicExamsForCatalog(catalog) : []),
    [catalog],
  );

  const indexLessons = useMemo(
    () => activeGradeIndex.chapters.flatMap((c) => c.lessons),
    [activeGradeIndex],
  );
  const volumeOneCount = useMemo(
    () => activeGradeIndex.chapters.filter((c) => c.volume === 1).flatMap((c) => c.lessons).length,
    [activeGradeIndex],
  );

  const summaries = useMemo(() => {
    if (!catalog) return {} as Record<string, LearningSummary>;
    return Object.fromEntries(
      catalog.chapters
        .flatMap((c) => c.lessons)
        .map((l) => [l.slug, summarizeLearningInCatalog(catalog, progress.events, l.slug)]),
    );
  }, [catalog, progress.events]);

  const summaryOf = (slug: string): LearningSummary => summaries[slug] ?? EMPTY_SUMMARY;

  const primaryCardsStats = useMemo(() => {
    const readTargets = new Set(
      progress.events.filter((ev) => ev.kind === 'read').map((ev) => ev.target),
    );
    const checkTargets = new Set(
      progress.events.filter((ev) => ev.kind === 'check').map((ev) => ev.target),
    );
    return primaryGradeIndex.map((entry) => {
      const lessons = entry.chapters.flatMap((c) => c.lessons);
      const doneCount =
        catalog && catalog.grade === entry.grade
          ? lessons.filter((l) => summaryOf(l.slug).completed).length
          : lessons.filter((l) => readTargets.has(l.slug) && checkTargets.has(l.slug)).length;
      const nextItem =
        (catalog && catalog.grade === entry.grade
          ? lessons.find((l) => !summaryOf(l.slug).completed)
          : lessons.find((l) => !(readTargets.has(l.slug) && checkTargets.has(l.slug)))) ??
        lessons[0];
      return {
        grade: entry.grade,
        title: entry.title,
        lessonTotal: lessons.length,
        chapterTotal: entry.chapters.length,
        doneCount,
        nextLessonSlug: nextItem?.slug ?? '',
        nextLessonTitle: nextItem ? learningTitle(nextItem) : '',
      };
    });
  }, [catalog, progress.events, summaries]);

  const secondaryCardsStats = useMemo(() => {
    const levelGrades = secondaryGradeCatalogs.filter((c) =>
      isThcs ? c.grade <= 9 : c.grade >= 10,
    );
    const doneKeys = Object.keys(secondaryDoneMap);
    return levelGrades.map((cat) => {
      const totalLessons = cat.chapters.reduce((s, ch) => s + ch.lessons.length, 0);
      const prefix = cat.grade <= 9 ? `thcs-${cat.grade}/` : `thpt-${cat.grade}/`;
      const doneCount = doneKeys.filter((k) => k.startsWith(prefix)).length;
      return {
        grade: cat.grade,
        title: cat.title,
        lessonTotal: totalLessons,
        doneCount,
        gradeUrl: cat.gradeUrl,
      };
    });
  }, [isThcs, secondaryDoneMap]);

  const completed = Object.values(summaries).filter((summary) => summary.completed).length;
  const nextLesson =
    indexLessons.find((l) => summaryOf(l.slug).needsReview) ??
    indexLessons.find((l) => !summaryOf(l.slug).completed) ??
    indexLessons[0];
  const hasStarted = indexLessons.some(
    (l) => summaryOf(l.slug).read || summaryOf(l.slug).practiced,
  );
  const questionCount = indexLessons.reduce((sum, lesson) => sum + lesson.questionCount, 0);

  // Global diacritic-insensitive search across ALL Grades 1–12
  const globalSearchMatches = useMemo(() => {
    const needle = normalizeVietnameseText(globalSearch);
    if (!needle) return [];
    const results: Array<{
      key: string;
      grade: number;
      chapterTitle: string;
      title: string;
      number: number;
      url: string;
    }> = [];

    for (const g of primaryGradeIndex) {
      for (const ch of g.chapters) {
        for (const l of ch.lessons) {
          if (
            normalizeVietnameseText(l.title).includes(needle) ||
            normalizeVietnameseText(ch.title).includes(needle)
          ) {
            results.push({
              key: `p-${l.slug}`,
              grade: g.grade,
              chapterTitle: ch.title,
              title: l.title,
              number: l.number,
              url: lessonPathForGrade(g.grade, l.slug),
            });
          }
        }
      }
    }

    for (const item of secondarySearchEntries) {
      if (
        normalizeVietnameseText(item.title).includes(needle) ||
        normalizeVietnameseText(item.chapterTitle).includes(needle)
      ) {
        results.push({
          key: `s-${item.url}`,
          grade: item.grade,
          chapterTitle: item.chapterTitle,
          title: item.title,
          number: item.number,
          url: item.url,
        });
      }
    }

    return results.slice(0, 24);
  }, [globalSearch]);

  const openQuickChallenge = () => {
    if (!catalog) return;
    const pool = catalog.chapters.flatMap((ch) => ch.lessons.flatMap((l) => l.questions));
    const picked = shuffleLearningQuestions(pool).slice(0, 5);
    setQuickQuestions(picked);
    setQuickChallengeOpen(true);
  };

  const secLessons = useMemo(
    () => (secondaryCatalog ? secondaryCatalog.chapters.flatMap((c) => c.lessons) : []),
    [secondaryCatalog],
  );
  const secVolOneCount = useMemo(
    () =>
      secondaryCatalog
        ? secondaryCatalog.chapters.filter((c) => c.volume === 1).flatMap((c) => c.lessons).length
        : 0,
    [secondaryCatalog],
  );
  const secVolTwoCount = useMemo(
    () =>
      secondaryCatalog
        ? secondaryCatalog.chapters.filter((c) => c.volume === 2).flatMap((c) => c.lessons).length
        : 0,
    [secondaryCatalog],
  );
  const secVolThreeCount = useMemo(
    () =>
      secondaryCatalog
        ? secondaryCatalog.chapters.filter((c) => c.volume === 3).flatMap((c) => c.lessons).length
        : 0,
    [secondaryCatalog],
  );
  const secRegularChapterCount = useMemo(
    () => (secondaryCatalog ? secondaryCatalog.chapters.filter((c) => c.volume !== 3).length : 0),
    [secondaryCatalog],
  );
  const secSpecialChapterCount = useMemo(
    () => (secondaryCatalog ? secondaryCatalog.chapters.filter((c) => c.volume === 3).length : 0),
    [secondaryCatalog],
  );

  const secVolumeTabs = useMemo(() => {
    const tabs: Array<{ value: number; label: string; hint: string }> = [
      { value: 1, label: 'Tập 1', hint: `${secVolOneCount} bài` },
      { value: 2, label: 'Tập 2', hint: `${secVolTwoCount} bài` },
    ];
    if (secVolThreeCount > 0) {
      tabs.push({
        value: 3,
        label: 'Chuyên đề',
        hint: `${secVolThreeCount} bài`,
      });
    }
    return tabs;
  }, [secVolOneCount, secVolTwoCount, secVolThreeCount]);

  const selectLevel = (nextLevel: EducationLevelId) => {
    const meta = EDUCATION_LEVELS.find((item) => item.id === nextLevel);
    setLevel(nextLevel);
    setGrade(meta?.grades[0] ?? 1);
    setVolume(1);
    setQuickChallengeOpen(false);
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
                Học trực tiếp toàn bộ chương trình Toán 1–12 sách Kết nối tri thức ngay trên
                TOAN1.COM: học cụ tương tác, đồ thị JSXGraph, 179 bộ đề trắc nghiệm động THCS và
                ngân hàng câu hỏi THPT.
              </p>
            </div>
            {isPrimary ? (
              <a className="home-text-link" href={progressRoute(grade)}>
                Xem tiến độ Toán {grade} <ArrowRight size={17} />
              </a>
            ) : isThcs ? (
              <a className="home-text-link" href="/hoc-toan/trac-nghiem-thcs/">
                Mở Ngân hàng Trắc nghiệm THCS <ArrowRight size={17} />
              </a>
            ) : (
              <a className="home-text-link" href="/giai-toan/">
                Mở Máy tính Super <ArrowRight size={17} />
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

          {/* Thanh tìm kiếm không dấu toàn cấp Lớp 1–12 */}
          <div className="home-primary-toolbar">
            <label className="home-global-search">
              <span>Tìm nhanh bài học Lớp 1–12 (không dấu hoặc có dấu)</span>
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Ví dụ: phan so, dinh li thales, dao ham, tich phan, menh de…"
              />
            </label>

            {isPrimary ? (
              <div className="home-quick-challenge-card">
                <div>
                  <strong>⚡ Thử thách nhanh 5 phút (Toán {grade})</strong>
                  <small>Làm ngẫu nhiên 5 câu để ôn tập và nhận ⭐ sao mỗi ngày.</small>
                </div>
                <button
                  type="button"
                  className="home-button small"
                  disabled={!catalog}
                  onClick={openQuickChallenge}
                >
                  {catalog ? 'Thử thách ngay' : 'Đang tải…'}
                </button>
              </div>
            ) : isThcs ? (
              <div className="home-quick-challenge-card">
                <div>
                  <strong>📝 Trắc nghiệm &amp; Công cụ Toán THCS</strong>
                  <small>179 bộ đề câu hỏi động + máy tính giải phương trình, hình học.</small>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <a className="home-button small" href="/hoc-toan/trac-nghiem-thcs/">
                    Trắc nghiệm
                  </a>
                  <a className="home-button small" href="/hoc-toan/cong-cu-thcs/">
                    Công cụ C2
                  </a>
                </div>
              </div>
            ) : (
              <div className="home-quick-challenge-card">
                <div>
                  <strong>🧮 Máy tính Super &amp; Đấu trường THPT</strong>
                  <small>Khảo sát hàm số, đạo hàm, tích phân, Oxyz và thi thử nhanh.</small>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <a className="home-button small" href="/giai-toan/">
                    Máy tính Super
                  </a>
                  <a className="home-button small" href={`/dau-truong-toan/lop-${grade}/`}>
                    Đấu trường
                  </a>
                </div>
              </div>
            )}
          </div>

          {globalSearch.trim() !== '' && (
            <section
              className="home-search-results"
              aria-label="Kết quả tìm kiếm toàn cấp Lớp 1–12"
            >
              <h3>Kết quả tìm kiếm ({globalSearchMatches.length} bài phù hợp)</h3>
              {globalSearchMatches.length === 0 ? (
                <p className="learn-muted">Không tìm thấy bài học nào khớp từ khóa.</p>
              ) : (
                <div className="home-search-grid">
                  {globalSearchMatches.map((item) => (
                    <a key={item.key} href={item.url} className="home-search-item">
                      <span className="home-search-grade">Lớp {item.grade}</span>
                      <strong>
                        {item.number > 0 ? `Bài ${item.number}. ${item.title}` : item.title}
                      </strong>
                      <small>{item.chapterTitle}</small>
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}

          {isPrimary ? (
            <>
              <div className="home-primary-cards" aria-label="Tổng quan 5 lớp Tiểu học">
                {primaryCardsStats.map((card) => (
                  <article
                    key={card.grade}
                    className={`home-primary-card grade-theme ${grade === card.grade ? 'is-active' : ''}`}
                    data-grade={card.grade}
                  >
                    <div className="home-primary-card__top">
                      <button
                        type="button"
                        className="home-primary-card__select"
                        onClick={() => {
                          setGrade(card.grade);
                          setVolume(1);
                          setQuickChallengeOpen(false);
                        }}
                      >
                        <strong>{card.title}</strong>
                        <span>
                          {card.doneCount}/{card.lessonTotal} bài
                        </span>
                      </button>
                      <span className="home-primary-card__badge">
                        ⭐ {progress.streak?.stars ?? progress.localSummary.stars}
                      </span>
                    </div>
                    <progress
                      max={Math.max(1, card.lessonTotal)}
                      value={card.doneCount}
                      aria-label={`Tiến độ ${card.title}`}
                    />
                    {card.nextLessonSlug && (
                      <a
                        className="home-primary-card__cta"
                        href={lessonPathForGrade(card.grade, card.nextLessonSlug)}
                      >
                        Học tiếp ngay →
                      </a>
                    )}
                  </article>
                ))}
              </div>

              {quickChallengeOpen && catalog && quickQuestions.length > 0 && (
                <section className="home-quick-challenge-panel">
                  <div className="learn-row" style={{ marginBottom: 8 }}>
                    <h3>⚡ Thử thách nhanh 5 phút — Toán {catalog.grade}</h3>
                    <button
                      type="button"
                      className="learn-text-link"
                      onClick={() => setQuickChallengeOpen(false)}
                    >
                      Đóng ✕
                    </button>
                  </div>
                  <LearningQuiz
                    catalog={catalog}
                    target={`lop-${catalog.grade}-quick`}
                    questions={quickQuestions}
                    mode="practice"
                    ageBand={
                      catalog.grade <= 2 ? 'early' : catalog.grade === 3 ? 'middle' : 'upper'
                    }
                    onComplete={() => {
                      awardLearningAction({
                        owner: progress.owner,
                        kind: 'practice',
                        target: `quick-challenge-lop-${catalog.grade}`,
                        grade: catalog.grade,
                      });
                    }}
                    onPracticeReward={() => {
                      awardLearningAction({
                        owner: progress.owner,
                        kind: 'practice',
                        target: `quick-challenge-lop-${catalog.grade}`,
                        grade: catalog.grade,
                      });
                    }}
                    disabled={false}
                    titleOverride={`Thử thách nhanh 5 phút (Toán ${catalog.grade})`}
                  />
                </section>
              )}
            </>
          ) : (
            <div
              className="home-primary-cards"
              aria-label={`Tổng quan các lớp ${currentLevelMeta.shortLabel}`}
            >
              {secondaryCardsStats.map((card) => (
                <article
                  key={card.grade}
                  className={`home-primary-card grade-theme ${grade === card.grade ? 'is-active' : ''}`}
                  data-grade={card.grade}
                >
                  <div className="home-primary-card__top">
                    <button
                      type="button"
                      className="home-primary-card__select"
                      onClick={() => {
                        setGrade(card.grade);
                        setVolume(1);
                      }}
                    >
                      <strong>{card.title}</strong>
                      <span>
                        {card.doneCount}/{card.lessonTotal} bài
                      </span>
                    </button>
                    <span className="home-primary-card__badge">KNTT</span>
                  </div>
                  <progress
                    max={Math.max(1, card.lessonTotal)}
                    value={card.doneCount}
                    aria-label={`Tiến độ ${card.title}`}
                  />
                  <a className="home-primary-card__cta" href={card.gradeUrl}>
                    Mở trang Toán {card.grade} →
                  </a>
                </article>
              ))}
            </div>
          )}

          <div className="home-volume-tabs home-grade-tabs" aria-label="Chọn lớp học">
            {currentLevelMeta.grades.map((g) => {
              const sec = !isPrimary
                ? secondaryGradeCatalogs.find((c) => c.grade === g)
                : undefined;
              const loc = isPrimary ? primaryGradeIndex.find((c) => c.grade === g) : undefined;
              const lessonTotal = sec
                ? sec.chapters.flatMap((c) => c.lessons).length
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
                    setQuickChallengeOpen(false);
                  }}
                >
                  Toán {g}
                  <span>{lessonTotal} bài</span>
                </button>
              );
            })}
          </div>

          {!isPrimary && secondaryCatalog ? (
            <div className="home-course grade-theme" data-grade={secondaryCatalog.grade}>
              <div className="home-course-heading">
                <div className="home-course-mark">
                  {secondaryCatalog.grade}
                  <small>TOÁN</small>
                </div>
                <div className="home-course-title">
                  <span className="home-pill">
                    {currentLevelMeta.shortLabel.toLocaleUpperCase('vi')} · KẾT NỐI TRI THỨC
                  </span>
                  <h3>
                    {secondaryCatalog.title} · {secondaryCatalog.textbook}
                  </h3>
                  <p>
                    Tập 1 &amp; Tập 2
                    {secSpecialChapterCount > 0 ? ` · ${secSpecialChapterCount} chuyên đề` : ''} ·{' '}
                    {secRegularChapterCount} chương · {secLessons.length} bài học
                    {isThcs
                      ? ' · Tích hợp mô phỏng tương tác & trắc nghiệm động'
                      : ' · Tích hợp đồ thị JSXGraph & trắc nghiệm động'}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <a href={secondaryCatalog.gradeUrl} className="home-button small">
                    Mở lộ trình Toán {secondaryCatalog.grade} <ArrowRight size={16} />
                  </a>
                  {isThcs && (
                    <a
                      href={`/hoc-toan/trac-nghiem-thcs/lop-${secondaryCatalog.grade}/`}
                      className="home-button small"
                    >
                      Trắc nghiệm Lớp {secondaryCatalog.grade}
                    </a>
                  )}
                </div>
              </div>

              <div className="home-volume-tabs" aria-label={secondaryCatalog.title}>
                {secVolumeTabs.map((item) => (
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
                  <Layers3 size={15} /> Học trực tiếp trên TOAN1.COM
                </span>
              </div>

              <div className="home-chapters">
                {secondaryCatalog.chapters.map((chapter) =>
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
                          <a key={lesson.url} href={lesson.url}>
                            <span>{String(lesson.number).padStart(2, '0')}</span>
                            <span>{lesson.title}</span>
                            <ArrowRight size={14} />
                          </a>
                        ))}
                      </div>
                      {chapter.reviewUrl && (
                        <a className="home-chapter-check" href={chapter.reviewUrl}>
                          {chapter.reviewTitle ?? 'Ôn tập chương'} <ArrowRight size={15} />
                        </a>
                      )}
                    </article>
                  ) : null,
                )}
              </div>

              {isThpt &&
                (secondaryCatalog.grade === 10 ||
                  secondaryCatalog.grade === 11 ||
                  secondaryCatalog.grade === 12) && (
                  <ThptBankPracticePanel grade={secondaryCatalog.grade} />
                )}
            </div>
          ) : (
            <div className="home-course grade-theme" data-grade={activeGradeIndex.grade}>
              <div className="home-course-heading">
                <div className="home-course-mark">
                  {activeGradeIndex.grade}
                  <small>TOÁN</small>
                </div>
                <div className="home-course-title">
                  <span className="home-pill">TIỂU HỌC · KẾT NỐI TRI THỨC</span>
                  <h3>Toán {activeGradeIndex.grade} · Kết nối tri thức</h3>
                  <p>
                    Tập 1 &amp; Tập 2 · {activeGradeIndex.chapters.length}{' '}
                    {chapterUnitLabel(activeGradeIndex.grade).toLocaleLowerCase('vi')} ·{' '}
                    {indexLessons.length} bài · {questionCount} câu tự luyện
                    {activeGradeIndex.periodicExamCount > 0
                      ? ` · ${activeGradeIndex.periodicExamCount} đề học kì`
                      : ''}
                  </p>
                </div>
                <a href={gradeRoute(activeGradeIndex.grade)} className="home-button small">
                  Mở lộ trình <ArrowRight size={17} />
                </a>
              </div>

              {hasStarted && nextLesson && (
                <div className="home-resume">
                  <div>
                    <CheckCircle2 size={18} />
                    <span>
                      Đã hoàn thành {completed}/{indexLessons.length} bài · Tiếp theo:{' '}
                      {learningTitle(nextLesson)}
                    </span>
                  </div>
                  <a href={lessonPathForGrade(activeGradeIndex.grade, nextLesson.slug)}>
                    Tiếp tục học →
                  </a>
                </div>
              )}

              <div className="home-volume-tabs" aria-label={`Toán ${activeGradeIndex.grade}`}>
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
                        : `Bài ${volumeOneCount + 1}–${indexLessons.length}`}
                    </span>
                  </button>
                ))}
                <span className="home-course-hint">
                  <Layers3 size={15} /> Học theo thứ tự của sách
                </span>
              </div>

              <div className="home-chapters">
                {activeGradeIndex.chapters.map((chapter, index) =>
                  chapter.volume === volume ? (
                    <article className="home-chapter" key={chapter.slug}>
                      <div className="home-chapter-top">
                        <span>
                          {chapterUnitLabel(activeGradeIndex.grade).toLocaleUpperCase('vi')}{' '}
                          {index + 1}
                        </span>
                        <span>{chapter.lessons.length} bài</span>
                      </div>
                      <h4>{chapter.title}</h4>
                      <div className="home-chapter-lessons">
                        {chapter.lessons.map((lesson) => (
                          <a
                            key={lesson.slug}
                            href={lessonPathForGrade(activeGradeIndex.grade, lesson.slug)}
                          >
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
                      <a
                        className="home-chapter-check"
                        href={lessonPathForGrade(activeGradeIndex.grade, `chuong-${chapter.slug}`)}
                      >
                        {chapterReviewLabel(activeGradeIndex.grade)} <ArrowRight size={15} />
                      </a>
                    </article>
                  ) : null,
                )}
              </div>

              {gradePeriodicExams.length > 0 && (
                <section
                  className="home-periodic"
                  id="de-dinh-ki"
                  aria-label={`Đề ôn thi học kì Toán ${activeGradeIndex.grade}`}
                >
                  <div className="home-periodic-head">
                    <div>
                      <span className="home-pill">
                        📘 ĐỀ KIỂM TRA HỌC KÌ · TOÁN {activeGradeIndex.grade}
                      </span>
                      <h4>
                        {gradePeriodicExams.length} Đề Ôn Định Kì Toán {activeGradeIndex.grade}
                      </h4>
                      <p>
                        Đủ 4 kì (Giữa HK1, Cuối HK1, Giữa HK2, Cuối năm) bám sát SGK Kết nối tri
                        thức · Chấm điểm ngay và xem lời giải chi tiết.
                      </p>
                    </div>
                    <a
                      href={`${gradeRoute(activeGradeIndex.grade)}#de-dinh-ki`}
                      className="home-text-link"
                    >
                      Xem trang Toán {activeGradeIndex.grade} <ArrowRight size={15} />
                    </a>
                  </div>

                  <div className="home-periodic-grid">
                    {gradePeriodicExams.map((exam) => (
                      <article key={exam.slug} className="home-periodic-card" data-term={exam.term}>
                        <div className="home-periodic-card__top">
                          <span className="home-periodic-term">{exam.termLabel}</span>
                          <span className="home-periodic-meta">
                            <Clock3 size={13} /> {exam.duration} phút · {exam.questions.length} câu
                          </span>
                        </div>
                        <h5>{exam.title}</h5>
                        <p>{exam.scope}</p>
                        <a href={periodicExamRunnerUrl(exam.slug)} className="home-periodic-btn">
                          Vào làm bài <ArrowRight size={15} />
                        </a>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
