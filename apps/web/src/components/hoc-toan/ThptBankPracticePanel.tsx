import { useEffect, useMemo, useState } from 'react';
import type { ExamDifficulty, ExamQuestion } from '@toan1/shared';
import { Play, RefreshCw } from 'lucide-react';
import {
  fetchQuizBankChapters,
  fetchQuizBankHierarchy,
  fetchQuizBankLessons,
  fetchQuizBankQuestionsByGrade,
  fetchQuizBankSubjects,
  type QuizBankHierarchyChapter,
  type QuizBankLesson,
} from '../../lib/exam/quizbankApi';
import ExamMathContent from '../exam/ExamMathContent';

interface ThptBankPracticePanelProps {
  grade: 10 | 11 | 12;
  chapterLabel?: string;
  lessonTitle?: string;
}

const ROMAN_MAP: Record<string, number> = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
  xi: 11,
  xii: 12,
};

function normalizeVi(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function extractNumberAfterKeyword(raw: string, keywordRegex: RegExp): number | null {
  const norm = normalizeVi(raw);
  const match = keywordRegex.exec(norm);
  if (!match?.[1]) return null;
  const token = match[1];
  if (/^\d+$/.test(token)) return Number.parseInt(token, 10);
  return ROMAN_MAP[token] ?? null;
}

function extractChapterNumber(raw: string): number | null {
  return extractNumberAfterKeyword(raw, /\bchuong\s+([ivx]+|\d+)\b/);
}

function extractLessonNumber(raw: string): number | null {
  return extractNumberAfterKeyword(raw, /\bbai\s+(\d+)\b/);
}

function isReviewLesson(raw: string): boolean {
  const norm = normalizeVi(raw);
  return /\bon\s*(?:tap\s*)?chuong\b/.test(norm) || /\bbai\s*tap\s*cuoi\s*chuong\b/.test(norm);
}

const STOP_WORDS = new Set([
  'va',
  'cua',
  'cac',
  'cho',
  'voi',
  'trong',
  'bai',
  'chuong',
  'toan',
  'ham',
  'so',
  'tap',
  'on',
]);

function tokenize(raw: string): Set<string> {
  return new Set(
    normalizeVi(raw)
      .split(/\s+/)
      .filter((t) => t.length >= 2 && !STOP_WORDS.has(t)),
  );
}

function overlapScore(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let hits = 0;
  for (const token of setA) {
    if (setB.has(token)) hits += 1;
  }
  return hits / Math.max(setA.size, setB.size);
}

function findBestChapter(
  chapters: readonly QuizBankHierarchyChapter[],
  chapterLabel?: string,
  lessonTitle?: string,
): QuizBankHierarchyChapter | null {
  if (chapters.length === 0) return null;
  const query = chapterLabel?.trim() || lessonTitle?.trim() || '';
  if (!query) return null;

  const targetNum = extractChapterNumber(query);
  let best: QuizBankHierarchyChapter | null = null;
  let bestScore = 0;

  for (const ch of chapters) {
    let score = overlapScore(query, ch.name) * 10;
    const chNum = extractChapterNumber(ch.name);
    if (targetNum !== null && chNum === targetNum) {
      score += 20;
    }
    if (score > bestScore) {
      bestScore = score;
      best = ch;
    }
  }

  return bestScore >= 2 ? best : null;
}

function findBestLesson(
  lessons: readonly QuizBankLesson[],
  lessonTitle?: string,
): QuizBankLesson | null {
  if (lessons.length === 0 || !lessonTitle?.trim() || isReviewLesson(lessonTitle)) return null;

  const targetNum = extractLessonNumber(lessonTitle);
  const normTitle = normalizeVi(lessonTitle);
  let best: QuizBankLesson | null = null;
  let bestScore = 0;

  for (const lesson of lessons) {
    const normName = normalizeVi(lesson.name);
    let score = overlapScore(lessonTitle, lesson.name) * 12;
    const lessonNum = extractLessonNumber(lesson.name);

    if (targetNum !== null && lessonNum === targetNum) {
      score += 20;
    }
    if (normName === normTitle) {
      score += 30;
    } else if (normName.includes(normTitle) || normTitle.includes(normName)) {
      score += 8;
    }

    if (score > bestScore) {
      bestScore = score;
      best = lesson;
    }
  }

  return bestScore >= 4 ? best : null;
}

export function ThptBankPracticePanel({
  grade,
  chapterLabel,
  lessonTitle,
}: ThptBankPracticePanelProps) {
  const [chapters, setChapters] = useState<QuizBankHierarchyChapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<number>(0);
  const [selectedLessonId, setSelectedLessonId] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<'all' | ExamDifficulty>('all');
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedChapterId(0);
    setSelectedLessonId(0);
    setQuestions([]);
    setAnswers({});
    setError('');
    let active = true;

    const loadHierarchy = async (): Promise<QuizBankHierarchyChapter[]> => {
      try {
        const hierarchy = await fetchQuizBankHierarchy();
        const match = hierarchy.find(
          (s) => s.grade === grade || new RegExp(`toán\\s*${grade}\\b`, 'i').test(s.name),
        );
        if (match?.chapters?.length) {
          return match.chapters;
        }
      } catch {
        // Fallback to chapter/lesson endpoints below
      }

      const subjects = await fetchQuizBankSubjects();
      const match = subjects.find(
        (s) => s.grade === grade || new RegExp(`toán\\s*${grade}\\b`, 'i').test(s.name),
      );
      if (!match) return [];
      const chList = await fetchQuizBankChapters(match.id);
      const withLessons = await Promise.all(
        chList.map(async (ch) => {
          const ls = await fetchQuizBankLessons(ch.id).catch(() => []);
          return {
            ...ch,
            lessons: ls.map((l) => ({ ...l, question_types: [] })),
          };
        }),
      );
      return withLessons;
    };

    void loadHierarchy()
      .then((list) => {
        if (!active) return;
        setChapters(list);

        const matchedChapter = findBestChapter(list, chapterLabel, lessonTitle);
        if (matchedChapter) {
          setSelectedChapterId(matchedChapter.id);
          const matchedLesson = findBestLesson(matchedChapter.lessons, lessonTitle);
          if (matchedLesson) {
            setSelectedLessonId(matchedLesson.id);
          }
          return;
        }

        // If chapter wasn't matched directly, try matching lesson across all chapters of the grade
        if (lessonTitle && !isReviewLesson(lessonTitle)) {
          const allLessons: Array<{ chapterId: number; lesson: QuizBankLesson }> = [];
          for (const ch of list) {
            for (const l of ch.lessons) {
              allLessons.push({ chapterId: ch.id, lesson: l });
            }
          }
          const bestLesson = findBestLesson(
            allLessons.map((x) => x.lesson),
            lessonTitle,
          );
          if (bestLesson) {
            setSelectedChapterId(bestLesson.chapter_id);
            setSelectedLessonId(bestLesson.id);
          }
        }
      })
      .catch(() => {
        if (active) setChapters([]);
      });

    return () => {
      active = false;
    };
  }, [grade, chapterLabel, lessonTitle]);

  const currentChapter = useMemo(
    () => chapters.find((ch) => ch.id === selectedChapterId) ?? null,
    [chapters, selectedChapterId],
  );
  const availableLessons = currentChapter?.lessons ?? [];
  const currentLesson = useMemo(
    () => availableLessons.find((l) => l.id === selectedLessonId) ?? null,
    [availableLessons, selectedLessonId],
  );

  const loadPracticeSet = async () => {
    setLoading(true);
    setError('');
    setAnswers({});
    try {
      const res = await fetchQuizBankQuestionsByGrade(grade, {
        chapterId: selectedChapterId || undefined,
        lessonId: selectedLessonId || undefined,
        difficulty: difficulty !== 'all' ? difficulty : undefined,
        onlyMcq: true,
        count: 10,
      });
      if (res.questions.length === 0) {
        setError('Chưa tìm thấy câu hỏi trắc nghiệm phù hợp cho bài/mục này.');
        setQuestions([]);
      } else {
        setQuestions(res.questions);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không tải được câu hỏi từ Ngân hàng D1.',
      );
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => {
    const picked = answers[q.id];
    if (!picked) return false;
    return picked.toUpperCase() === (q.correct_option ?? 'A').trim().toUpperCase();
  }).length;

  return (
    <section
      className="thpt-d1-panel"
      aria-label={`Luyện tập nhanh Toán ${grade} từ Ngân hàng`}
    >
      <div className="thpt-d1-head">
        <div>
          <div className="thpt-d1-badge-row">
            <span className="thpt-d1-badge">☁️ NGÂN HÀNG CÂU HỎI D1</span>
            {(currentLesson || currentChapter) && (
              <span className="thpt-d1-match-chip">
                🎯 {currentLesson ? currentLesson.name : currentChapter?.name}
              </span>
            )}
          </div>
          <h3 className="thpt-d1-title">
            Luyện tập nhanh{' '}
            {currentLesson
              ? currentLesson.name
              : lessonTitle
                ? lessonTitle
                : `Toán ${grade}`}{' '}
            (Trắc nghiệm &amp; Lời giải chi tiết)
          </h3>
        </div>
      </div>

      <div className="thpt-d1-controls">
        <select
          className="thpt-d1-select"
          aria-label="Chọn chương luyện tập"
          value={selectedChapterId}
          onChange={(e) => {
            setSelectedChapterId(Number(e.target.value));
            setSelectedLessonId(0);
          }}
        >
          <option value={0}>Tất cả chương Toán {grade}</option>
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.name}
            </option>
          ))}
        </select>

        {availableLessons.length > 0 && (
          <select
            className="thpt-d1-select"
            aria-label="Chọn bài học luyện tập"
            value={selectedLessonId}
            onChange={(e) => setSelectedLessonId(Number(e.target.value))}
          >
            <option value={0}>Tất cả bài trong chương</option>
            {availableLessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.name}
              </option>
            ))}
          </select>
        )}

        <select
          className="thpt-d1-select thpt-d1-select--compact"
          aria-label="Chọn mức độ"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as 'all' | ExamDifficulty)}
        >
          <option value="all">Tất cả mức độ</option>
          <option value="easy">Dễ</option>
          <option value="medium">Trung bình</option>
          <option value="hard">Khó</option>
        </select>

        <button
          type="button"
          className="thpt-d1-btn-primary"
          disabled={loading}
          onClick={() => void loadPracticeSet()}
        >
          {questions.length > 0 ? <RefreshCw size={15} /> : <Play size={15} />}
          {loading
            ? 'Đang tải...'
            : questions.length > 0
              ? 'Làm bộ 10 câu khác'
              : 'Luyện 10 câu từ Ngân hàng'}
        </button>
      </div>

      {error && <div className="thpt-d1-error">{error}</div>}

      {questions.length > 0 && (
        <div className="thpt-d1-list">
          <div className="thpt-d1-scorebar">
            Đã trả lời: {answeredCount}/{questions.length} · Số câu đúng: {correctCount}/
            {questions.length}
          </div>

          {questions.map((q, idx) => {
            const picked = answers[q.id];
            const correctLetter = (q.correct_option ?? 'A').trim().toUpperCase();
            const opts = [
              { key: 'A', val: q.option_a ?? '' },
              { key: 'B', val: q.option_b ?? '' },
              { key: 'C', val: q.option_c ?? '' },
              { key: 'D', val: q.option_d ?? '' },
            ];

            return (
              <div key={q.id} className="thpt-d1-card">
                <div className="thpt-d1-question">
                  <span className="thpt-d1-qnum">Câu {idx + 1}:</span>
                  <ExamMathContent content={q.question} inline />
                </div>

                <div className="thpt-d1-options">
                  {opts.map((opt) => {
                    const isPicked = picked === opt.key;
                    const isCorrect = opt.key === correctLetter;
                    const stateClass = picked
                      ? isCorrect
                        ? ' is-correct'
                        : isPicked
                          ? ' is-wrong'
                          : ' is-dimmed'
                      : '';

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={Boolean(picked)}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.key }))}
                        className={`thpt-d1-option${stateClass}`}
                      >
                        <span className="thpt-d1-option-key">{opt.key}</span>
                        <span className="thpt-d1-option-body">
                          <ExamMathContent content={opt.val} inline />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {picked && (
                  <div className="thpt-d1-explain">
                    <strong>
                      {picked === correctLetter
                        ? '✅ Chính xác!'
                        : `❌ Chưa đúng. Đáp án ${correctLetter}.`}
                    </strong>
                    {q.explanation && (
                      <div className="thpt-d1-explain-body">
                        <ExamMathContent content={q.explanation} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
