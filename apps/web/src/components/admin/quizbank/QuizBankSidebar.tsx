import { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, Database, Layers } from 'lucide-react';
import {
  fetchQuizBankChapters,
  fetchQuizBankLessons,
  fetchQuizBankQuestionTypes,
  fetchQuizBankSubjects,
  type QuizBankChapter,
  type QuizBankLesson,
  type QuizBankQuestionType,
  type QuizBankSearchScope,
  type QuizBankSubject,
} from '../../../lib/exam/quizbankApi';

interface SidebarSubjectNode extends QuizBankSubject {
  chapters: Array<
    QuizBankChapter & {
      lessons: Array<
        QuizBankLesson & {
          questionTypes: QuizBankQuestionType[];
        }
      >;
    }
  >;
}

interface QuizBankSidebarProps {
  activePath: string;
  onSelectScope: (scope: QuizBankSearchScope, path: string, name: string) => void;
  onSelectQuestionType: (
    questionTypeId: number,
    path: string,
    name: string,
    subjectName: string,
  ) => void;
}

export function QuizBankSidebar({
  activePath,
  onSelectScope,
  onSelectQuestionType,
}: QuizBankSidebarProps) {
  const [subjects, setSubjects] = useState<SidebarSubjectNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openSubjects, setOpenSubjects] = useState<number[]>([]);
  const [openChapters, setOpenChapters] = useState<string[]>([]);
  const [openLessons, setOpenLessons] = useState<string[]>([]);

  const loadChaptersForSubject = async (subjectId: number) => {
    try {
      const chapters = await fetchQuizBankChapters(subjectId);
      setSubjects((prev) =>
        prev.map((s) =>
          s.id === subjectId
            ? {
                ...s,
                chapters: chapters.map((ch) => ({ ...ch, lessons: [] })),
              }
            : s,
        ),
      );
    } catch {
      /* ignore transient child load error */
    }
  };

  const loadInitial = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchQuizBankSubjects();
      const initialNodes: SidebarSubjectNode[] = list.map((s) => ({ ...s, chapters: [] }));
      setSubjects(initialNodes);
      const first = list[0];
      if (first) {
        setOpenSubjects([first.id]);
        await loadChaptersForSubject(first.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được cây thư mục Ngân hàng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInitial();
  }, []);

  const toggleSubject = async (subject: SidebarSubjectNode) => {
    const isOpening = !openSubjects.includes(subject.id);
    setOpenSubjects((prev) =>
      prev.includes(subject.id) ? prev.filter((id) => id !== subject.id) : [...prev, subject.id],
    );
    if (isOpening && subject.chapters.length === 0) {
      await loadChaptersForSubject(subject.id);
    }
  };

  const toggleChapter = async (
    chapterKey: string,
    subjectId: number,
    chapterId: number,
    hasLessons: boolean,
  ) => {
    const isOpening = !openChapters.includes(chapterKey);
    setOpenChapters((prev) =>
      prev.includes(chapterKey) ? prev.filter((k) => k !== chapterKey) : [...prev, chapterKey],
    );
    if (isOpening && !hasLessons) {
      try {
        const lessons = await fetchQuizBankLessons(chapterId);
        setSubjects((prev) =>
          prev.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  chapters: s.chapters.map((ch) =>
                    ch.id === chapterId
                      ? { ...ch, lessons: lessons.map((l) => ({ ...l, questionTypes: [] })) }
                      : ch,
                  ),
                }
              : s,
          ),
        );
      } catch {
        /* ignore */
      }
    }
  };

  const toggleLesson = async (
    lessonKey: string,
    subjectId: number,
    chapterId: number,
    lessonId: number,
    hasTypes: boolean,
  ) => {
    const isOpening = !openLessons.includes(lessonKey);
    setOpenLessons((prev) =>
      prev.includes(lessonKey) ? prev.filter((k) => k !== lessonKey) : [...prev, lessonKey],
    );
    if (isOpening && !hasTypes) {
      try {
        const questionTypes = await fetchQuizBankQuestionTypes(lessonId);
        setSubjects((prev) =>
          prev.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  chapters: s.chapters.map((ch) =>
                    ch.id === chapterId
                      ? {
                          ...ch,
                          lessons: ch.lessons.map((l) =>
                            l.id === lessonId ? { ...l, questionTypes } : l,
                          ),
                        }
                      : ch,
                  ),
                }
              : s,
          ),
        );
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <div className="qb-sidebar-inner">
      <div className="qb-sidebar-head">
        <h2>
          <BookOpen size={18} /> Ngân hàng câu hỏi
        </h2>
        <span className="qb-sidebar-pill">api.hoc.io.vn · MySQL</span>
      </div>

      <button
        type="button"
        className={`qb-tree-all-btn ${activePath === '' ? 'is-active' : ''}`}
        onClick={() => onSelectScope({}, '', 'Tất cả câu hỏi')}
      >
        <Database size={16} />
        <span>Tất cả câu hỏi</span>
      </button>

      {loading ? (
        <div style={{ padding: '0.75rem', fontSize: '0.84rem', color: '#64748b' }}>
          Đang tải cây chuyên đề từ api.hoc.io.vn...
        </div>
      ) : error ? (
        <div style={{ padding: '0.65rem' }}>
          <p style={{ margin: '0 0 0.5rem', fontSize: '0.82rem', color: '#b91c1c' }}>{error}</p>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => void loadInitial()}
          >
            Thử lại
          </button>
        </div>
      ) : subjects.length === 0 ? (
        <div style={{ padding: '0.75rem', fontSize: '0.84rem', color: '#64748b' }}>
          Chưa có môn học nào.
        </div>
      ) : (
        <div>
          {subjects.map((subject) => {
            const subjectOpen = openSubjects.includes(subject.id);
            const subjectPath = `s-${subject.id}`;
            return (
              <div key={subject.id} style={{ marginBottom: '0.25rem' }}>
                <button
                  type="button"
                  className={`qb-tree-subject-btn ${activePath === subjectPath ? 'is-active' : ''}`}
                  onClick={() => {
                    onSelectScope({ subject_id: subject.id }, subjectPath, subject.name);
                    void toggleSubject(subject);
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Layers size={15} />
                    <span>{subject.name}</span>
                  </span>
                  <ChevronDown
                    size={15}
                    style={{
                      transform: subjectOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.15s',
                      flexShrink: 0,
                    }}
                  />
                </button>

                {subjectOpen && (
                  <div className="qb-tree-children">
                    {subject.chapters.map((chapter) => {
                      const chapterKey = `${subject.id}-${chapter.id}`;
                      const chapterOpen = openChapters.includes(chapterKey);
                      const chapterPath = `c-${chapter.id}`;
                      return (
                        <div key={chapter.id}>
                          <button
                            type="button"
                            className={`qb-tree-chapter-btn ${
                              activePath === chapterPath ? 'is-active' : ''
                            }`}
                            onClick={() => {
                              onSelectScope(
                                { subject_id: subject.id, chapter_id: chapter.id },
                                chapterPath,
                                `${subject.name} › ${chapter.name}`,
                              );
                              void toggleChapter(
                                chapterKey,
                                subject.id,
                                chapter.id,
                                chapter.lessons.length > 0,
                              );
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <span className="qb-dot qb-dot--chapter" />
                              <span>{chapter.name}</span>
                            </span>
                            <ChevronDown
                              size={13}
                              style={{
                                transform: chapterOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.15s',
                                flexShrink: 0,
                              }}
                            />
                          </button>

                          {chapterOpen && (
                            <div className="qb-tree-children">
                              {chapter.lessons.map((lesson) => {
                                const lessonKey = `${chapterKey}-${lesson.id}`;
                                const lessonOpen = openLessons.includes(lessonKey);
                                const lessonPath = `l-${lesson.id}`;
                                return (
                                  <div key={lesson.id}>
                                    <button
                                      type="button"
                                      className={`qb-tree-lesson-btn ${
                                        activePath === lessonPath ? 'is-active' : ''
                                      }`}
                                      onClick={() => {
                                        onSelectScope(
                                          {
                                            subject_id: subject.id,
                                            chapter_id: chapter.id,
                                            lesson_id: lesson.id,
                                          },
                                          lessonPath,
                                          `${subject.name} › ${chapter.name} › ${lesson.name}`,
                                        );
                                        void toggleLesson(
                                          lessonKey,
                                          subject.id,
                                          chapter.id,
                                          lesson.id,
                                          lesson.questionTypes.length > 0,
                                        );
                                      }}
                                    >
                                      <span
                                        style={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '0.4rem',
                                        }}
                                      >
                                        <span className="qb-dot qb-dot--lesson" />
                                        <span>{lesson.name}</span>
                                      </span>
                                      <ChevronDown
                                        size={12}
                                        style={{
                                          transform: lessonOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                          transition: 'transform 0.15s',
                                          flexShrink: 0,
                                        }}
                                      />
                                    </button>

                                    {lessonOpen && (
                                      <div className="qb-tree-children">
                                        {lesson.questionTypes.map((qt) => {
                                          const qtPath = `qt-${qt.id}`;
                                          const diff =
                                            qt.difficulty_level || qt.difficulty || 'medium';
                                          return (
                                            <button
                                              key={qt.id}
                                              type="button"
                                              className={`qb-tree-type-btn ${
                                                activePath === qtPath ? 'is-active' : ''
                                              }`}
                                              onClick={() =>
                                                onSelectQuestionType(
                                                  qt.id,
                                                  qtPath,
                                                  `${subject.name} › ${chapter.name} › ${lesson.name} › ${qt.name}`,
                                                  subject.name,
                                                )
                                              }
                                            >
                                              <span
                                                className={`qb-dot ${
                                                  diff === 'easy'
                                                    ? 'qb-dot--easy'
                                                    : diff === 'hard'
                                                      ? 'qb-dot--hard'
                                                      : 'qb-dot--medium'
                                                }`}
                                              />
                                              <span>{qt.name}</span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
