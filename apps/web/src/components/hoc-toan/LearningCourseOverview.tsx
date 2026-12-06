import { useMemo, useState } from 'react';
import {
  getLearningCatalog,
  getLessonQuizQuestions,
  gradeRoute,
  learningCatalogs,
  learningTitle,
  lessonPath,
  progressRoute,
  summarizeLearning,
  type LearningSummary,
} from '../../lib/hoc-toan/service';
import { useLearningProgress } from '../../lib/hoc-toan/useLearningProgress';
import { ArrowRight, CheckCircle2, Layers3 } from './LearningIcons';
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
  const [grade, setGrade] = useState(12);
  const [volume, setVolume] = useState(1);
  const progress = useLearningProgress();

  const catalog = getLearningCatalog(grade) ?? learningCatalogs[0]!;
  const learningLessons = useMemo(
    () => catalog.chapters.flatMap((c) => c.lessons),
    [catalog],
  );
  const volumeOneCount = catalog.chapters
    .filter((c) => c.volume === 1)
    .flatMap((c) => c.lessons).length;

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

  return (
    <div className="learn-shell math-home">
      <section className="home-section" id="hoc-toan">
        <div className="home-container">
          <div className="home-section-heading">
            <div>
              <span className="home-eyebrow">HỌC TỪ GỐC, VỮNG TỪNG BÀI</span>
              <h1>Học Toán THPT</h1>
              <p>Mở bài học, xem ví dụ và tự kiểm tra ngay sau khi học.</p>
            </div>
            <a className="home-text-link" href={progressRoute(grade)}>
              Xem tiến độ <ArrowRight size={17} />
            </a>
          </div>

          <div className="home-volume-tabs home-grade-tabs" aria-label="Chọn lớp học">
            {learningCatalogs.map((course) => (
              <button
                key={course.grade}
                type="button"
                aria-pressed={grade === course.grade}
                data-grade={course.grade}
                className={grade === course.grade ? 'active' : ''}
                onClick={() => {
                  setGrade(course.grade);
                  setVolume(1);
                }}
              >
                Toán {course.grade}
                <span>{course.chapters.flatMap((c) => c.lessons).length} bài</span>
              </button>
            ))}
          </div>

          <div className="home-course grade-theme" data-grade={grade}>
            <div className="home-course-heading">
              <div className="home-course-mark">
                {grade}
                <small>TOÁN</small>
              </div>
              <div className="home-course-title">
                <span className="home-pill">ĐANG MỞ BÀI HỌC</span>
                <h3>Toán {grade} · Kết nối tri thức</h3>
                <p>
                  Tập 1 &amp; Tập 2 · {catalog.chapters.length} chương · {learningLessons.length}{' '}
                  bài · {questionCount} câu tự luyện
                </p>
              </div>
              <a href={gradeRoute(grade)} className="home-button small">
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

            <div className="home-volume-tabs" aria-label={`Toán ${grade}`}>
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
                      <span>CHƯƠNG {index + 1}</span>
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
                        Bài tập cuối chương <ArrowRight size={15} />
                      </a>
                    )}
                  </article>
                ) : null,
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
