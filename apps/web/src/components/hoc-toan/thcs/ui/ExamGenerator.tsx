import React, { useState, useMemo, useCallback } from 'react';
import ExamSession from './ExamSession';

// ── Types ─────────────────────────────────────────────────────────────────────
interface Props {
  curriculum: any;
  topicsMap: Record<string, any[]>;
  questionsMap: Record<string, any[]>;
}

interface ExamSlot {
  lessonKey: string;   // "lop6/bai-1-tap-hop"
  lessonHref: string;  // "/hoc-toan/lop-6/bai-1-tap-hop/"
  lessonTitle: string;
  // counts[topicId][type] = user count
  counts: Record<string, Record<string, number>>;
  // snapshot of topics for display
  topicNames: Record<string, string>;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hrefToKey(href: string) {
  const m = href.match(/lop-?(\d)\/([^/#?]+)/);
  if (m) return `lop${m[1]}/${m[2]}`;
  const parts = href.split('/').filter(Boolean);
  return `${parts[0] ?? ''}/${parts[1] ?? ''}`;
}

function slotTotal(slot: ExamSlot) {
  let n = 0;
  for (const tid in slot.counts) {
    for (const t in slot.counts[tid]) {
      n += slot.counts[tid][t] || 0;
    }
  }
  return n;
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ExamGenerator({ curriculum, topicsMap, questionsMap }: Props) {
  // ── State ──────────────────────────────────────────────────────────────────
  const [selectedGrade, setSelectedGrade] = useState<string>('lop6');
  const [selectedChapter, setSelectedChapter] = useState<number>(0);
  const [selectedLesson, setSelectedLesson] = useState<string>('');
  const [examName, setExamName] = useState<string>('Đề thi ngẫu nhiên');

  // counts cho bài đang xem (chưa "thêm vào đề")
  const [currentCounts, setCurrentCounts] = useState<Record<string, Record<string, number>>>({});

  // Danh sách các bài đã thêm vào đề
  const [examSlots, setExamSlots] = useState<ExamSlot[]>([]);

  // Câu hỏi đã generate để đi thi
  const [generatedQuestions, setGeneratedQuestions] = useState<any[] | null>(null);
  const [examConfig, setExamConfig] = useState<any>(null);

  // ── Derived Data ────────────────────────────────────────────────────────────
  const grades = useMemo(() => Object.values(curriculum || {}), [curriculum]);
  const gradeData = curriculum?.[selectedGrade] || null;

  const chapters = useMemo(() => {
    if (!gradeData) return [];
    return gradeData.volumes.flatMap((v: any) => v.chapters);
  }, [gradeData]);

  const chapterData = chapters[selectedChapter] || null;
  const lessons = chapterData?.lessons || [];

  const currentLessonKey = useMemo(() => {
    if (!selectedLesson) return '';
    return hrefToKey(selectedLesson);
  }, [selectedLesson]);

  const topicsForLesson = useMemo(() => {
    if (!currentLessonKey) return [];
    return topicsMap[currentLessonKey] || [];
  }, [currentLessonKey, topicsMap]);

  // Tổng từ BÀI ĐANG XEM
  const currentTotals = useMemo(() => {
    let mcq = 0, tf = 0, sa = 0, tl = 0;
    for (const tid in currentCounts) {
      mcq += currentCounts[tid]?.mcq || 0;
      tf += currentCounts[tid]?.tf || 0;
      sa += currentCounts[tid]?.sa || 0;
      tl += currentCounts[tid]?.tl || 0;
    }
    return { mcq, tf, sa, tl, all: mcq + tf + sa + tl };
  }, [currentCounts]);

  // Tổng từ TẤT CẢ SLOTS đã thêm
  const globalTotals = useMemo(() => {
    let mcq = 0, tf = 0, sa = 0, tl = 0;
    for (const slot of examSlots) {
      for (const tid in slot.counts) {
        mcq += slot.counts[tid]?.mcq || 0;
        tf += slot.counts[tid]?.tf || 0;
        sa += slot.counts[tid]?.sa || 0;
        tl += slot.counts[tid]?.tl || 0;
      }
    }
    return { mcq, tf, sa, tl, all: mcq + tf + sa + tl };
  }, [examSlots]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleGradeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedGrade(e.target.value);
    setSelectedChapter(0);
    setSelectedLesson('');
    setCurrentCounts({});
  };

  const handleChapterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedChapter(parseInt(e.target.value, 10));
    setSelectedLesson('');
    setCurrentCounts({});
  };

  const handleLessonChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedLesson(e.target.value);
    setCurrentCounts({});
  };

  const updateCount = (topicId: string, type: string, max: number, value: string) => {
    let val = parseInt(value, 10);
    if (isNaN(val) || val < 0) val = 0;
    if (val > max) val = max;
    setCurrentCounts(prev => ({
      ...prev,
      [topicId]: { ...(prev[topicId] || {}), [type]: val }
    }));
  };

  const handleAddSlot = () => {
    if (!selectedLesson || currentTotals.all === 0) return;
    const lessonObj = lessons.find((l: any) => l.href === selectedLesson);
    const lessonTitle = lessonObj?.title || selectedLesson;
    const topicNames: Record<string, string> = {};
    for (const t of topicsForLesson) topicNames[t.id] = t.name;

    // Nếu bài này đã có trong slots thì cộng dồn số lượng
    const existIdx = examSlots.findIndex(s => s.lessonKey === currentLessonKey);
    if (existIdx >= 0) {
      setExamSlots(prev => {
        const next = [...prev];
        const slot = { ...next[existIdx], counts: { ...next[existIdx].counts } };
        for (const tid in currentCounts) {
          if (!slot.counts[tid]) slot.counts[tid] = {};
          for (const tp in currentCounts[tid]) {
            slot.counts[tid][tp] = (slot.counts[tid][tp] || 0) + (currentCounts[tid][tp] || 0);
          }
        }
        next[existIdx] = slot;
        return next;
      });
    } else {
      setExamSlots(prev => [...prev, {
        lessonKey: currentLessonKey,
        lessonHref: selectedLesson,
        lessonTitle,
        counts: JSON.parse(JSON.stringify(currentCounts)),
        topicNames,
      }]);
    }
    setCurrentCounts({});
  };

  const handleRemoveSlot = (idx: number) => {
    setExamSlots(prev => prev.filter((_, i) => i !== idx));
  };

  const handleGenerateExam = useCallback(() => {
    if (globalTotals.all === 0) {
      alert('Vui lòng thêm ít nhất 1 câu hỏi vào đề thi!');
      return;
    }

    const picked: any[] = [];
    const typeMap: Record<string, string> = { mcq: 'mcq', tf: 'tf', sa: 'sa', tl: 'tl' };

    for (const slot of examSlots) {
      const allQs = questionsMap[slot.lessonKey] || [];
      for (const topicId in slot.counts) {
        for (const qtype in slot.counts[topicId]) {
          const need = slot.counts[topicId][qtype] || 0;
          if (need === 0) continue;

          // Filter câu hỏi theo topic và type
          const pool = allQs.filter((q: any) => {
            const matchTopic = !topicId || topicId === 'chu-de-chung' || q.topic === topicId;
            let qT = 'mcq';
            if (q.type === 'mcq') qT = 'mcq';
            else if (q.type === 'msq' || q.type === 'tf') qT = 'tf';
            else if (q.type === 'sa' || q.type === 'fill') qT = 'sa';
            else if (q.type === 'tl' || q.type === 'essay') qT = 'tl';
            return matchTopic && qT === typeMap[qtype];
          });

          const shuffled = shuffle(pool);
          picked.push(...shuffled.slice(0, need));
        }
      }
    }

    if (picked.length === 0) {
      alert('Không tìm được câu hỏi phù hợp trong ngân hàng. Vui lòng kiểm tra lại!');
      return;
    }

    setGeneratedQuestions(shuffle(picked));
    setExamConfig({
      mode: 'practice' as const,
      totalTime: 0,
      difficultyFilter: 'all' as const,
      selectionMode: 'random' as const,
      maxQuestions: picked.length,
      customDistribution: { mcq: 0, msq: 0, sa: 0, tl: 0 },
    });
  }, [examSlots, globalTotals, questionsMap, examName]);

  // ── EXAM VIEW ────────────────────────────────────────────────────────────────
  if (generatedQuestions && examConfig) {
    return (
      <div style={{ padding: '1rem' }}>
        <ExamSession
          questions={generatedQuestions}
          lessonTitle={examName}
          config={examConfig}
          onExit={() => { setGeneratedQuestions(null); setExamConfig(null); }}
        />
      </div>
    );
  }

  // ── GENERATOR VIEW ──────────────────────────────────────────────────────────
  const TYPE_DEFS = [
    { key: 'mcq', label: 'TRẮC NGHIỆM' },
    { key: 'tf', label: 'ĐÚNG - SAI' },
    { key: 'sa', label: 'TRẢ LỜI NGẮN' },
    { key: 'tl', label: 'TỰ LUẬN' },
  ];

  return (
    <div style={{ fontFamily: '"Be Vietnam Pro", "Inter", sans-serif', background: '#f0f4f8', minHeight: '100vh', padding: '2rem 1.5rem' }}>
      <style>{`
        .eg-wrap { max-width: 1400px; margin: 0 auto; }
        .eg-title { text-align: center; margin-bottom: 2.5rem; }
        .eg-title h1 { background: linear-gradient(135deg, #0ea5e9, #6366f1); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; font-size: 2.4rem; font-weight: 900; margin: 0 0 .5rem; }
        .eg-title p { color: #64748b; font-size: 1rem; margin: 0; }

        .eg-grid { display: grid; grid-template-columns: 290px 1fr 310px; gap: 1.5rem; align-items: start; }
        @media (max-width: 1100px) { .eg-grid { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 720px) { .eg-grid { grid-template-columns: 1fr; } }

        .eg-card { background: white; border-radius: 18px; padding: 1.5rem; box-shadow: 0 2px 20px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; }
        .eg-card-hd { display: flex; align-items: center; gap: .75rem; margin-bottom: 1.5rem; }
        .eg-step { width: 30px; height: 30px; border-radius: 50%; background: #e0e7ff; color: #4f46e5; font-weight: 800; font-size: .9rem; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .eg-card-title { font-size: 1.1rem; font-weight: 800; color: #1e293b; margin: 0; }

        .eg-label { display: block; font-size: .8rem; font-weight: 700; color: #64748b; margin-bottom: .4rem; text-transform: uppercase; letter-spacing: .5px; }
        .eg-select, .eg-input {
          width: 100%; padding: .65rem .9rem; border-radius: 10px;
          border: 1.5px solid #e2e8f0; font-size: .9rem; background: #fafbfc;
          outline: none; transition: border-color 0.2s, box-shadow 0.2s; box-sizing: border-box;
        }
        .eg-select:focus, .eg-input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.12); }
        .eg-form-group { margin-bottom: 1.1rem; }

        .topic-card { border: 1.5px solid #e0e7ff; border-radius: 14px; padding: 1.25rem; margin-bottom: 1rem; background: #fafbff; transition: border-color 0.2s; }
        .topic-card:hover { border-color: #a5b4fc; }
        .topic-name { font-size: 1rem; font-weight: 800; color: #1e293b; margin: 0 0 .2rem; }
        .topic-sub { font-size: .78rem; color: #94a3b8; margin: 0 0 1rem; }
        .type-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: .75rem; text-align: center; }
        .type-col { display: flex; flex-direction: column; align-items: center; gap: .3rem; }
        .type-lbl { font-size: .65rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: .5px; line-height: 1.2; }
        .type-inp {
          width: 52px; height: 38px; border-radius: 8px; border: 1.5px solid #e2e8f0;
          text-align: center; font-size: 1rem; font-weight: 700; color: #4f46e5; outline: none;
          transition: border-color 0.2s;
        }
        .type-inp:focus { border-color: #6366f1; }
        .type-inp:disabled { background: #f1f5f9; color: #cbd5e1; border-color: #f1f5f9; cursor: not-allowed; }
        .type-max { font-size: .72rem; color: #94a3b8; font-weight: 600; }

        .add-btn {
          width: 100%; padding: .75rem; margin-top: 1.25rem; border-radius: 10px; border: none;
          background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white;
          font-size: .95rem; font-weight: 800; cursor: pointer;
          box-shadow: 0 3px 10px rgba(99,102,241,0.25); transition: transform 0.15s, box-shadow 0.15s;
        }
        .add-btn:hover { transform: translateY(-2px); box-shadow: 0 5px 15px rgba(99,102,241,0.35); }
        .add-btn:disabled { background: #e2e8f0; color: #94a3b8; box-shadow: none; cursor: not-allowed; transform: none; }

        .slot-list { display: flex; flex-direction: column; gap: .6rem; margin-bottom: 1.25rem; }
        .slot-item { display: flex; align-items: center; gap: .75rem; padding: .75rem 1rem; background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #6366f1; border-radius: 10px; }
        .slot-title { font-size: .85rem; font-weight: 700; color: #1e293b; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
        .slot-count { font-size: .78rem; font-weight: 700; color: #6366f1; flex-shrink: 0; }
        .slot-del { background: none; border: none; color: #f43f5e; cursor: pointer; font-size: 1.1rem; flex-shrink: 0; padding: 0; line-height: 1; }
        .slot-del:hover { color: #e11d48; }

        .sum-row { display: flex; justify-content: space-between; align-items: center; padding: .55rem 0; font-size: .9rem; color: #475569; border-bottom: 1px solid #f1f5f9; }
        .sum-badge { padding: .2rem .7rem; border-radius: 99px; font-weight: 700; font-size: .82rem; }
        .total-row { display: flex; justify-content: space-between; align-items: center; padding: 1rem 0; font-size: 1.1rem; font-weight: 800; color: #1e293b; }

        .gen-btn {
          width: 100%; padding: 1rem; border-radius: 12px; border: none;
          background: linear-gradient(135deg, #4f46e5 0%, #0ea5e9 100%);
          color: white; font-size: 1rem; font-weight: 800; cursor: pointer;
          box-shadow: 0 4px 15px rgba(79,70,229,0.3); transition: transform 0.2s, box-shadow 0.2s;
          margin-top: 1.25rem;
        }
        .gen-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(79,70,229,0.4); }
        .gen-btn:disabled { background: #e2e8f0; color: #94a3b8; box-shadow: none; cursor: not-allowed; transform: none; }

        .empty-state { text-align: center; color: #94a3b8; padding: 2rem 1rem; font-size: .9rem; }
        .banner { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 1rem 1.25rem; margin-bottom: 1.25rem; }
        .banner-title { font-size: .72rem; font-weight: 800; color: #4f46e5; text-transform: uppercase; letter-spacing: 1px; margin-bottom: .5rem; }
        .badge-list { display: flex; flex-wrap: wrap; gap: .4rem; }
        .badge { display: inline-flex; align-items: center; background: #dbeafe; color: #1e40af; padding: .2rem .65rem; border-radius: 8px; font-size: .78rem; font-weight: 700; }
      `}</style>

      <div className="eg-wrap">
        <div className="eg-title">
          <h1>Tạo đề Toán từ Ngân hàng</h1>
          <p>Chọn nhiều bài học, cộng dồn câu hỏi để tạo đề thi cuối chương, cuối học kỳ hoặc thi tuyển sinh.</p>
        </div>

        <div className="eg-grid">
          {/* ── CỘT 1: Chọn nội dung ── */}
          <div className="eg-card">
            <div className="eg-card-hd">
              <div className="eg-step">1</div>
              <h2 className="eg-card-title">Chọn Nội dung</h2>
            </div>

            <div className="eg-form-group">
              <label className="eg-label">Cấp lớp / Môn</label>
              <select className="eg-select" value={selectedGrade} onChange={handleGradeChange}>
                {grades.map((g: any) => (
                  <option key={g.slug} value={g.slug}>{g.title}</option>
                ))}
              </select>
            </div>

            <div className="eg-form-group">
              <label className="eg-label">Chương</label>
              <select className="eg-select" value={selectedChapter} onChange={handleChapterChange}>
                {chapters.map((ch: any, idx: number) => (
                  <option key={idx} value={idx}>{ch.title}</option>
                ))}
              </select>
            </div>

            <div className="eg-form-group">
              <label className="eg-label">Bài học</label>
              <select className="eg-select" value={selectedLesson} onChange={handleLessonChange}>
                <option value="">-- Chọn bài học --</option>
                {lessons.map((l: any, idx: number) => {
                  const lk = hrefToKey(l.href);
                  const inSlot = examSlots.some(s => s.lessonKey === lk);
                  return (
                    <option key={idx} value={l.href}>
                      {inSlot ? '✓ ' : ''}{l.title}
                    </option>
                  );
                })}
              </select>
            </div>

            {examSlots.length > 0 && (
              <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1.5px dashed #e2e8f0' }}>
                <div style={{ fontSize: '.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: '.75rem' }}>
                  📋 Bài đã thêm vào đề ({examSlots.length})
                </div>
                <div className="slot-list">
                  {examSlots.map((slot, idx) => (
                    <div key={slot.lessonKey} className="slot-item">
                      <div className="slot-title" title={slot.lessonTitle}>{slot.lessonTitle}</div>
                      <div className="slot-count">{slotTotal(slot)} câu</div>
                      <button className="slot-del" onClick={() => handleRemoveSlot(idx)} title="Xóa bài này khỏi đề">✕</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── CỘT 2: Chọn dạng toán ── */}
          <div>
            {topicsForLesson.length > 0 && (
              <div className="banner" style={{ marginBottom: '1.25rem' }}>
                <div className="banner-title">● Dạng toán bài đang xem — chọn số lượng bên dưới rồi bấm "Thêm vào đề"</div>
                <div className="badge-list">
                  {currentTotals.mcq > 0 && <span className="badge">MCQ: {currentTotals.mcq}</span>}
                  {currentTotals.tf > 0 && <span className="badge">Đúng-Sai: {currentTotals.tf}</span>}
                  {currentTotals.sa > 0 && <span className="badge">Ngắn: {currentTotals.sa}</span>}
                  {currentTotals.tl > 0 && <span className="badge">Tự luận: {currentTotals.tl}</span>}
                  {currentTotals.all === 0 && <span style={{ fontSize: '.82rem', color: '#94a3b8' }}>Chưa chọn câu nào</span>}
                </div>
              </div>
            )}

            <div className="eg-card" style={{ padding: '2rem' }}>
              <div className="eg-card-hd" style={{ marginBottom: '2rem' }}>
                <div className="eg-step" style={{ background: '#fae8ff', color: '#a21caf' }}>2</div>
                <h2 className="eg-card-title">Chọn Dạng toán & Số lượng</h2>
              </div>

              {topicsForLesson.length === 0 ? (
                <div className="empty-state">
                  Vui lòng chọn bài học ở Bước 1 để hiển thị các dạng toán.
                </div>
              ) : (
                <>
                  {topicsForLesson.map(t => (
                    <div key={t.id} className="topic-card">
                      <h3 className="topic-name">{t.name}</h3>
                      <p className="topic-sub">{t.name}</p>
                      <div className="type-grid">
                        {TYPE_DEFS.map(td => {
                          const max = t.types[td.key];
                          const val = currentCounts[t.id]?.[td.key];
                          const disabled = max === 0;
                          return (
                            <div key={td.key} className="type-col">
                              <div className="type-lbl">{td.label}</div>
                              <input
                                type="text"
                                className="type-inp"
                                value={disabled ? '-' : (val !== undefined ? String(val) : '')}
                                onChange={e => updateCount(t.id, td.key, max, e.target.value)}
                                disabled={disabled}
                                placeholder={disabled ? '' : '0'}
                              />
                              <div className="type-max">/{max}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <button
                    className="add-btn"
                    onClick={handleAddSlot}
                    disabled={currentTotals.all === 0}
                  >
                    + Thêm {currentTotals.all > 0 ? `${currentTotals.all} câu` : 'bài này'} vào đề
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ── CỘT 3: Tổng kết ── */}
          <div className="eg-card">
            <div className="eg-card-hd">
              <div className="eg-step" style={{ background: '#dcfce7', color: '#15803d' }}>3</div>
              <h2 className="eg-card-title">Tổng kết</h2>
            </div>

            {examSlots.length === 0 ? (
              <div className="empty-state">
                Chưa có bài nào trong đề.<br />Chọn bài & số câu rồi bấm "Thêm vào đề".
              </div>
            ) : (
              <>
                <div className="sum-row">
                  <span>Trắc nghiệm</span>
                  <span className="sum-badge" style={{ background: '#eff6ff', color: '#2563eb' }}>{globalTotals.mcq}</span>
                </div>
                <div className="sum-row">
                  <span>Đúng - Sai</span>
                  <span className="sum-badge" style={{ background: '#faf5ff', color: '#9333ea' }}>{globalTotals.tf}</span>
                </div>
                <div className="sum-row">
                  <span>Trả lời ngắn</span>
                  <span className="sum-badge" style={{ background: '#fefce8', color: '#ca8a04' }}>{globalTotals.sa}</span>
                </div>
                <div className="sum-row" style={{ borderBottom: 'none' }}>
                  <span>Tự luận</span>
                  <span className="sum-badge" style={{ background: '#ecfdf5', color: '#059669' }}>{globalTotals.tl}</span>
                </div>
                <div className="total-row" style={{ borderTop: '2px dashed #e2e8f0', marginTop: '.5rem' }}>
                  <span>TỔNG CỘNG</span>
                  <span style={{ fontSize: '1.6rem', color: '#4f46e5' }}>{globalTotals.all}</span>
                </div>

                <div style={{ fontSize: '.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: '.5rem' }}>
                  Gồm {examSlots.length} bài:
                </div>
                <div className="slot-list">
                  {examSlots.map((slot, idx) => (
                    <div key={slot.lessonKey} className="slot-item">
                      <div className="slot-title" title={slot.lessonTitle}>{slot.lessonTitle}</div>
                      <div className="slot-count">{slotTotal(slot)} câu</div>
                      <button className="slot-del" onClick={() => handleRemoveSlot(idx)}>✕</button>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="eg-form-group" style={{ marginTop: examSlots.length > 0 ? '1rem' : '0' }}>
              <label className="eg-label">Tên đề thi</label>
              <input
                type="text"
                className="eg-input"
                value={examName}
                onChange={e => setExamName(e.target.value)}
              />
            </div>

            <button
              className="gen-btn"
              onClick={handleGenerateExam}
              disabled={globalTotals.all === 0}
            >
              ✨ Xem Trước Đề Thi ({globalTotals.all} câu)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
