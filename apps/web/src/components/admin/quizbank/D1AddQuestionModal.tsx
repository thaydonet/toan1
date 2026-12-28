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
  D1_SAMPLE_JSON_TEMPLATE,
  parseD1BankImportJson,
  type D1TreeGradeNode,
} from '../../../lib/exam/d1BankImport';
import {
  isDynamicQuestionTemplate,
  processDynamicQuestion,
} from '../../../lib/exam/dynamicQuestionEngine';
import {
  fetchQuizBankHierarchy,
  normalizeMsqCorrectOption,
  type QuizBankHierarchySubject,
} from '../../../lib/exam/quizbankApi';
import ExamMathContent from '../../exam/ExamMathContent';

const CREATE_NEW_OPTION = '__create_new__';

interface TaxonomyQTypeNode {
  id?: number;
  name: string;
}

interface TaxonomyLessonNode {
  id?: number;
  name: string;
  questionTypes: TaxonomyQTypeNode[];
}

interface TaxonomyChapterNode {
  id?: number;
  name: string;
  lessons: TaxonomyLessonNode[];
}

interface TaxonomyGradeNode {
  id?: number;
  name: string;
  chapters: TaxonomyChapterNode[];
}

function normTaxonomyName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function buildMergedTaxonomyTree(
  d1Hierarchy: readonly QuizBankHierarchySubject[],
  teacherTree: readonly D1TreeGradeNode[],
  includeTeacherTree: boolean,
): TaxonomyGradeNode[] {
  const gradeMap = new Map<string, TaxonomyGradeNode>();
  const gradeOrder: string[] = [];

  const getOrCreateGrade = (name: string, id?: number): TaxonomyGradeNode => {
    const trimmed = name.trim();
    const key = normTaxonomyName(trimmed);
    let node = gradeMap.get(key);
    if (!node) {
      node = { ...(id ? { id } : {}), name: trimmed, chapters: [] };
      gradeMap.set(key, node);
      gradeOrder.push(key);
    } else if (id && !node.id) {
      node.id = id;
    }
    return node;
  };

  const getOrCreateChapter = (
    gradeNode: TaxonomyGradeNode,
    name: string,
    id?: number,
  ): TaxonomyChapterNode => {
    const trimmed = name.trim();
    const key = normTaxonomyName(trimmed);
    let node = gradeNode.chapters.find((c) => normTaxonomyName(c.name) === key);
    if (!node) {
      node = { ...(id ? { id } : {}), name: trimmed, lessons: [] };
      gradeNode.chapters.push(node);
    } else if (id && !node.id) {
      node.id = id;
    }
    return node;
  };

  const getOrCreateLesson = (
    chapterNode: TaxonomyChapterNode,
    name: string,
    id?: number,
  ): TaxonomyLessonNode => {
    const trimmed = name.trim();
    const key = normTaxonomyName(trimmed);
    let node = chapterNode.lessons.find((l) => normTaxonomyName(l.name) === key);
    if (!node) {
      node = { ...(id ? { id } : {}), name: trimmed, questionTypes: [] };
      chapterNode.lessons.push(node);
    } else if (id && !node.id) {
      node.id = id;
    }
    return node;
  };

  const ensureQuestionType = (
    lessonNode: TaxonomyLessonNode,
    name: string,
    id?: number,
  ): void => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const key = normTaxonomyName(trimmed);
    const existing = lessonNode.questionTypes.find((qt) => normTaxonomyName(qt.name) === key);
    if (!existing) {
      lessonNode.questionTypes.push({ ...(id ? { id } : {}), name: trimmed });
    } else if (id && !existing.id) {
      existing.id = id;
    }
  };

  // 1. Seed from D1 hierarchy (preserves exact subject/chapter/lesson/question_type IDs)
  for (const subj of d1Hierarchy) {
    if (!subj.name.trim()) continue;
    const gNode = getOrCreateGrade(subj.name, subj.id);
    for (const chap of subj.chapters ?? []) {
      if (!chap.name.trim()) continue;
      const cNode = getOrCreateChapter(gNode, chap.name, chap.id);
      for (const les of chap.lessons ?? []) {
        if (!les.name.trim()) continue;
        const lNode = getOrCreateLesson(cNode, les.name, les.id);
        for (const qt of les.question_types ?? []) {
          if (!qt.name.trim()) continue;
          ensureQuestionType(lNode, qt.name, qt.id);
        }
      }
    }
  }

  // 2. For Teacher Bank, also merge teacher's own existing categories
  if (includeTeacherTree) {
    for (const g of teacherTree) {
      if (!g.name.trim() || g.name === 'Khác') continue;
      const gNode = getOrCreateGrade(g.name);
      for (const c of g.chapters) {
        if (!c.name.trim()) continue;
        const cNode = getOrCreateChapter(gNode, c.name);
        for (const l of c.lessons) {
          if (!l.name.trim()) continue;
          const lNode = getOrCreateLesson(cNode, l.name);
          for (const qt of l.questionTypes) {
            if (!qt.name.trim()) continue;
            ensureQuestionType(lNode, qt.name);
          }
        }
      }
    }
  }

  // 3. Ensure standard D1 grades are always selectable even if empty
  for (const standardGrade of D1_BANK_GRADES) {
    getOrCreateGrade(standardGrade);
  }

  return gradeOrder.map((key) => gradeMap.get(key)!);
}

interface ResolvedTaxonomySelection {
  gradeNode?: TaxonomyGradeNode;
  chapterNode?: TaxonomyChapterNode;
  lessonNode?: TaxonomyLessonNode;
  questionTypeNode?: TaxonomyQTypeNode;
  subjectId?: number;
  chapterId?: number;
  lessonId?: number;
  questionTypeId?: number;
}

function resolveTaxonomySelection(
  tree: readonly TaxonomyGradeNode[],
  grade: string,
  chapter: string,
  lesson: string,
  questionType: string,
): ResolvedTaxonomySelection {
  const gKey = normTaxonomyName(grade);
  const gradeNode = gKey ? tree.find((g) => normTaxonomyName(g.name) === gKey) : undefined;
  const cKey = normTaxonomyName(chapter);
  const chapterNode =
    gradeNode && cKey
      ? gradeNode.chapters.find((c) => normTaxonomyName(c.name) === cKey)
      : undefined;
  const lKey = normTaxonomyName(lesson);
  const lessonNode =
    chapterNode && lKey
      ? chapterNode.lessons.find((l) => normTaxonomyName(l.name) === lKey)
      : undefined;
  const qtKey = normTaxonomyName(questionType);
  const questionTypeNode =
    lessonNode && qtKey
      ? lessonNode.questionTypes.find((qt) => normTaxonomyName(qt.name) === qtKey)
      : undefined;

  return {
    gradeNode,
    chapterNode,
    lessonNode,
    questionTypeNode,
    subjectId: gradeNode?.id,
    chapterId: chapterNode?.id,
    lessonId: lessonNode?.id,
    questionTypeId: questionTypeNode?.id,
  };
}

interface BankTaxonomyFieldsProps {
  mode: 'single' | 'json';
  bankLabel: string;
  allowCustomGrade: boolean;
  tree: readonly TaxonomyGradeNode[];
  loadingHierarchy: boolean;
  grade: string;
  chapter: string;
  lesson: string;
  questionType: string;
  onChangeGrade: (next: string) => void;
  onChangeChapter: (next: string) => void;
  onChangeLesson: (next: string) => void;
  onChangeQuestionType: (next: string) => void;
}

function BankTaxonomyFields({
  mode,
  bankLabel,
  allowCustomGrade,
  tree,
  loadingHierarchy,
  grade,
  chapter,
  lesson,
  questionType,
  onChangeGrade,
  onChangeChapter,
  onChangeLesson,
  onChangeQuestionType,
}: BankTaxonomyFieldsProps) {
  const [customGradeMode, setCustomGradeMode] = useState(false);
  const [customChapterMode, setCustomChapterMode] = useState(false);
  const [customLessonMode, setCustomLessonMode] = useState(false);
  const [customQTypeMode, setCustomQTypeMode] = useState(false);

  const resolved = useMemo(
    () => resolveTaxonomySelection(tree, grade, chapter, lesson, questionType),
    [tree, grade, chapter, lesson, questionType],
  );

  const chapterOptions = resolved.gradeNode?.chapters ?? [];
  const lessonOptions = resolved.chapterNode?.lessons ?? [];
  const questionTypeOptions = resolved.lessonNode?.questionTypes ?? [];

  const isGradeCustom = customGradeMode || (Boolean(grade.trim()) && !resolved.gradeNode);
  const isChapterCustom = customChapterMode || (Boolean(chapter.trim()) && !resolved.chapterNode);
  const isLessonCustom = customLessonMode || (Boolean(lesson.trim()) && !resolved.lessonNode);
  const isQTypeCustom =
    customQTypeMode || (Boolean(questionType.trim()) && !resolved.questionTypeNode);

  const handleGradeSelect = (val: string) => {
    if (val === CREATE_NEW_OPTION) {
      setCustomGradeMode(true);
      onChangeGrade('');
      setCustomChapterMode(false);
      setCustomLessonMode(false);
      setCustomQTypeMode(false);
      onChangeChapter('');
      onChangeLesson('');
      onChangeQuestionType('');
      return;
    }
    setCustomGradeMode(false);
    onChangeGrade(val);

    const nextGradeNode = tree.find((g) => normTaxonomyName(g.name) === normTaxonomyName(val));
    const chapterStillValid = Boolean(
      nextGradeNode?.chapters.some((c) => normTaxonomyName(c.name) === normTaxonomyName(chapter)),
    );
    if (!chapterStillValid) {
      setCustomChapterMode(false);
      setCustomLessonMode(false);
      setCustomQTypeMode(false);
      onChangeChapter(nextGradeNode?.chapters[0]?.name ?? '');
      onChangeLesson('');
      onChangeQuestionType('');
    }
  };

  const handleChapterSelect = (val: string) => {
    if (val === CREATE_NEW_OPTION) {
      setCustomChapterMode(true);
      onChangeChapter('');
      setCustomLessonMode(false);
      setCustomQTypeMode(false);
      onChangeLesson('');
      onChangeQuestionType('');
      return;
    }
    setCustomChapterMode(false);
    onChangeChapter(val);

    const nextChapterNode = chapterOptions.find(
      (c) => normTaxonomyName(c.name) === normTaxonomyName(val),
    );
    const lessonStillValid = Boolean(
      nextChapterNode?.lessons.some((l) => normTaxonomyName(l.name) === normTaxonomyName(lesson)),
    );
    if (!lessonStillValid) {
      setCustomLessonMode(false);
      setCustomQTypeMode(false);
      onChangeLesson('');
      onChangeQuestionType('');
    }
  };

  const handleLessonSelect = (val: string) => {
    if (val === CREATE_NEW_OPTION) {
      setCustomLessonMode(true);
      onChangeLesson('');
      setCustomQTypeMode(false);
      onChangeQuestionType('');
      return;
    }
    setCustomLessonMode(false);
    onChangeLesson(val);

    const nextLessonNode = lessonOptions.find(
      (l) => normTaxonomyName(l.name) === normTaxonomyName(val),
    );
    const qtStillValid = Boolean(
      nextLessonNode?.questionTypes.some(
        (qt) => normTaxonomyName(qt.name) === normTaxonomyName(questionType),
      ),
    );
    if (!qtStillValid) {
      setCustomQTypeMode(false);
      onChangeQuestionType('');
    }
  };

  const handleQTypeSelect = (val: string) => {
    if (val === CREATE_NEW_OPTION) {
      setCustomQTypeMode(true);
      onChangeQuestionType('');
      return;
    }
    setCustomQTypeMode(false);
    onChangeQuestionType(val);
  };

  const gradeLabel = grade.trim() || 'Chưa chọn lớp';
  const chapterLabel = chapter.trim() || 'Chung';
  const lessonLabel =
    lesson.trim() || (mode === 'json' ? 'Tự động theo JSON (dang_toan)' : 'Chung');
  const qTypeLabel =
    questionType.trim() || (mode === 'json' ? 'Giữ nguyên dang_toan' : 'Mặc định');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
      <div className="admin-form-grid">
        {/* 1. Lớp / Môn */}
        <label className="admin-field">
          {mode === 'json' ? 'Lưu vào Lớp / Môn' : 'Lớp / Môn'}
          <select
            value={isGradeCustom ? CREATE_NEW_OPTION : (resolved.gradeNode?.name ?? '')}
            onChange={(e) => handleGradeSelect(e.target.value)}
            disabled={loadingHierarchy && tree.length === 0}
          >
            {tree.map((g) => (
              <option key={g.name} value={g.name}>
                {g.name}
              </option>
            ))}
            {allowCustomGrade && (
              <option value={CREATE_NEW_OPTION}>+ Tạo lớp / môn mới...</option>
            )}
          </select>
          {isGradeCustom && (
            <input
              type="text"
              value={grade}
              onChange={(e) => onChangeGrade(e.target.value)}
              placeholder="Nhập tên Lớp / Môn mới (VD: Ôn thi vào 10)..."
              style={{ marginTop: '0.35rem' }}
            />
          )}
        </label>

        {/* 2. Chương / Chuyên đề */}
        <label className="admin-field">
          Chương / Chuyên đề
          <select
            value={isChapterCustom ? CREATE_NEW_OPTION : (resolved.chapterNode?.name ?? '')}
            onChange={(e) => handleChapterSelect(e.target.value)}
            disabled={loadingHierarchy && tree.length === 0}
          >
            <option value="">
              {chapterOptions.length > 0
                ? '— Chọn chương có sẵn —'
                : '— Chưa có chương (mặc định: Chung) —'}
            </option>
            {chapterOptions.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
            <option value={CREATE_NEW_OPTION}>+ Tạo chương mới trong {gradeLabel}...</option>
          </select>
          {isChapterCustom && (
            <input
              type="text"
              value={chapter}
              onChange={(e) => onChangeChapter(e.target.value)}
              placeholder={`Nhập tên chương mới trong ${gradeLabel}...`}
              style={{ marginTop: '0.35rem' }}
            />
          )}
        </label>

        {/* 3. Bài học / Chủ đề */}
        <label className="admin-field">
          Bài học / Chủ đề
          <select
            value={isLessonCustom ? CREATE_NEW_OPTION : (resolved.lessonNode?.name ?? '')}
            onChange={(e) => handleLessonSelect(e.target.value)}
            disabled={loadingHierarchy && tree.length === 0}
          >
            <option value="">
              {mode === 'json'
                ? '— Tự động theo JSON (dang_toan) —'
                : lessonOptions.length > 0
                  ? '— Chọn bài học có sẵn —'
                  : '— Mặc định (Chung) —'}
            </option>
            {lessonOptions.map((l) => (
              <option key={l.name} value={l.name}>
                {l.name}
              </option>
            ))}
            <option value={CREATE_NEW_OPTION}>+ Tạo bài mới trong "{chapterLabel}"...</option>
          </select>
          {isLessonCustom && (
            <input
              type="text"
              value={lesson}
              onChange={(e) => onChangeLesson(e.target.value)}
              placeholder={`Nhập tên bài mới thuộc "${chapterLabel}"...`}
              style={{ marginTop: '0.35rem' }}
            />
          )}
        </label>

        {/* 4. Dạng toán */}
        <label className="admin-field">
          Dạng toán
          <select
            value={isQTypeCustom ? CREATE_NEW_OPTION : (resolved.questionTypeNode?.name ?? '')}
            onChange={(e) => handleQTypeSelect(e.target.value)}
            disabled={loadingHierarchy && tree.length === 0}
          >
            <option value="">
              {mode === 'json'
                ? '— Giữ nguyên dang_toan trong JSON —'
                : questionTypeOptions.length > 0
                  ? '— Chọn dạng toán có sẵn (hoặc Mặc định) —'
                  : '— Mặc định —'}
            </option>
            {questionTypeOptions.map((qt) => (
              <option key={qt.name} value={qt.name}>
                {qt.name}
              </option>
            ))}
            <option value={CREATE_NEW_OPTION}>
              + Tạo dạng mới trong "{lesson.trim() || 'Chung'}"...
            </option>
          </select>
          {isQTypeCustom && (
            <input
              type="text"
              value={questionType}
              onChange={(e) => onChangeQuestionType(e.target.value)}
              placeholder={`Nhập tên dạng mới thuộc "${lesson.trim() || 'Chung'}"...`}
              style={{ marginTop: '0.35rem' }}
            />
          )}
        </label>
      </div>

      {/* Live destination breadcrumb */}
      <div
        style={{
          fontSize: '0.78rem',
          color: '#334155',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '0.55rem',
          padding: '0.45rem 0.7rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.3rem',
        }}
      >
        <strong style={{ color: '#0f172a' }}>Đích lưu ({bankLabel}):</strong>
        <span>
          {gradeLabel}
          {Boolean(grade.trim()) && !resolved.gradeNode && (
            <em style={{ color: '#0369a1' }}> (tạo mới)</em>
          )}
        </span>
        <span>›</span>
        <span>
          {chapterLabel}
          {Boolean(chapter.trim()) && !resolved.chapterNode && (
            <em style={{ color: '#0369a1' }}> (tạo mới)</em>
          )}
        </span>
        <span>›</span>
        <span>
          {lessonLabel}
          {Boolean(lesson.trim()) && !resolved.lessonNode && (
            <em style={{ color: '#0369a1' }}> (tạo mới)</em>
          )}
        </span>
        <span>›</span>
        <span>
          {qTypeLabel}
          {Boolean(questionType.trim()) && !resolved.questionTypeNode && (
            <em style={{ color: '#0369a1' }}> (tạo mới)</em>
          )}
        </span>
      </div>
    </div>
  );
}

interface D1AddQuestionModalProps {
  isOpen: boolean;
  initialTab: 'single' | 'json';
  bankScope?: BankScope;
  editingRecord?: BankQuestionRecord | null;
  defaultGrade?: string;
  defaultChapter?: string;
  defaultLesson?: string;
  defaultQuestionType?: string;
  teacherTree?: readonly D1TreeGradeNode[];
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
  defaultChapter = '',
  defaultLesson = '',
  defaultQuestionType = '',
  teacherTree = [],
  onClose,
  onSaved,
  onUpdated,
}: D1AddQuestionModalProps) {
  const isEditing = Boolean(editingRecord);
  const isTeacherBank = bankScope === 'teacher' || editingRecord?.bankScope === 'teacher';
  const bankLabel = isTeacherBank ? 'Ngân hàng GV' : 'Ngân hàng D1';
  const [activeTab, setActiveTab] = useState<'single' | 'json'>(initialTab);

  // Live D1 hierarchy for cascading Lớp -> Chương -> Bài -> Dạng dropdowns
  const [d1Hierarchy, setD1Hierarchy] = useState<QuizBankHierarchySubject[]>([]);
  const [loadingHierarchy, setLoadingHierarchy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingHierarchy(true);
    fetchQuizBankHierarchy(false)
      .then((data) => {
        if (!cancelled) setD1Hierarchy(data);
      })
      .catch(() => {
        /* fallback to standard grades / teacherTree */
      })
      .finally(() => {
        if (!cancelled) setLoadingHierarchy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const taxonomyTree = useMemo(
    () => buildMergedTaxonomyTree(d1Hierarchy, teacherTree, isTeacherBank),
    [d1Hierarchy, teacherTree, isTeacherBank],
  );

  // Tab 1: Single / Edit question state
  const [grade, setGrade] = useState(defaultGrade || 'Toán 12');
  const [chapter, setChapter] = useState(defaultChapter || '');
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
  const [importFileName, setImportFileName] = useState('');
  const [importGrade, setImportGrade] = useState(defaultGrade || 'Toán 9');
  const [importChapter, setImportChapter] = useState(defaultChapter || '');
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
    setGrade(defaultGrade || 'Toán 12');
    setChapter(defaultChapter || '');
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

    setImportFileName('');
    setImportGrade(defaultGrade || 'Toán 12');
    setImportChapter(defaultChapter || '');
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

  const resolvedImportSource = (importFileName.trim() || parsedJson?.title.trim() || '').slice(
    0,
    200,
  );

  const applySuggestedMetadata = (raw: string) => {
    const res = parseD1BankImportJson(raw);
    if (res.suggestedGrade) {
      const matchedGrade = taxonomyTree.find(
        (g) => normTaxonomyName(g.name) === normTaxonomyName(res.suggestedGrade!),
      );
      const nextGrade = matchedGrade?.name ?? res.suggestedGrade;
      setImportGrade(nextGrade);
      if (res.suggestedChapter) {
        const matchedChapter = matchedGrade?.chapters.find(
          (c) => normTaxonomyName(c.name) === normTaxonomyName(res.suggestedChapter!),
        );
        setImportChapter(matchedChapter?.name ?? res.suggestedChapter);
      } else {
        setImportChapter(matchedGrade?.chapters[0]?.name ?? '');
      }
      setImportLesson('');
      setImportQuestionType('');
    } else if (res.suggestedChapter) {
      setImportChapter(res.suggestedChapter);
    }
  };

  const handleJsonFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setImportFileName(file.name);
    setJsonText(text);
    setError('');
    applySuggestedMetadata(text);
  };

  if (!isOpen) return null;

  const handleSingleSubmit = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');

    if (!grade.trim()) {
      setError('Vui lòng chọn hoặc nhập Lớp / Môn.');
      return;
    }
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

      const nextGrade = grade.trim() || 'Toán 12';
      const nextChapter = chapter.trim();
      const nextLesson = lesson.trim();
      const nextQuestionType = questionType.trim();
      const resolvedIds = resolveTaxonomySelection(
        taxonomyTree,
        nextGrade,
        nextChapter,
        nextLesson,
        nextQuestionType,
      );

      if (editingRecord) {
        const origGrade = (editingRecord.grade || '').trim();
        const origChapter = (editingRecord.chapter || '').trim();
        const origLesson =
          editingRecord.lesson === 'Chung' ? '' : (editingRecord.lesson || '').trim();
        const origQuestionType =
          editingRecord.questionType && editingRecord.questionType !== 'Mặc định'
            ? editingRecord.questionType.trim()
            : '';
        const taxonomyUnchanged =
          nextGrade === origGrade &&
          nextChapter === origChapter &&
          nextLesson === origLesson &&
          nextQuestionType === origQuestionType;

        const effectiveQuestionTypeId =
          resolvedIds.questionTypeId ??
          (taxonomyUnchanged && editingRecord.questionTypeId
            ? editingRecord.questionTypeId
            : undefined);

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
            ...(resolvedIds.subjectId ? { subjectId: resolvedIds.subjectId } : {}),
            ...(resolvedIds.chapterId ? { chapterId: resolvedIds.chapterId } : {}),
            ...(resolvedIds.lessonId ? { lessonId: resolvedIds.lessonId } : {}),
            ...(effectiveQuestionTypeId ? { questionTypeId: effectiveQuestionTypeId } : {}),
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
          grade: nextGrade,
          chapter: nextChapter,
          lesson: nextLesson,
          ...(nextQuestionType ? { questionType: nextQuestionType } : {}),
          ...(resolvedIds.subjectId ? { subjectId: resolvedIds.subjectId } : {}),
          ...(resolvedIds.chapterId ? { chapterId: resolvedIds.chapterId } : {}),
          ...(resolvedIds.lessonId ? { lessonId: resolvedIds.lessonId } : {}),
          ...(resolvedIds.questionTypeId ? { questionTypeId: resolvedIds.questionTypeId } : {}),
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
      onSaved({ insertedCount: res.insertedCount, targetGrade: nextGrade });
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

    if (!importGrade.trim()) {
      setError('Vui lòng chọn hoặc nhập Lớp / Môn đích.');
      return;
    }
    if (!jsonText.trim()) {
      setError('Vui lòng chọn file .json hoặc dán nội dung JSON.');
      return;
    }

    const parsed = parseD1BankImportJson(jsonText);
    if (parsed.questions.length === 0) {
      setError(parsed.warnings[0] || 'Không đọc được câu hỏi hợp lệ từ JSON.');
      return;
    }

    const builtPayload = buildD1BankImportPayload(parsed, {
      grade: importGrade,
      chapter: importChapter,
      lesson: importLesson,
      questionType: importQuestionType,
      source: resolvedImportSource,
      forceDynamicAll,
    });

    const resolvedIds = resolveTaxonomySelection(
      taxonomyTree,
      builtPayload.grade,
      builtPayload.chapter,
      builtPayload.lesson,
      builtPayload.questionType ?? '',
    );

    const payload = {
      ...builtPayload,
      scope: bankScope,
      ...(resolvedIds.subjectId ? { subjectId: resolvedIds.subjectId } : {}),
      ...(resolvedIds.chapterId ? { chapterId: resolvedIds.chapterId } : {}),
      ...(resolvedIds.lessonId ? { lessonId: resolvedIds.lessonId } : {}),
      ...(resolvedIds.questionTypeId ? { questionTypeId: resolvedIds.questionTypeId } : {}),
    };

    setBusy(true);
    try {
      const res = await apiRequest<{ insertedCount: number }>('/api/v1/admin/bank', {
        method: 'POST',
        body: payload,
      });
      setJsonText('');
      setImportFileName('');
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
            <BankTaxonomyFields
              mode="single"
              bankLabel={bankLabel}
              allowCustomGrade={isTeacherBank}
              tree={taxonomyTree}
              loadingHierarchy={loadingHierarchy}
              grade={grade}
              chapter={chapter}
              lesson={lesson}
              questionType={questionType}
              onChangeGrade={setGrade}
              onChangeChapter={setChapter}
              onChangeLesson={setLesson}
              onChangeQuestionType={setQuestionType}
            />

            <div className="admin-form-grid">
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
                    setImportFileName('');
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
                      setImportFileName('');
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
                if (!next.trim()) setImportFileName('');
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

            <BankTaxonomyFields
              mode="json"
              bankLabel={bankLabel}
              allowCustomGrade={isTeacherBank}
              tree={taxonomyTree}
              loadingHierarchy={loadingHierarchy}
              grade={importGrade}
              chapter={importChapter}
              lesson={importLesson}
              questionType={importQuestionType}
              onChangeGrade={setImportGrade}
              onChangeChapter={setImportChapter}
              onChangeLesson={setImportLesson}
              onChangeQuestionType={setImportQuestionType}
            />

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

                    {resolvedImportSource && (
                      <p style={{ margin: '0.35rem 0 0', fontSize: '0.78rem', color: '#334155' }}>
                        Nguồn sẽ lưu: <strong>{resolvedImportSource}</strong>
                      </p>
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
