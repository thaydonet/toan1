import { useMemo, useState } from 'react';
import { BookOpen, Clock3, ListChecks, Play, Search } from 'lucide-react';
import {
  listAllPeriodicExams,
  periodicExamRunnerUrl,
} from '../../lib/hoc-toan/periodic-exams';

interface PrimaryPeriodicExamListProps {
  initialGrade?: number | null;
}

function normalizeSearchText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi');
}

export function PrimaryPeriodicExamList({ initialGrade = null }: PrimaryPeriodicExamListProps) {
  const allExams = useMemo(() => listAllPeriodicExams(), []);
  const [gradeFilter, setGradeFilter] = useState<number>(
    initialGrade && initialGrade >= 1 && initialGrade <= 5 ? initialGrade : 0,
  );
  const [search, setSearch] = useState('');

  const filteredExams = useMemo(() => {
    const query = normalizeSearchText(search.trim());
    return allExams.filter((exam) => {
      if (gradeFilter > 0 && exam.grade !== gradeFilter) return false;
      if (!query) return true;
      const haystack = normalizeSearchText(
        `${exam.fullTitle} ${exam.termLabel} ${exam.scope} Lớp ${exam.grade}`,
      );
      return haystack.includes(query);
    });
  }, [allExams, gradeFilter, search]);

  return (
    <section className="thi-exams-shell">
      <div className="thi-exams-head">
        <div>
          <span className="arena-badge">📘 PHẦN 2 · BỘ 20 ĐỀ KIỂM TRA ĐỊNH KÌ TIỂU HỌC</span>
          <h2 className="thi-exams-title">20 Đề Ôn Định Kì Lớp 1 – Lớp 5</h2>
          <p className="thi-exams-sub">
            Mỗi lớp có đủ 4 kì (Giữa HK1, Cuối HK1, Giữa HK2, Cuối năm) bám sát SGK Kết nối tri
            thức. Chấm điểm ngay và xem lời giải chi tiết, không cần đăng nhập.
          </p>
        </div>

        <div className="thi-exams-actions">
          <a
            href={gradeFilter > 0 ? `/hoc-toan/lop-${gradeFilter}/` : '/hoc-toan/'}
            className="thi-btn-secondary"
          >
            <BookOpen size={16} />{' '}
            {gradeFilter > 0 ? `Ôn kiến thức Lớp ${gradeFilter}` : 'Về lộ trình /hoc-toan/'}
          </a>
        </div>
      </div>

      <div className="thi-exams-toolbar">
        <div className="thi-search-box">
          <Search size={16} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo lớp, học kì hoặc chủ đề (vd: phan so, cuoi nam, lop 5)..."
            aria-label="Tìm đề định kì Tiểu học"
          />
        </div>

        <div className="thi-grade-pills" role="tablist" aria-label="Lọc đề định kì theo lớp">
          <button
            type="button"
            className={`thi-grade-pill ${gradeFilter === 0 ? 'is-active' : ''}`}
            onClick={() => setGradeFilter(0)}
          >
            Tất cả 5 lớp ({allExams.length})
          </button>
          {[1, 2, 3, 4, 5].map((g) => (
            <button
              key={g}
              type="button"
              className={`thi-grade-pill ${gradeFilter === g ? 'is-active' : ''}`}
              onClick={() => setGradeFilter(g)}
            >
              Lớp {g}
            </button>
          ))}
        </div>
      </div>

      {filteredExams.length === 0 ? (
        <div className="thi-exams-state">
          <p>Không tìm thấy đề định kì phù hợp bộ lọc.</p>
        </div>
      ) : (
        <>
          <div className="thi-exams-summary">
            <span>
              Hiển thị <strong>{filteredExams.length}</strong> /{' '}
              <strong>{allExams.length}</strong> đề kiểm tra định kì
            </span>
          </div>

          <div className="thi-exam-grid">
            {filteredExams.map((exam) => (
              <article key={exam.slug} className="thi-exam-card">
                <div className="thi-exam-card__top">
                  <span className="thi-badge-grade">Lớp {exam.grade}</span>
                  <span className="thi-badge-source">{exam.termLabel}</span>
                  <span className="thi-badge-mode is-practice">Ôn định kì · Tự do</span>
                </div>

                <h3 className="thi-exam-card__title">{exam.fullTitle}</h3>
                <p className="thi-exam-card__desc">{exam.scope}</p>

                <div className="thi-exam-card__meta">
                  <span>
                    <ListChecks size={14} /> {exam.questions.length} câu
                  </span>
                  <span>
                    <Clock3 size={14} /> {exam.duration} phút
                  </span>
                </div>

                <div className="thi-exam-card__footer">
                  <a href={`/hoc-toan/lop-${exam.grade}/`} className="thi-exam-card__attempts">
                    Ôn bài Lớp {exam.grade}
                  </a>
                  <a href={periodicExamRunnerUrl(exam.slug)} className="thi-btn-play">
                    <Play size={15} /> Vào làm bài →
                  </a>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
