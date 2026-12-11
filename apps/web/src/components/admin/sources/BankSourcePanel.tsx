import { useEffect, useMemo, useState } from 'react';
import type { BankQuestionRecord, ExamQuestion, ExamQuestionType } from '@toan1/shared';
import { CheckSquare, Plus, Shuffle, Square } from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import {
  BUILT_IN_BANK_GRADES,
  loadBuiltInBankForGrade,
  type BuiltInBankQuestion,
} from '../../../lib/exam/questionBankCatalog';
import ExamMathContent from '../../exam/ExamMathContent';

interface BankSourcePanelProps {
  onImportQuestions: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

export function BankSourcePanel({ onImportQuestions }: BankSourcePanelProps) {
  const [sourceMode, setSourceMode] = useState<'builtin' | 'd1'>('builtin');
  const [grade, setGrade] = useState<number>(12);
  const [builtInItems, setBuiltInItems] = useState<BuiltInBankQuestion[]>([]);
  const [d1Items, setD1Items] = useState<BankQuestionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [chapterFilter, setChapterFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [randomCount, setRandomCount] = useState(10);

  // Add to D1 bank form
  const [showAddD1, setShowAddD1] = useState(false);
  const [newGrade, setNewGrade] = useState('Toán 12');
  const [newChapter, setNewChapter] = useState('');
  const [newLesson, setNewLesson] = useState('');
  const [newQuestionType, setNewQuestionType] = useState('');
  const [newType, setNewType] = useState<ExamQuestionType>('mcq');
  const [newQuestion, setNewQuestion] = useState('');
  const [newOptA, setNewOptA] = useState('');
  const [newOptB, setNewOptB] = useState('');
  const [newOptC, setNewOptC] = useState('');
  const [newOptD, setNewOptD] = useState('');
  const [newCorrect, setNewCorrect] = useState('A');
  const [newExpl, setNewExpl] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (sourceMode !== 'builtin') return;
    let active = true;
    setLoading(true);
    setChapterFilter('all');
    setSelectedIds(new Set());
    void loadBuiltInBankForGrade(grade).then((items) => {
      if (active) {
        setBuiltInItems(items);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [sourceMode, grade]);

  const loadD1Bank = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: BankQuestionRecord[] }>('/api/v1/admin/bank');
      setD1Items(res.items ?? []);
    } catch {
      setD1Items([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sourceMode === 'd1') {
      void loadD1Bank();
    }
  }, [sourceMode]);

  const chapters = useMemo(() => {
    const set = new Set<string>();
    for (const item of builtInItems) set.add(item.chapterTitle);
    return ['all', ...Array.from(set)];
  }, [builtInItems]);

  const normalizedList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (sourceMode === 'builtin') {
      return builtInItems
        .filter((item) => {
          if (chapterFilter !== 'all' && item.chapterTitle !== chapterFilter) return false;
          if (!q) return true;
          return (
            item.question.question.toLowerCase().includes(q) ||
            item.lessonTitle.toLowerCase().includes(q)
          );
        })
        .map((item) => ({
          id: item.id,
          meta: `${item.chapterTitle} · ${item.lessonTitle}`,
          question: item.question,
        }));
    }

    return d1Items
      .filter((item) => {
        if (!q) return true;
        return (
          item.question.toLowerCase().includes(q) ||
          item.grade.toLowerCase().includes(q) ||
          item.chapter.toLowerCase().includes(q) ||
          item.lesson.toLowerCase().includes(q) ||
          (item.questionType ?? '').toLowerCase().includes(q)
        );
      })
      .map((item) => ({
        id: item.id,
        meta: [item.grade, item.chapter, item.lesson, item.questionType]
          .filter(Boolean)
          .join(' · '),
        question: {
          id: item.id,
          type: item.type,
          question: item.question,
          option_a: item.option_a,
          option_b: item.option_b,
          option_c: item.option_c,
          option_d: item.option_d,
          correct_option: item.correct_option,
          explanation: item.explanation,
          difficulty: item.difficulty,
        } satisfies ExamQuestion,
      }));
  }, [sourceMode, builtInItems, d1Items, chapterFilter, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImportSelected = () => {
    const chosen = normalizedList
      .filter((item) => selectedIds.has(item.id))
      .map((item) => ({ ...item.question }));
    if (chosen.length === 0) return;
    const gradeHint = sourceMode === 'builtin' ? `Lớp ${grade}` : 'Khác';
    onImportQuestions(chosen, `Đề từ Ngân hàng (${chosen.length} câu)`, gradeHint);
  };

  const handleRandomPick = () => {
    if (normalizedList.length === 0) return;
    const pool = [...normalizedList];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = pool[i]!;
      const b = pool[j]!;
      pool[i] = b;
      pool[j] = a;
    }
    const picked = pool.slice(0, Math.min(randomCount, pool.length)).map((item) => ({
      ...item.question,
    }));
    const gradeHint = sourceMode === 'builtin' ? `Lớp ${grade}` : 'Khác';
    onImportQuestions(
      picked,
      `Đề ngẫu nhiên ${sourceMode === 'builtin' ? `Toán ${grade}` : 'D1'} (${picked.length} câu)`,
      gradeHint,
    );
  };

  const handleSaveToD1Bank = async () => {
    if (!newQuestion.trim()) {
      setStatusMsg('Vui lòng nhập nội dung câu hỏi.');
      return;
    }
    setStatusMsg('Đang lưu vào D1...');
    try {
      await apiRequest('/api/v1/admin/bank', {
        method: 'POST',
        body: {
          grade: newGrade,
          chapter: newChapter,
          lesson: newLesson,
          ...(newQuestionType.trim() ? { questionType: newQuestionType.trim() } : {}),
          questions: [
            {
              type: newType,
              question: newQuestion,
              ...(newType === 'mcq' || newType === 'msq'
                ? {
                    option_a: newOptA,
                    option_b: newOptB,
                    option_c: newOptC,
                    option_d: newOptD,
                  }
                : {}),
              correct_option: newCorrect,
              explanation: newExpl,
              difficulty: 'medium',
            },
          ],
        },
      });
      setStatusMsg('✅ Đã thêm câu hỏi vào Ngân hàng D1!');
      setNewQuestion('');
      setShowAddD1(false);
      setSourceMode('d1');
      await loadD1Bank();
    } catch (err) {
      setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Lỗi lưu câu hỏi'}`);
    }
  };

  return (
    <div className="admin-card">
      <div className="admin-q-head">
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`admin-btn ${sourceMode === 'builtin' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setSourceMode('builtin')}
          >
            📚 Kho câu hỏi tích hợp (Toán 1–5 &amp; 10–12)
          </button>
          <button
            type="button"
            className={`admin-btn ${sourceMode === 'd1' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setSourceMode('d1')}
          >
            ☁️ Ngân hàng riêng (D1)
          </button>
        </div>

        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => setShowAddD1((v) => !v)}
        >
          <Plus size={14} /> Thêm câu vào Ngân hàng D1
        </button>
      </div>

      {statusMsg && <div className="admin-alert is-warning">{statusMsg}</div>}

      {showAddD1 && (
        <div
          style={{
            padding: '0.9rem',
            borderRadius: '0.85rem',
            background: '#f4faf6',
            border: '1.5px solid #9cccb2',
            marginBottom: '0.9rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem',
          }}
        >
          <div className="admin-form-grid">
            <label className="admin-field">
              Lớp
              <input value={newGrade} onChange={(e) => setNewGrade(e.target.value)} />
            </label>
            <label className="admin-field">
              Chuyên đề / Chương
              <input value={newChapter} onChange={(e) => setNewChapter(e.target.value)} />
            </label>
            <label className="admin-field">
              Bài học
              <input
                value={newLesson}
                onChange={(e) => setNewLesson(e.target.value)}
                placeholder="VD: Cực trị hàm số"
              />
            </label>
            <label className="admin-field">
              Dạng bài
              <input
                value={newQuestionType}
                onChange={(e) => setNewQuestionType(e.target.value)}
                placeholder="VD: Tìm cực trị hàm bậc ba"
              />
            </label>
            <label className="admin-field">
              Loại câu
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as ExamQuestionType)}
              >
                <option value="mcq">Trắc nghiệm (MCQ)</option>
                <option value="msq">Đúng / Sai (MSQ)</option>
                <option value="sa">Trả lời ngắn (SA)</option>
                <option value="tl">Tự luận (TL)</option>
              </select>
            </label>
            <label className="admin-field">
              Đáp án đúng
              <input value={newCorrect} onChange={(e) => setNewCorrect(e.target.value)} />
            </label>
          </div>
          <label className="admin-field">
            Nội dung câu hỏi
            <textarea
              rows={2}
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="Ví dụ: Tính $\\int_0^1 x^2 dx$"
            />
          </label>
          {(newType === 'mcq' || newType === 'msq') && (
            <div className="admin-form-grid">
              <label className="admin-field">
                A <input value={newOptA} onChange={(e) => setNewOptA(e.target.value)} />
              </label>
              <label className="admin-field">
                B <input value={newOptB} onChange={(e) => setNewOptB(e.target.value)} />
              </label>
              <label className="admin-field">
                C <input value={newOptC} onChange={(e) => setNewOptC(e.target.value)} />
              </label>
              <label className="admin-field">
                D <input value={newOptD} onChange={(e) => setNewOptD(e.target.value)} />
              </label>
            </div>
          )}
          <label className="admin-field">
            Lời giải
            <textarea rows={2} value={newExpl} onChange={(e) => setNewExpl(e.target.value)} />
          </label>
          <div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() => void handleSaveToD1Bank()}
            >
              Lưu vào D1
            </button>
          </div>
        </div>
      )}

      <div className="admin-form-grid" style={{ marginBottom: '0.8rem' }}>
        {sourceMode === 'builtin' && (
          <>
            <label className="admin-field">
              Chọn lớp
              <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
                {BUILT_IN_BANK_GRADES.map((g) => (
                  <option key={g} value={g}>
                    Toán {g}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              Chủ đề / Chương
              <select value={chapterFilter} onChange={(e) => setChapterFilter(e.target.value)}>
                {chapters.map((c) => (
                  <option key={c} value={c}>
                    {c === 'all' ? 'Tất cả chương' : c}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        <label className="admin-field">
          Tìm câu hỏi
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nhập từ khóa..."
          />
        </label>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem',
          padding: '0.65rem 0.8rem',
          background: '#f4faf6',
          borderRadius: '0.75rem',
          marginBottom: '0.85rem',
        }}
      >
        <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
          Tìm thấy {normalizedList.length} câu · Đang chọn {selectedIds.size} câu
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
          <input
            type="number"
            min={1}
            max={100}
            value={randomCount}
            onChange={(e) => setRandomCount(Math.max(1, Number(e.target.value) || 10))}
            style={{
              width: 68,
              padding: '0.35rem 0.5rem',
              borderRadius: 8,
              border: '1px solid #c4dfcf',
            }}
            aria-label="Số câu bốc ngẫu nhiên"
          />
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            disabled={normalizedList.length === 0}
            onClick={handleRandomPick}
          >
            <Shuffle size={14} /> Bốc ngẫu nhiên {randomCount} câu
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={selectedIds.size === 0}
            onClick={handleImportSelected}
          >
            Đưa {selectedIds.size} câu vào đề
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', padding: '1.5rem' }}>Đang tải ngân hàng câu hỏi...</p>
      ) : (
        <div
          style={{
            maxHeight: 380,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          {normalizedList.slice(0, 80).map((item) => {
            const checked = selectedIds.has(item.id);
            return (
              <div
                key={item.id}
                onClick={() => toggleSelect(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.6rem',
                  padding: '0.65rem',
                  borderRadius: '0.7rem',
                  border: `1.5px solid ${checked ? '#00b06f' : '#dcebe2'}`,
                  background: checked ? '#effbf5' : '#ffffff',
                  cursor: 'pointer',
                }}
              >
                <span style={{ color: checked ? '#00b06f' : '#64748b', marginTop: 2 }}>
                  {checked ? <CheckSquare size={18} /> : <Square size={18} />}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.75rem', color: '#4f685d', fontWeight: 700 }}>
                    {item.meta}
                  </div>
                  <ExamMathContent content={item.question.question} />
                </div>
              </div>
            );
          })}
          {normalizedList.length > 80 && (
            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: '#5c756a' }}>
              Đang hiển thị 80 câu đầu. Hãy lọc theo chương hoặc từ khóa để thu hẹp.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
