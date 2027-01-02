import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import type { ExamQuestion } from '@toan1/shared';
import { FileJson, Upload, Wrench } from 'lucide-react';
import { validateJsonContent } from '../../../lib/cong-cu/quizJsonValidator';
import {
  D1_BANK_GRADES,
  detectGradeAndChapterFromText,
  parseD1BankImportJson,
} from '../../../lib/exam/d1BankImport';
import { parseLenientQuizJson } from '../../../lib/exam/lenientQuizParser';
import {
  fetchQuizBankChapters,
  fetchQuizBankLessons,
  fetchQuizBankQuestionTypes,
  fetchQuizBankSubjects,
  type QuizBankChapter,
  type QuizBankLesson,
  type QuizBankQuestionType,
  type QuizBankSubject,
} from '../../../lib/exam/quizbankApi';
import type { JsonBankImportDraft } from '../ExamDraftEditor';

interface JsonSourcePanelProps {
  isAdmin?: boolean;
  bankImportOptions: JsonBankImportDraft;
  onBankImportOptionsChange: (next: JsonBankImportDraft) => void;
  onImportQuestions: (questions: ExamQuestion[], titleHint: string, gradeHint: string) => void;
}

function normalizeTextKey(value: string): string {
  return value.trim().toLowerCase();
}

export function JsonSourcePanel({
  isAdmin = false,
  bankImportOptions,
  onBankImportOptionsChange,
  onImportQuestions,
}: JsonSourcePanelProps) {
  const [jsonText, setJsonText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [status, setStatus] = useState<{
    type: 'success' | 'warning' | 'error';
    msg: string;
  } | null>(null);

  const [subjects, setSubjects] = useState<QuizBankSubject[]>([]);
  const [chapters, setChapters] = useState<QuizBankChapter[]>([]);
  const [lessons, setLessons] = useState<QuizBankLesson[]>([]);
  const [questionTypes, setQuestionTypes] = useState<QuizBankQuestionType[]>([]);

  useEffect(() => {
    let active = true;
    fetchQuizBankSubjects()
      .then((rows) => {
        if (active) setSubjects(rows);
      })
      .catch(() => {
        /* ignore taxonomy preload error */
      });
    return () => {
      active = false;
    };
  }, []);

  const gradeOptions = useMemo(() => {
    const merged = new Set<string>([...D1_BANK_GRADES]);
    for (const s of subjects) {
      if (s.name?.trim()) merged.add(s.name.trim());
    }
    if (bankImportOptions.grade.trim()) {
      merged.add(bankImportOptions.grade.trim());
    }
    return [...merged];
  }, [subjects, bankImportOptions.grade]);

  const matchedSubject = useMemo(() => {
    const target = normalizeTextKey(bankImportOptions.grade);
    if (!target) return null;
    const byName = subjects.find((s) => normalizeTextKey(s.name) === target);
    if (byName) return byName;
    const numMatch = /\b(1[0-2]|[1-9])\b/.exec(target);
    if (numMatch?.[1]) {
      const gradeNum = Number(numMatch[1]);
      return subjects.find((s) => s.grade === gradeNum) ?? null;
    }
    return null;
  }, [subjects, bankImportOptions.grade]);

  useEffect(() => {
    if (!matchedSubject) {
      setChapters([]);
      return;
    }
    let active = true;
    fetchQuizBankChapters(matchedSubject.id)
      .then((rows) => {
        if (active) setChapters(rows);
      })
      .catch(() => {
        if (active) setChapters([]);
      });
    return () => {
      active = false;
    };
  }, [matchedSubject?.id]);

  const matchedChapter = useMemo(() => {
    const target = normalizeTextKey(bankImportOptions.chapter);
    if (!target) return null;
    return chapters.find((c) => normalizeTextKey(c.name) === target) ?? null;
  }, [chapters, bankImportOptions.chapter]);

  useEffect(() => {
    if (!matchedChapter) {
      setLessons([]);
      return;
    }
    let active = true;
    fetchQuizBankLessons(matchedChapter.id)
      .then((rows) => {
        if (active) setLessons(rows);
      })
      .catch(() => {
        if (active) setLessons([]);
      });
    return () => {
      active = false;
    };
  }, [matchedChapter?.id]);

  const matchedLesson = useMemo(() => {
    const target = normalizeTextKey(bankImportOptions.lesson);
    if (!target) return null;
    return lessons.find((l) => normalizeTextKey(l.name) === target) ?? null;
  }, [lessons, bankImportOptions.lesson]);

  useEffect(() => {
    if (!matchedLesson) {
      setQuestionTypes([]);
      return;
    }
    let active = true;
    fetchQuizBankQuestionTypes(matchedLesson.id)
      .then((rows) => {
        if (active) setQuestionTypes(rows);
      })
      .catch(() => {
        if (active) setQuestionTypes([]);
      });
    return () => {
      active = false;
    };
  }, [matchedLesson?.id]);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setUploadedFileName(file.name);
    setJsonText(text);
    setStatus(null);
  };

  const handleParseAndLoad = (lenient: boolean) => {
    if (!jsonText.trim()) {
      setStatus({ type: 'error', msg: 'Vui lòng tải file .json hoặc dán nội dung JSON.' });
      return;
    }

    if (!lenient) {
      const check = validateJsonContent(jsonText);
      if (!check.isValid) {
        setStatus({
          type: 'error',
          msg: `${check.message}${check.suggestion ? ` — ${check.suggestion}` : ''}`,
        });
        return;
      }
    }

    const recovered = parseLenientQuizJson(jsonText);
    if (recovered.questions.length === 0) {
      setStatus({ type: 'error', msg: recovered.warnings[0] || 'Không đọc được câu hỏi từ JSON.' });
      return;
    }

    const firstDangToan = recovered.questions.find((q) => q.dang_toan)?.dang_toan ?? '';
    const titleDetection = detectGradeAndChapterFromText(recovered.title);
    const dangDetection = detectGradeAndChapterFromText(firstDangToan);
    const detectedGrade = titleDetection.grade ?? dangDetection.grade;
    const detectedChapter = titleDetection.chapter ?? dangDetection.chapter;
    const gradeMatch = detectedGrade ? /\b(1[0-2]|[1-9])\b/.exec(detectedGrade) : null;
    const resolvedGradeHint = gradeMatch?.[1] ? `Lớp ${gradeMatch[1]}` : 'Khác';
    const resolvedBankGrade = gradeMatch?.[1] ? `Toán ${gradeMatch[1]}` : '';

    setStatus({
      type: recovered.rawParsedSuccessfully ? 'success' : 'warning',
      msg: `Đã nạp ${recovered.questions.length} câu hỏi.${
        recovered.warnings.length ? ` ${recovered.warnings.join(' ')}` : ''
      }`,
    });

    const explicitJsonTitle = parseD1BankImportJson(jsonText).title.trim();
    const resolvedSource = (uploadedFileName.trim() || explicitJsonTitle).slice(0, 200);

    const nextBankOptions: JsonBankImportDraft = {
      ...bankImportOptions,
      grade:
        resolvedBankGrade &&
        (!bankImportOptions.grade.trim() || bankImportOptions.grade === 'Toán 12')
          ? resolvedBankGrade
          : bankImportOptions.grade,
      chapter:
        !bankImportOptions.chapter.trim() && detectedChapter
          ? detectedChapter
          : bankImportOptions.chapter,
      lesson:
        !bankImportOptions.lesson.trim() && recovered.title.trim()
          ? recovered.title.trim()
          : bankImportOptions.lesson,
      source: resolvedSource,
    };
    onBankImportOptionsChange(nextBankOptions);
    onImportQuestions(recovered.questions, recovered.title, resolvedGradeHint);
  };

  return (
    <div className="admin-card">
      <div className="admin-q-head">
        <div>
          <h3
            style={{
              margin: 0,
              fontSize: '1.05rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <FileJson size={18} /> Nhập đề từ File JSON
          </h3>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
            Hỗ trợ file JSON chuẩn hoặc phục hồi JSON có lỗi escape LaTeX / dấu phẩy thừa.
          </p>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#166534' }}>
            {bankImportOptions.enabled ? (
              <>
                Sau khi bấm <strong>Xuất bản đề lên D1</strong>, các câu hỏi JSON sẽ tự động ghi vào{' '}
                <strong>{isAdmin ? 'Ngân hàng D1' : 'Ngân hàng GV (cá nhân)'}</strong> theo Lớp,
                Chương, Bài và Dạng đã chọn bên dưới.
              </>
            ) : (
              <>
                Đang tắt ghi ngân hàng (chỉ tạo đề thi). Tích chọn bên dưới để lưu các câu hỏi vào{' '}
                <strong>{isAdmin ? 'Ngân hàng D1' : 'Ngân hàng GV'}</strong>.
              </>
            )}
          </p>
        </div>

        <label className="admin-btn admin-btn-secondary">
          <Upload size={14} /> Chọn file .json
          <input
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => void handleFile(e)}
          />
        </label>
      </div>

      {status && (
        <div
          className={`admin-alert ${
            status.type === 'error'
              ? 'is-error'
              : status.type === 'warning'
                ? 'is-warning'
                : 'is-success'
          }`}
        >
          {status.msg}
        </div>
      )}

      <label className="admin-field" style={{ marginBottom: '0.8rem' }}>
        Nội dung JSON đề thi
        <textarea
          rows={9}
          value={jsonText}
          onChange={(e) => {
            const next = e.target.value;
            setJsonText(next);
            if (!next.trim()) setUploadedFileName('');
          }}
          placeholder='{"title":"Đề Toán 12","questions":[{"type":"mcq","question":"...","option_a":"...","option_b":"...","option_c":"...","option_d":"...","correct_option":"A"}]}'
          style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem' }}
        />
      </label>

      <div
        style={{
          marginBottom: '0.85rem',
          padding: '0.75rem 0.9rem',
          borderRadius: 10,
          border: '1px solid #d4e7dc',
          background: bankImportOptions.enabled ? '#f2fbf5' : '#f8fbf9',
        }}
      >
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 700,
            fontSize: '0.88rem',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={bankImportOptions.enabled}
            onChange={(e) =>
              onBankImportOptionsChange({
                ...bankImportOptions,
                enabled: e.target.checked,
              })
            }
          />
          Ghi vào {isAdmin ? 'Ngân hàng D1' : 'Ngân hàng GV'}
        </label>

        {bankImportOptions.enabled && (
          <div className="admin-form-grid" style={{ marginTop: '0.75rem' }}>
            <label className="admin-field">
              Lớp
              <select
                value={bankImportOptions.grade}
                onChange={(e) =>
                  onBankImportOptionsChange({
                    ...bankImportOptions,
                    grade: e.target.value,
                  })
                }
              >
                {gradeOptions.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-field">
              Chương
              <input
                type="text"
                list="json-bank-chapters"
                value={bankImportOptions.chapter}
                onChange={(e) =>
                  onBankImportOptionsChange({
                    ...bankImportOptions,
                    chapter: e.target.value,
                  })
                }
                placeholder="Chọn hoặc nhập Chương (VD: Chương 1: Hàm số)"
              />
              <datalist id="json-bank-chapters">
                {chapters.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </label>

            <label className="admin-field">
              Bài
              <input
                type="text"
                list="json-bank-lessons"
                value={bankImportOptions.lesson}
                onChange={(e) =>
                  onBankImportOptionsChange({
                    ...bankImportOptions,
                    lesson: e.target.value,
                  })
                }
                placeholder="Chọn hoặc nhập Bài (VD: Bài 1: Đơn điệu)"
              />
              <datalist id="json-bank-lessons">
                {lessons.map((l) => (
                  <option key={l.id} value={l.name} />
                ))}
              </datalist>
            </label>

            <label className="admin-field">
              Dạng
              <input
                type="text"
                list="json-bank-question-types"
                value={bankImportOptions.questionType}
                onChange={(e) =>
                  onBankImportOptionsChange({
                    ...bankImportOptions,
                    questionType: e.target.value,
                  })
                }
                placeholder="Chọn hoặc nhập Dạng (VD: Dạng 1: Cực trị)"
              />
              <datalist id="json-bank-question-types">
                {questionTypes.map((qt) => (
                  <option key={qt.id} value={qt.name} />
                ))}
              </datalist>
            </label>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          type="button"
          className="admin-btn admin-btn-primary"
          onClick={() => handleParseAndLoad(false)}
        >
          Kiểm tra &amp; Đưa vào đề
        </button>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => handleParseAndLoad(true)}
        >
          <Wrench size={14} /> Phục hồi JSON lỗi &amp; Đưa vào đề
        </button>
      </div>
    </div>
  );
}
