import { useEffect, useMemo, useState } from 'react';
import type { BankQuestionRecord, BankScope } from '@toan1/shared';
import { BookOpen, ChevronDown, Database, Layers } from 'lucide-react';
import { buildD1SidebarTree, type D1BankScope } from '../../../lib/exam/d1BankImport';

interface D1QuizBankSidebarProps {
  items: readonly BankQuestionRecord[];
  loading: boolean;
  activePath: string;
  bankScope?: BankScope;
  canManage?: boolean;
  onSelectScope: (scope: D1BankScope, path: string, name: string, gradeName: string) => void;
}

export function D1QuizBankSidebar({
  items,
  loading,
  activePath,
  bankScope = 'd1',
  canManage = true,
  onSelectScope,
}: D1QuizBankSidebarProps) {
  const isTeacherBank = bankScope === 'teacher';
  const bankLabel = isTeacherBank ? 'Ngân hàng GV' : 'Ngân hàng D1';
  const allLabel = isTeacherBank ? 'Tất cả câu hỏi GV' : 'Tất cả câu hỏi D1';
  const tree = useMemo(() => buildD1SidebarTree(items), [items]);
  const [openGrades, setOpenGrades] = useState<string[]>([]);
  const [openChapters, setOpenChapters] = useState<string[]>([]);
  const [openLessons, setOpenLessons] = useState<string[]>([]);

  useEffect(() => {
    const first = tree[0];
    if (first && openGrades.length === 0) {
      setOpenGrades([first.path]);
    }
  }, [tree, openGrades.length]);

  const toggleKey = (setter: React.Dispatch<React.SetStateAction<string[]>>, key: string) => {
    setter((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  return (
    <div className="qb-sidebar-inner">
      <div className="qb-sidebar-head">
        <h2>
          <BookOpen size={18} /> {bankLabel}
        </h2>
        <span className="qb-sidebar-pill">
          {isTeacherBank ? 'Ngân hàng GV · Riêng tư' : 'Cloudflare D1 · Toán 1–12'}
        </span>
      </div>

      <button
        type="button"
        className={`qb-tree-all-btn ${activePath === '' ? 'is-active' : ''}`}
        onClick={() => onSelectScope({}, '', allLabel, '')}
      >
        <Database size={16} />
        <span>Tất cả câu hỏi ({items.length})</span>
      </button>

      {loading ? (
        <div style={{ padding: '0.75rem', fontSize: '0.84rem', color: '#64748b' }}>
          Đang tải cây chuyên đề từ {bankLabel}...
        </div>
      ) : tree.length === 0 ? (
        <div style={{ padding: '0.75rem', fontSize: '0.84rem', color: '#64748b' }}>
          {canManage ? (
            <>
              Chưa có câu hỏi trong {bankLabel}. Bấm <strong>+ Thêm câu hỏi</strong> hoặc{' '}
              <strong>Import JSON</strong> để nạp câu hỏi.
            </>
          ) : (
            <>Chưa có câu hỏi nào trong {bankLabel}.</>
          )}
        </div>
      ) : (
        <div>
          {tree.map((grade) => {
            const gradeOpen = openGrades.includes(grade.path);
            return (
              <div key={grade.path} style={{ marginBottom: '0.25rem' }}>
                <button
                  type="button"
                  className={`qb-tree-subject-btn ${activePath === grade.path ? 'is-active' : ''}`}
                  onClick={() => {
                    onSelectScope(grade.scope, grade.path, grade.name, grade.name);
                    toggleKey(setOpenGrades, grade.path);
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Layers size={15} />
                    <span>
                      {grade.name} ({grade.count})
                    </span>
                  </span>
                  <ChevronDown
                    size={15}
                    style={{
                      transform: gradeOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.15s',
                      flexShrink: 0,
                    }}
                  />
                </button>

                {gradeOpen && (
                  <div className="qb-tree-children">
                    {grade.chapters.map((chapter) => {
                      const chapterOpen = openChapters.includes(chapter.path);
                      return (
                        <div key={chapter.path}>
                          <button
                            type="button"
                            className={`qb-tree-chapter-btn ${
                              activePath === chapter.path ? 'is-active' : ''
                            }`}
                            onClick={() => {
                              onSelectScope(
                                chapter.scope,
                                chapter.path,
                                `${grade.name} › ${chapter.name}`,
                                grade.name,
                              );
                              toggleKey(setOpenChapters, chapter.path);
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <span className="qb-dot qb-dot--chapter" />
                              <span>
                                {chapter.name} ({chapter.count})
                              </span>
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
                                const lessonOpen = openLessons.includes(lesson.path);
                                const hasQTypes = lesson.questionTypes.length > 0;
                                return (
                                  <div key={lesson.path}>
                                    <button
                                      type="button"
                                      className={`qb-tree-lesson-btn ${
                                        activePath === lesson.path ? 'is-active' : ''
                                      }`}
                                      onClick={() => {
                                        onSelectScope(
                                          lesson.scope,
                                          lesson.path,
                                          `${grade.name} › ${chapter.name} › ${lesson.name}`,
                                          grade.name,
                                        );
                                        if (hasQTypes) {
                                          toggleKey(setOpenLessons, lesson.path);
                                        }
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
                                        <span>
                                          {lesson.name} ({lesson.count})
                                        </span>
                                      </span>
                                      {hasQTypes && (
                                        <ChevronDown
                                          size={12}
                                          style={{
                                            transform: lessonOpen
                                              ? 'rotate(180deg)'
                                              : 'rotate(0deg)',
                                            transition: 'transform 0.15s',
                                            flexShrink: 0,
                                          }}
                                        />
                                      )}
                                    </button>

                                    {lessonOpen && hasQTypes && (
                                      <div className="qb-tree-children">
                                        {lesson.questionTypes.map((qt) => (
                                          <button
                                            key={qt.path}
                                            type="button"
                                            className={`qb-tree-type-btn ${
                                              activePath === qt.path ? 'is-active' : ''
                                            }`}
                                            onClick={() =>
                                              onSelectScope(
                                                qt.scope,
                                                qt.path,
                                                `${grade.name} › ${chapter.name} › ${lesson.name} › ${qt.name}`,
                                                grade.name,
                                              )
                                            }
                                          >
                                            <span className="qb-dot qb-dot--medium" />
                                            <span>
                                              {qt.name} ({qt.count})
                                            </span>
                                          </button>
                                        ))}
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
