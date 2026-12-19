import { useEffect, useMemo, useState, type ChangeEvent, type SyntheticEvent } from 'react';
import type {
  BankQuestionRecord,
  BankQuestionSyncSummary,
  BankScope,
  ExamDifficulty,
  ExamQuestionType,
} from '@toan1/shared';
import { FileJson, Pencil, Plus, RefreshCw, Sparkles, Upload, X } from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import {
  buildD1BankImportPayload,
  D1_BANK_GRADES,
  D1_BANK_TERMS,
  D1_SAMPLE_JSON_TEMPLATE,
  parseD1BankImportJson,
} from '../../../lib/exam/d1BankImport';
import {
  isDynamicQuestionTemplate,
  processDynamicQuestion,
} from '../../../lib/exam/dynamicQuestionEngine';
import { normalizeMsqCorrectOption } from '../../../lib/exam/quizbankApi';
import ExamMathContent from '../../exam/ExamMathContent';

interface D1AddQuestionModalProps {
  isOpen: boolean;
  initialTab: 'single' | 'json';
  bankScope?: BankScope;
  editingRecord?: BankQuestionRecord | null;
  defaultGrade?: string;
  defaultChapter?: string;
  defaultLesson?: string;
  defaultQuestionType?: string;
  existingGrades?: string[];
  existingChapters?: string[];
  existingLessons: string[];
  onClose: () => void;
  onSaved: (result: { insertedCount: number; targetGrade: string }) => void;
  onUpdated?: (updated: BankQuestionRecord, syncSummary?: BankQuestionSyncSummary) => void;
}

export function D1AddQuestionModal({
  isOpen,
  initialTab,
  bankScope = 'd1',
  editingRecord = null,
  defaultGrade = 'Toán 12',
  defaultChapter = 'Học kỳ 1',
  defaultLesson = '',
  defaultQuestionType = '',
  existingGrades = [],
  existingChapters = [],
  existingLessons,
  onClose,
  onSaved,
  onUpdated,
}: D1AddQuestionModalProps) {
  const isEditing = Boolean(editingRecord);
  const isTeacherBank = bankScope === 'teacher' || editingRecord?.bankScope === 'teacher';
  const bankLabel = isTeacherBank ? 'Ngân hàng GV' : 'Ngân hàng D1';
  const [activeTab, setActiveTab] = useState<'single' | 'json'>(initialTab);

  // Tab 1: Single / Edit question state
  const [grade, setGrade] = useState(defaultGrade || 'Toán 12');
  const [chapter, setChapter] = useState(defaultChapter || 'Học kỳ 1');
  const [lesson, setLesson] = useState(defaultLesson);
  const [questionType, setQuestionType] = useState(defaultQuestionType);
  const [type, setType] = useState<ExamQuestionType>('mcq');
  const [difficulty, setDifficulty] = useState<ExamDifficulty>('medium');
  const [isDynamic, setIsDynamic] = useState(false);
  const [question, setQuestion] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctOption, setCorrectOption] = useState('A');
  const [explanation, setExplanation] = useState('');
  const [previewTick, setPreviewTick] = useState(0);
  const [syncLinkedExams, setSyncLinkedExams] = useState(true);
  const [includeSubmittedOfficial, setIncludeSubmittedOfficial] = useState(false);

  // Tab 2: JSON import state
  const [jsonText, setJsonText] = useState('');
  const [importGrade, setImportGrade] = useState(defaultGrade || 'Toán 9');
  const [importChapter, setImportChapter] = useState(defaultChapter || 'Học kỳ 1');
  const [importLesson, setImportLesson] = useState(defaultLesson);
  const [importQuestionType, setImportQuestionType] = useState(defaultQuestionType);
  const [forceDynamicAll, setForceDynamicAll] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    if (editingRecord) {
      setActiveTab('single');
      setGrade(editingRecord.grade || 'Toán 9');
      setChapter(editingRecord.chapter || '');
      setLesson(editingRecord.lesson === 'Chung' ? '' : editingRecord.lesson || '');
      setQuestionType(
        editingRecord.questionType && editingRecord.questionType !== 'Mặc định'
          ? editingRecord.questionType
          : '',
      );
      setType(editingRecord.type);
      setDifficulty(editingRecord.difficulty);
      setIsDynamic(Boolean(editingRecord.isDynamic));
      setQuestion(editingRecord.question || '');
      setOptionA(editingRecord.option_a || '');
      setOptionB(editingRecord.option_b || '');
      setOptionC(editingRecord.option_c || '');
      setOptionD(editingRecord.option_d || '');
      setCorrectOption(editingRecord.correct_option || '');
      setExplanation(editingRecord.explanation || '');
      setSyncLinkedExams(true);
      setIncludeSubmittedOfficial(false);
      return;
    }

    setActiveTab(initialTab);
    setGrade(defaultGrade || 'Toán 9');
    setChapter(defaultChapter || 'Học kỳ 1');
    setLesson(defaultLesson);
    setQuestionType(defaultQuestionType);
    setType('mcq');
    setDifficulty('medium');
    setIsDynamic(false);
    setQuestion('');
    setOptionA('');
    setOptionB('');
    setOptionC('');
    setOptionD('');
    setCorrectOption('A');
    setExplanation('');

    setImportGrade(defaultGrade || 'Toán 9');
    setImportChapter(defaultChapter || 'Học kỳ 1');
    setImportLesson(defaultLesson);
    setImportQuestionType(defaultQuestionType);
  }, [
    isOpen,
    editingRecord,
    initialTab,
    defaultGrade,
    defaultChapter,
    defaultLesson,
    defaultQuestionType,
  ]);

  const chapterSuggestions = useMemo(() => {
    const merged = new Set<string>([...D1_BANK_TERMS, ...existingChapters]);
    return [...merged].filter(Boolean);
  }, [existingChapters]);

  const gradeOptions = useMemo(() => {
    const merged = new Set<string>([...D1_BANK_GRADES, ...existingGrades]);
    if (grade.trim()) merged.add(grade.trim());
    if (importGrade.trim()) merged.add(importGrade.trim());
    return [...merged].filter(Boolean);
  }, [existingGrades, grade, importGrade]);

  const detectedDynamicTokens = useMemo(
    () =>
      isDynamicQuestionTemplate({
        question,
        option_a: optionA,
        option_b: optionB,
        option_c: optionC,
        option_d: optionD,
        correct_option: correctOption,
        explanation,
      }),
    [question, optionA, optionB, optionC, optionD, correctOption, explanation],
  );

  const effectiveDynamic = isDynamic || detectedDynamicTokens;

  const dynamicPreview = useMemo(() => {
    if (!effectiveDynamic || !question.trim()) return null;
    try {
      void previewTick;
      return processDynamicQuestion({
        question,
        option_a: optionA,
        option_b: optionB,
        option_c: optionC,
        option_d: optionD,
        correct_option: correctOption,
        explanation,
        isDynamic: true,
      });
    } catch {
      return null;
    }
  }, [
    effectiveDynamic,
    question,
    optionA,
    optionB,
    optionC,
    optionD,
    correctOption,
    explanation,
    previewTick,
  ]);

  const parsedJson = useMemo(() => {
    if (!jsonText.trim()) return null;
    return parseD1BankImportJson(jsonText);
  }, [jsonText]);

  const applySuggestedMetadata = (raw: string) => {
    const res = parseD1BankImportJson(raw);
    if (res.suggestedGrade) setImportGrade(res.suggestedGrade);
    if (res.suggestedChapter) setImportChapter(res.suggestedChapter);
  };

  const handleJsonFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
    setError('');
    applySuggestedMetadata(text);
  };

  if (!isOpen) return null;

  const handleSingleSubmit = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');

    if (!question.trim()) {
      setError('Vui lòng nhập nội dung câu hỏi.');
      return;
    }
    if (type === 'sa' && !correctOption.trim()) {
      setError('Câu trả lời ngắn cần nhập đáp án đúng.');
      return;
    }

    setBusy(true);
    try {
      const normalizedCorrect =
        type === 'msq'
          ? normalizeMsqCorrectOption(correctOption)
          : type === 'mcq' && /^[a-d]$/i.test(correctOption.trim())
            ? correctOption.trim().toUpperCase()
            : correctOption.trim();

      if (editingRecord) {
        const nextGrade = grade.trim() || 'Toán 12';
        const nextChapter = chapter.trim();
        const nextLesson = lesson.trim();
        const nextQuestionType = questionType.trim();
        const origGrade = (editingRecord.grade || '').trim();
        const origChapter = (editingRecord.chapter || '').trim();
        const origLesson = editingRecord.lesson === 'Chung' ? '' : (editingRecord.lesson || '').trim();
        const origQuestionType =
          editingRecord.questionType && editingRecord.questionType !== 'Mặc định'
            ? editingRecord.questionType.trim()
            : '';
        const taxonomyUnchanged =
          nextGrade === origGrade &&
          nextChapter === origChapter &&
          nextLesson === origLesson &&
          nextQuestionType === origQuestionType;

        const res = await apiRequest<{
          item: BankQuestionRecord;
          syncSummary?: BankQuestionSyncSummary;
        }>(`/api/v1/admin/bank/${encodeURIComponent(editingRecord.id)}`, {
          method: 'PUT',
          body: {
            grade: nextGrade,
            chapter: nextChapter,
            lesson: nextLesson,
            ...(nextQuestionType ? { questionType: nextQuestionType } : {}),
            ...(taxonomyUnchanged && editingRecord.questionTypeId
              ? { questionTypeId: editingRecord.questionTypeId }
              : {}),
            type,
            question: question.trim(),
            ...(type === 'mcq' || type === 'msq'
              ? {
                  option_a: optionA,
                  option_b: optionB,
                  option_c: optionC,
                  option_d: optionD,
                }
              : {}),
            correct_option: normalizedCorrect,
            explanation: explanation.trim(),
            difficulty,
            is_dynamic: effectiveDynamic,
            syncLinkedExams,
            includeSubmittedOfficial,
          },
        });
        onUpdated?.(res.item, res.syncSummary);
        onClose();
        return;
      }

      const res = await apiRequest<{ insertedCount: number }>('/api/v1/admin/bank', {
        method: 'POST',
        body: {
          scope: bankScope,
          grade: grade.trim() || 'Toán 9',
          chapter: chapter.trim(),
          lesson: lesson.trim(),
          ...(questionType.trim() ? { questionType: questionType.trim() } : {}),
          questions: [
            {
              type,
              question: question.trim(),
              ...(type === 'mcq' || type === 'msq'
                ? {
                    option_a: optionA,
                    option_b: optionB,
                    option_c: optionC,
                    option_d: optionD,
                  }
                : {}),
              correct_option: normalizedCorrect,
              explanation: explanation.trim(),
              difficulty,
              is_dynamic: effectiveDynamic,
            },
          ],
        },
      });

      setQuestion('');
      setOptionA('');
      setOptionB('');
      setOptionC('');
      setOptionD('');
      setExplanation('');
      setIsDynamic(false);
      onSaved({ insertedCount: res.insertedCount, targetGrade: grade.trim() || 'Toán 9' });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : editingRecord
            ? `Không thể cập nhật câu hỏi trong ${bankLabel}.`
            : `Không thể lưu câu hỏi vào ${bankLabel}.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleJsonImportSubmit = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');

    if (!jsonText.trim()) {
      setError('Vui lòng chọn file .json hoặc dán nội dung JSON.');
      return;
    }

    const parsed = parseD1BankImportJson(jsonText);
    if (parsed.questions.length === 0) {
      setError(parsed.warnings[0] || 'Không đọc được câu hỏi hợp lệ từ JSON.');
      return;
    }

    const payload = {
      ...buildD1BankImportPayload(parsed, {
        grade: importGrade,
        chapter: importChapter,
        lesson: importLesson,
        questionType: importQuestionType,
        forceDynamicAll,
      }),
      scope: bankScope,
    };

    setBusy(true);
    try {
      const res = await apiRequest<{ insertedCount: number }>('/api/v1/admin/bank', {
        method: 'POST',
        body: payload,
      });
      setJsonText('');
      onSaved({ insertedCount: res.insertedCount, targetGrade: payload.grade });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Không thể import câu hỏi JSON vào ${bankLabel}.`,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={
        isEditing ? `Sửa câu hỏi ${bankLabel}` : `Thêm câu hỏi hoặc Import JSON vào ${bankLabel}`
      }
    >
      <div className="admin-modal" style={{ maxWidth: 820 }}>
        <div className="admin-modal__head">
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
              {isEditing
                ? `✏️ Sửa câu hỏi ${bankLabel} (ID: ${editingRecord?.id})`
                : isTeacherBank
                  ? `👩‍🏫 Thêm câu hỏi vào ${bankLabel}`
                  : `☁️ Thêm câu hỏi vào ${bankLabel}`}
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
              Hỗ trợ câu hỏi tĩnh, <strong>Câu động</strong> (<code>!a:1:9!</code>,{' '}
              <code>{'{tinh: ...}'}</code>)
              {isEditing ? '.' : ' và Import JSON hàng loạt theo mẫu chuẩn.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            aria-label="Đóng"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {!isEditing && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <button
              type="button"
              className={`admin-btn ${activeTab === 'single' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
              onClick={() => {
                setActiveTab('single');
                setError('');
              }}
            >
              <Plus size={15} /> Nhập 1 câu hỏi
            </button>
            <button
              type="button"
              className={`admin-btn ${activeTab === 'json' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
              onClick={() => {
                setActiveTab('json');
                setError('');
              }}
            >
              <FileJson size={15} /> Import JSON (File / Dán)
            </button>
          </div>
        )}

        {error && <div className="admin-alert is-error">{error}</div>}

        {isEditing || activeTab === 'single' ? (
          <form
            onSubmit={(e) => void handleSingleSubmit(e)}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
          >
            <div className="admin-form-grid">
              <label className="admin-field">
                Cấp lớp / Môn
                {isTeacherBank ? (
                  <>
                    <input
                      type="text"
                      list="d1-grade-options"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      placeholder="VD: Toán 9, Ôn thi vào 10, Toán 12..."
                    />
                    <datalist id="d1-grade-options">
                      {gradeOptions.map((g) => (
                        <option key={g} value={g} />
                      ))}
                    </datalist>
                  </>
                ) : (
                  <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                    {gradeOptions.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                )}
              </label>

              <label className="admin-field">
                Chương / Chuyên đề / Kỳ thi
                <input
                  type="text"
                  list="d1-term-options"
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  placeholder="VD: Học kỳ 1, Chuyên đề Căn thức, Đề thi thử..."
                />
                <datalist id="d1-term-options">
                  {chapterSuggestions.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </label>

              <label className="admin-field">
                Bài học / Chủ đề
                <input
                  type="text"
                  list="d1-lesson-options"
                  value={lesson}
                  onChange={(e) => setLesson(e.target.value)}
                  placeholder="VD: Căn bậc hai & Căn bậc ba"
                />
                <datalist id="d1-lesson-options">
                  {existingLessons.map((l) => (
                    <option key={l} value={l} />
                  ))}
                </datalist>
              </label>

              <label className="admin-field">
                Dạng toán (tuỳ chọn)
                <input
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value)}
                  placeholder="VD: toan-9-hk1-can-bac-hai"
                />
              </label>

              <label className="admin-field">
                Loại câu
                <select
                  value={type}
                  onChange={(e) => {
                    const next = e.target.value as ExamQuestionType;
                    setType(next);
                    if (!isEditing) {
                      if (next === 'mcq') setCorrectOption('A');
                      else if (next === 'msq') setCorrectOption('a,b');
                      else setCorrectOption('');
                    }
                  }}
                >
                  <option value="mcq">Trắc nghiệm (MCQ)</option>
                  <option value="msq">Đúng / Sai (MSQ)</option>
                  <option value="sa">Trả lời ngắn (SA)</option>
                  <option value="tl">Tự luận (TL)</option>
                </select>
              </label>

              <label className="admin-field">
                Mức độ
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as ExamDifficulty)}
                >
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>
              </label>
            </div>

            {/* Dynamic Question Toggle Bar */}
            <div className={`qb-dynamic-box ${effectiveDynamic ? 'is-active' : ''}`}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <button
                  type="button"
                  aria-pressed={effectiveDynamic}
                  className={`qb-dynamic-toggle ${effectiveDynamic ? 'is-active' : ''}`}
                  onClick={() => setIsDynamic((v) => !v)}
                >
                  <Sparkles size={15} />
                  <span>{effectiveDynamic ? '✨ Câu động: ĐANG BẬT' : '✨ Câu động'}</span>
                </button>
                <span style={{ fontSize: '0.78rem', color: '#475569' }}>
                  {detectedDynamicTokens
                    ? 'Đã tự động phát hiện biến động trong nội dung.'
                    : 'Bật để tạo câu hỏi tự động thay đổi số mỗi lần làm bài.'}
                </span>
              </div>

              {effectiveDynamic && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.4rem',
                    marginTop: '0.55rem',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#4c1d95' }}>
                    Chèn nhanh:
                  </span>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    style={{ padding: '0.22rem 0.55rem', fontSize: '0.75rem' }}
                    onClick={() => setQuestion((prev) => `${prev}${prev ? ' ' : ''}!a:2:9!`)}
                  >
                    + !a:2:9!
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    style={{ padding: '0.22rem 0.55rem', fontSize: '0.75rem' }}
                    onClick={() => setQuestion((prev) => `${prev}${prev ? ' ' : ''}!b(2,3,5,7)!`)}
                  >
                    + !b(2,3,5,7)!
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    style={{ padding: '0.22rem 0.55rem', fontSize: '0.75rem' }}
                    onClick={() =>
                      setQuestion((prev) => `${prev}${prev ? ' ' : ''}{tinh: !a!+!b!}`)
                    }
                  >
                    + {'{tinh: !a!+!b!}'}
                  </button>
                </div>
              )}
            </div>

            <label className="admin-field">
              Nội dung câu hỏi
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="VD: Tìm nghiệm của phương trình $!a:2:9!x - !b:1:8! = 0$..."
              />
            </label>

            {(type === 'mcq' || type === 'msq') && (
              <div className="admin-form-grid">
                <label className="admin-field">
                  {type === 'msq' ? 'Ý a)' : 'Đáp án A'}
                  <input value={optionA} onChange={(e) => setOptionA(e.target.value)} />
                </label>
                <label className="admin-field">
                  {type === 'msq' ? 'Ý b)' : 'Đáp án B'}
                  <input value={optionB} onChange={(e) => setOptionB(e.target.value)} />
                </label>
                <label className="admin-field">
                  {type === 'msq' ? 'Ý c)' : 'Đáp án C'}
                  <input value={optionC} onChange={(e) => setOptionC(e.target.value)} />
                </label>
                <label className="admin-field">
                  {type === 'msq' ? 'Ý d)' : 'Đáp án D'}
                  <input value={optionD} onChange={(e) => setOptionD(e.target.value)} />
                </label>
              </div>
            )}

            <div className="admin-form-grid">
              <label className="admin-field">
                Đáp án đúng
                <input
                  value={correctOption}
                  onChange={(e) => setCorrectOption(e.target.value)}
                  placeholder={
                    type === 'mcq'
                      ? 'A, B, C hoặc D'
                      : type === 'msq'
                        ? 'VD: a,c hoặc A,B,C,D'
                        : type === 'sa'
                          ? 'VD: 8 hoặc {tinh: !a!+!b!}'
                          : 'Gợi ý chấm tự luận (tuỳ chọn)'
                  }
                />
              </label>
            </div>

            <label className="admin-field">
              Lời giải chi tiết
              <textarea
                rows={2}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Nhập lời giải (hỗ trợ LaTeX $...$)..."
              />
            </label>

            {effectiveDynamic && dynamicPreview && (
              <div className="qb-dynamic-vars">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '0.4rem',
                  }}
                >
                  <strong style={{ fontSize: '0.82rem' }}>
                    Xem trước biến số sinh ngẫu nhiên:
                  </strong>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.76rem' }}
                    onClick={() => setPreviewTick((t) => t + 1)}
                  >
                    <RefreshCw size={12} /> Tạo lại biến số
                  </button>
                </div>
                <ExamMathContent content={dynamicPreview.question} />
              </div>
            )}

            {isEditing && (
              <div
                style={{
                  padding: '0.65rem 0.8rem',
                  borderRadius: '0.65rem',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                  fontSize: '0.82rem',
                }}
              >
                <label
                  style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}
                >
                  <input
                    type="checkbox"
                    checked={syncLinkedExams}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setSyncLinkedExams(next);
                      if (!next) setIncludeSubmittedOfficial(false);
                    }}
                  />
                  Tự động đồng bộ cập nhật vào các đề thi đang sử dụng câu hỏi này (an toàn cho đề
                  luyện tập &amp; đề chưa có bài nộp)
                </label>
                {syncLinkedExams && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      marginLeft: '1.3rem',
                      color: '#475569',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={includeSubmittedOfficial}
                      onChange={(e) => setIncludeSubmittedOfficial(e.target.checked)}
                    />
                    Bao gồm cả đề chính thức đã có học sinh nộp bài (chỉ cập nhật nội dung tại chỗ,
                    giữ nguyên thứ tự câu)
                  </label>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
                {isEditing ? <Pencil size={15} /> : <Plus size={15} />}{' '}
                {busy ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : `Lưu vào ${bankLabel}`}
              </button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={(e) => void handleJsonImportSubmit(e)}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                <label className="admin-btn admin-btn-primary" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Chọn file .json
                  <input
                    type="file"
                    accept=".json,application/json"
                    hidden
                    onChange={(e) => void handleJsonFileUpload(e)}
                  />
                </label>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => {
                    setJsonText(D1_SAMPLE_JSON_TEMPLATE);
                    setError('');
                    applySuggestedMetadata(D1_SAMPLE_JSON_TEMPLATE);
                  }}
                >
                  <FileJson size={14} /> Dán JSON mẫu (toan-9-hk1)
                </button>
                {jsonText && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => {
                      setJsonText('');
                      setError('');
                    }}
                  >
                    Xóa nội dung
                  </button>
                )}
              </div>
              <span style={{ fontSize: '0.78rem', color: '#4f685d' }}>
                Hỗ trợ file dạng <code>{'{ "title": "...", "questions": [...] }'}</code> hoặc mảng{' '}
                <code>[...]</code>
              </span>
            </div>

            <textarea
              rows={8}
              value={jsonText}
              onChange={(e) => {
                const next = e.target.value;
                setJsonText(next);
                setError('');
                if (!jsonText.trim() && next.trim()) {
                  applySuggestedMetadata(next);
                }
              }}
              placeholder='Dán nội dung JSON từ file mẫu (VD: toan-9-hk1-2026.json) hoặc bấm "Chọn file .json"...'
              style={{
                width: '100%',
                padding: '0.65rem 0.8rem',
                borderRadius: '0.7rem',
                border: '1.5px solid #c4dfcf',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: '0.79rem',
                lineHeight: 1.45,
              }}
            />

            <div className="admin-form-grid">
              <label className="admin-field">
                Lưu vào Cấp lớp / Môn
                {isTeacherBank ? (
                  <>
                    <input
                      type="text"
                      list="d1-import-grade-options"
                      value={importGrade}
                      onChange={(e) => setImportGrade(e.target.value)}
                      placeholder="VD: Toán 9, Ôn thi vào 10, Toán 12..."
                    />
                    <datalist id="d1-import-grade-options">
                      {gradeOptions.map((g) => (
                        <option key={g} value={g} />
                      ))}
                    </datalist>
                  </>
                ) : (
                  <select value={importGrade} onChange={(e) => setImportGrade(e.target.value)}>
                    {D1_BANK_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                )}
              </label>

              <label className="admin-field">
                Chương / Chuyên đề / Kỳ thi
                <input
                  type="text"
                  list="d1-import-terms"
                  value={importChapter}
                  onChange={(e) => setImportChapter(e.target.value)}
                  placeholder="VD: Học kỳ 1, Chuyên đề Căn thức, Đề thi thử..."
                />
                <datalist id="d1-import-terms">
                  {chapterSuggestions.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </label>

              <label className="admin-field">
                Bài học mặc định (để trống = tự lấy theo <code>dang_toan</code>)
                <input
                  type="text"
                  list="d1-import-lessons"
                  value={importLesson}
                  onChange={(e) => setImportLesson(e.target.value)}
                  placeholder="VD: Tự động ánh xạ từ dang_toan"
                />
                <datalist id="d1-import-lessons">
                  {existingLessons.map((l) => (
                    <option key={l} value={l} />
                  ))}
                </datalist>
              </label>

              <label className="admin-field">
                Dạng toán mặc định (để trống = giữ <code>dang_toan</code> từng câu)
                <input
                  value={importQuestionType}
                  onChange={(e) => setImportQuestionType(e.target.value)}
                  placeholder="Để trống để giữ nguyên dang_toan"
                />
              </label>
            </div>

            <label className="qb-check-label" style={{ width: 'fit-content' }}>
              <input
                type="checkbox"
                checked={forceDynamicAll}
                onChange={(e) => setForceDynamicAll(e.target.checked)}
              />
              <Sparkles size={14} style={{ color: '#6d28d9' }} />
              Đánh dấu tất cả câu import là <strong>Câu động</strong>
            </label>

            {parsedJson && (
              <div className="qb-import-preview">
                {parsedJson.questions.length > 0 ? (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        alignItems: 'center',
                      }}
                    >
                      <strong style={{ color: '#15803d', fontSize: '0.88rem' }}>
                        ✓ Nhận diện được {parsedJson.counts.total} câu hỏi hợp lệ
                        {parsedJson.title ? ` — "${parsedJson.title}"` : ''}
                      </strong>
                      <span style={{ fontSize: '0.8rem', color: '#334155', fontWeight: 600 }}>
                        TN: {parsedJson.counts.mcq} · Đ-S: {parsedJson.counts.msq} · TLN:{' '}
                        {parsedJson.counts.sa} · TL: {parsedJson.counts.tl} · Câu động:{' '}
                        {forceDynamicAll ? parsedJson.counts.total : parsedJson.counts.dynamic}
                      </span>
                    </div>

                    {parsedJson.topicSummary.length > 0 && (
                      <div className="qb-import-topics">
                        {parsedJson.topicSummary.map((t) => (
                          <span key={t.slug} className="qb-import-topic-chip">
                            {t.lessonName} ({t.count})
                          </span>
                        ))}
                      </div>
                    )}

                    {parsedJson.warnings.length > 0 && (
                      <p style={{ margin: '0.4rem 0 0', fontSize: '0.78rem', color: '#b45309' }}>
                        {parsedJson.warnings.join(' ')}
                      </p>
                    )}
                  </>
                ) : (
                  <strong style={{ color: '#b91c1c', fontSize: '0.85rem' }}>
                    {parsedJson.warnings[0] || 'Chưa nhận diện được câu hỏi hợp lệ.'}
                  </strong>
                )}
              </div>
            )}

            {isEditing && (
              <div
                style={{
                  padding: '0.65rem 0.8rem',
                  borderRadius: '0.65rem',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                  fontSize: '0.82rem',
                }}
              >
                <label
                  style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}
                >
                  <input
                    type="checkbox"
                    checked={syncLinkedExams}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setSyncLinkedExams(next);
                      if (!next) setIncludeSubmittedOfficial(false);
                    }}
                  />
                  Tự động đồng bộ cập nhật vào các đề thi đang sử dụng câu hỏi này (an toàn cho đề
                  luyện tập &amp; đề chưa có bài nộp)
                </label>
                {syncLinkedExams && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      marginLeft: '1.3rem',
                      color: '#475569',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={includeSubmittedOfficial}
                      onChange={(e) => setIncludeSubmittedOfficial(e.target.checked)}
                    />
                    Bao gồm cả đề chính thức đã có học sinh nộp bài (chỉ cập nhật nội dung tại chỗ,
                    giữ nguyên thứ tự câu)
                  </label>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
                Hủy
              </button>
              <button
                type="submit"
                className="admin-btn admin-btn-primary"
                disabled={busy || !parsedJson || parsedJson.questions.length === 0}
              >
                <Upload size={15} />{' '}
                {busy
                  ? 'Đang import...'
                  : `Import ${parsedJson?.questions.length ?? 0} câu vào ${bankLabel}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
