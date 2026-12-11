import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock3, Layers3, Sparkles, Trophy, X } from 'lucide-react';
import {
  ARENA_LEVEL_SECTIONS,
  getArenaGradeById,
  getArenaLevelSections,
  getArenaQuestionsForGrade,
  type ArenaBankQuestion,
  type ArenaLevelFilter,
} from '../../data/dau-truong-toan/arena-bank';
import type { ArenaClassGrade, ArenaGradeInfo } from '../../lib/math-arena';
import './dau-truong-toan.css';

const FILTER_OPTIONS: readonly { id: ArenaLevelFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả (12 lớp)' },
  { id: 'tieu-hoc', label: '🌱 Tiểu học (Lớp 1–5)' },
  { id: 'thcs', label: '📐 THCS (Lớp 6–9)' },
  { id: 'thpt', label: '🎓 THPT (Lớp 10–12)' },
];

function GradeQuizRunner({
  grade,
  questions,
}: {
  grade: ArenaGradeInfo;
  questions: readonly ArenaBankQuestion[];
}) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const current = questions[index];

  const reset = () => {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  const handlePick = (optIdx: number) => {
    if (picked !== null || !current) return;
    setPicked(optIdx);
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
          Hoàn thành Đấu trường {grade.label}: {score}/{questions.length} câu đúng
        </h3>
        <button type="button" className="dt-cta-btn" onClick={reset}>
          Thi lại {grade.label}
        </button>
      </div>
    );
  }

  return (
    <div className="dt-quiz">
      <div className="dt-quiz__meta">
        <span>
          Câu {index + 1}/{questions.length}
        </span>
        <span>Điểm đúng: {score}</span>
      </div>
      <div className="dt-quiz__prompt">{current.prompt}</div>
      <div className="dt-quiz__options">
        {current.options.map((opt, optIdx) => {
          let cls = 'dt-quiz__opt';
          if (picked !== null) {
            if (optIdx === current.answerIndex) cls += ' is-correct';
            else if (optIdx === picked) cls += ' is-wrong';
          }
          return (
            <button
              key={`${current.id}-${optIdx}`}
              type="button"
              className={cls}
              onClick={() => handlePick(optIdx)}
              disabled={picked !== null}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div>
          {current.explanation && <p className="dt-room__sub">{current.explanation}</p>}
          <button type="button" className="dt-cta-btn" onClick={handleNext}>
            {index + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
          </button>
        </div>
      )}
    </div>
  );
}

export function DauTruongToanHub() {
  const [levelFilter, setLevelFilter] = useState<ArenaLevelFilter>('all');
  const [selectedGradeId, setSelectedGradeId] = useState<ArenaClassGrade | null>(null);
  const roomRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('lop');
    const matched = getArenaGradeById(param);
    if (matched) {
      setSelectedGradeId(matched.id);
    }
  }, []);

  const visibleSections = useMemo(() => getArenaLevelSections(levelFilter), [levelFilter]);
  const selectedGrade = useMemo(() => getArenaGradeById(selectedGradeId), [selectedGradeId]);
  const selectedQuestions = useMemo(
    () => (selectedGrade ? getArenaQuestionsForGrade(selectedGrade.id) : []),
    [selectedGrade],
  );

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
              Phân chia theo từng lớp từ Lớp 1 đến Lớp 12 (Tiểu học, THCS, THPT). Chọn lớp của bạn
              bên dưới — bộ câu hỏi đấu trường từng lớp sẽ được cập nhật liên tục.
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
              <p className="dt-room__sub">Trọng tâm: {selectedGrade.sub}</p>
            </div>

            <button type="button" className="dt-close-btn" onClick={clearSelectedGrade}>
              <X size={15} /> Chọn lớp khác
            </button>
          </div>

          <div className="dt-modes">
            <span className="dt-mode-chip">
              <Clock3 size={14} /> ⚡ Thi nhanh 60s
            </span>
            <span className="dt-mode-chip">
              <Trophy size={14} /> 🏆 Bộ 10 câu
            </span>
            <span className="dt-mode-chip">
              <Layers3 size={14} /> 🎯 Theo chuyên đề
            </span>
          </div>

          {selectedQuestions.length === 0 ? (
            <div className="dt-empty-box">
              <Sparkles size={26} color="#009e63" />
              <h3>Bộ câu hỏi Đấu trường {selectedGrade.label} đang được chuẩn bị</h3>
              <p>
                Khung Đấu trường cho <strong>{selectedGrade.label}</strong> đã sẵn sàng. Câu hỏi đấu
                trường chuyên biệt sẽ được đưa vào sau. Trong thời gian chờ, bạn có thể làm các đề
                thi mới nhất từ giáo viên và quản trị viên.
              </p>
              <a href="/thi-toan/" className="dt-cta-btn">
                📝 Làm đề thi trực tuyến tại /thi-toan/
              </a>
            </div>
          ) : (
            <GradeQuizRunner
              key={selectedGrade.id}
              grade={selectedGrade}
              questions={selectedQuestions}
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
                const count = getArenaQuestionsForGrade(item.id).length;
                const isSelected = selectedGradeId === item.id;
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
                    <span className={`dt-status-pill ${count > 0 ? 'is-ready' : 'is-pending'}`}>
                      {count > 0 ? (
                        <>
                          <CheckCircle2 size={13} /> {count} câu hỏi
                        </>
                      ) : (
                        <>
                          <Clock3 size={13} /> Câu hỏi cập nhật sau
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
