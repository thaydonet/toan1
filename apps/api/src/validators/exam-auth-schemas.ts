import {
  hasDynamicTemplateTokens,
  type AssignmentStatus,
  type AssignmentType,
  type BankScope,
  type ExamConfig,
  type ExamDifficulty,
  type ExamQuestion,
  type ExamQuestionType,
  type ExamShowResultsMode,
  type ExamSourceType,
  type ExamStatus,
  type PracticeQuestionMeta,
  type UserRole,
} from '@toan1/shared';
import type { ValidationResult } from './schemas.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLES: readonly UserRole[] = ['student', 'teacher', 'admin'];
const QUESTION_TYPES: readonly ExamQuestionType[] = ['mcq', 'msq', 'sa', 'tl'];
const DIFFICULTIES: readonly ExamDifficulty[] = ['easy', 'medium', 'hard'];
const SOURCE_TYPES: readonly ExamSourceType[] = [
  'bank',
  'json',
  'latex',
  'word',
  'pdf',
  'ai',
  'manual',
];
const SHOW_RESULTS_MODES: readonly ExamShowResultsMode[] = ['immediate', 'after_deadline', 'never'];
const EXAM_STATUSES: readonly ExamStatus[] = ['draft', 'published', 'archived'];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  studentClass: string;
  studentCode: string;
  requestedRole?: 'student' | 'teacher';
}

export function validateRegisterPayload(input: unknown): ValidationResult<RegisterPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  const email = asTrimmedString(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const fullName = asTrimmedString(input.fullName);
  const studentClass = asTrimmedString(input.studentClass).slice(0, 60);
  const studentCode = asTrimmedString(input.studentCode).slice(0, 40);
  const roleRaw = asTrimmedString(input.role || 'student');

  if (!EMAIL_RE.test(email) || email.length > 160) {
    errors.push('Email không hợp lệ.');
  }
  if (password.length < 6 || password.length > 128) {
    errors.push('Mật khẩu phải từ 6 đến 128 ký tự.');
  }
  if (fullName.length < 2 || fullName.length > 120) {
    errors.push('Họ tên phải từ 2 đến 120 ký tự.');
  }
  if (roleRaw !== 'student' && roleRaw !== 'teacher') {
    errors.push('Vai trò đăng ký chỉ hỗ trợ học sinh hoặc giáo viên.');
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      email,
      password,
      fullName,
      studentClass,
      studentCode,
      requestedRole: roleRaw as 'student' | 'teacher',
    },
  };
}

export interface LoginPayload {
  email: string;
  password: string;
}

export function validateLoginPayload(input: unknown): ValidationResult<LoginPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const email = asTrimmedString(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const errors: string[] = [];
  if (!EMAIL_RE.test(email)) errors.push('Email không hợp lệ.');
  if (!password) errors.push('Vui lòng nhập mật khẩu.');
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: { email, password } };
}

export interface UpdateMePayload {
  fullName?: string;
  studentClass?: string;
  studentCode?: string;
  currentPassword?: string;
  newPassword?: string;
}

export function validateUpdateMePayload(input: unknown): ValidationResult<UpdateMePayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  const data: UpdateMePayload = {};

  if (input.fullName !== undefined) {
    const name = asTrimmedString(input.fullName);
    if (name.length < 2 || name.length > 120) {
      errors.push('Họ tên phải từ 2 đến 120 ký tự.');
    } else {
      data.fullName = name;
    }
  }
  if (input.studentClass !== undefined) {
    if (typeof input.studentClass !== 'string' || input.studentClass.trim().length > 60) {
      errors.push('Tên lớp tối đa 60 ký tự.');
    } else {
      data.studentClass = input.studentClass.trim();
    }
  }
  if (input.studentCode !== undefined) {
    if (typeof input.studentCode !== 'string' || input.studentCode.trim().length > 40) {
      errors.push('Số báo danh (STT) tối đa 40 ký tự.');
    } else {
      data.studentCode = input.studentCode.trim();
    }
  }
  if (input.newPassword !== undefined) {
    if (
      typeof input.newPassword !== 'string' ||
      input.newPassword.length < 6 ||
      input.newPassword.length > 128
    ) {
      errors.push('Mật khẩu mới phải từ 6 đến 128 ký tự.');
    } else if (typeof input.currentPassword !== 'string' || !input.currentPassword) {
      errors.push('Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu.');
    } else {
      data.currentPassword = input.currentPassword;
      data.newPassword = input.newPassword;
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data };
}

export interface AdminCreateUserPayload {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  studentClass: string;
  studentCode: string;
}

export function validateAdminCreateUserPayload(
  input: unknown,
): ValidationResult<AdminCreateUserPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  const email = asTrimmedString(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const fullName = asTrimmedString(input.fullName);
  const role = asTrimmedString(input.role || 'student') as UserRole;
  const studentClass = asTrimmedString(input.studentClass).slice(0, 60);
  const studentCode = asTrimmedString(input.studentCode).slice(0, 40);

  if (!EMAIL_RE.test(email) || email.length > 160) errors.push('Email không hợp lệ.');
  if (password.length < 6 || password.length > 128)
    errors.push('Mật khẩu phải từ 6 đến 128 ký tự.');
  if (fullName.length < 2 || fullName.length > 120) errors.push('Họ tên phải từ 2 đến 120 ký tự.');
  if (!ROLES.includes(role)) errors.push('Vai trò không hợp lệ.');

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: { email, password, fullName, role, studentClass, studentCode } };
}

export interface AdminUpdateUserPayload {
  fullName?: string;
  role?: UserRole;
  studentClass?: string;
  studentCode?: string;
  emailVerified?: boolean;
  isActive?: boolean;
  password?: string;
}

export function validateAdminUpdateUserPayload(
  input: unknown,
): ValidationResult<AdminUpdateUserPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  const data: AdminUpdateUserPayload = {};

  if (input.fullName !== undefined) {
    const name = asTrimmedString(input.fullName);
    if (name.length < 2 || name.length > 120) errors.push('Họ tên phải từ 2 đến 120 ký tự.');
    else data.fullName = name;
  }
  if (input.role !== undefined) {
    const role = asTrimmedString(input.role) as UserRole;
    if (!ROLES.includes(role)) errors.push('Vai trò không hợp lệ.');
    else data.role = role;
  }
  if (input.studentClass !== undefined) {
    if (typeof input.studentClass !== 'string' || input.studentClass.trim().length > 60) {
      errors.push('Lớp tối đa 60 ký tự.');
    } else {
      data.studentClass = input.studentClass.trim();
    }
  }
  if (input.studentCode !== undefined) {
    if (typeof input.studentCode !== 'string' || input.studentCode.trim().length > 40) {
      errors.push('Số báo danh (STT) tối đa 40 ký tự.');
    } else {
      data.studentCode = input.studentCode.trim();
    }
  }
  if (input.emailVerified !== undefined) {
    if (typeof input.emailVerified !== 'boolean') errors.push('emailVerified phải là boolean.');
    else data.emailVerified = input.emailVerified;
  }
  if (input.isActive !== undefined) {
    if (typeof input.isActive !== 'boolean') errors.push('isActive phải là boolean.');
    else data.isActive = input.isActive;
  }
  if (input.password !== undefined && input.password !== '') {
    if (
      typeof input.password !== 'string' ||
      input.password.length < 6 ||
      input.password.length > 128
    ) {
      errors.push('Mật khẩu mới phải từ 6 đến 128 ký tự.');
    } else {
      data.password = input.password;
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data };
}

export interface EmailOnlyPayload {
  email: string;
}

export function validateEmailOnlyPayload(input: unknown): ValidationResult<EmailOnlyPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const email = asTrimmedString(input.email).toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 160) {
    return { ok: false, errors: ['Email không hợp lệ.'] };
  }
  return { ok: true, data: { email } };
}

export interface VerifyEmailPayload {
  token: string;
}

export function validateVerifyEmailPayload(input: unknown): ValidationResult<VerifyEmailPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const token = asTrimmedString(input.token);
  if (!token || token.length < 16 || token.length > 256) {
    return { ok: false, errors: ['Mã kích hoạt không hợp lệ hoặc bị thiếu.'] };
  }
  return { ok: true, data: { token } };
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export function validateResetPasswordPayload(
  input: unknown,
): ValidationResult<ResetPasswordPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  const token = asTrimmedString(input.token);
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  if (!token || token.length < 16 || token.length > 256) {
    errors.push('Liên kết đặt lại mật khẩu không hợp lệ.');
  }
  if (newPassword.length < 6 || newPassword.length > 128) {
    errors.push('Mật khẩu mới phải từ 6 đến 128 ký tự.');
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: { token, newPassword } };
}

export function normalizeExamQuestions(
  rawQuestions: unknown,
): { ok: true; questions: ExamQuestion[] } | { ok: false; errors: string[] } {
  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
    return { ok: false, errors: ['Đề thi phải có ít nhất 1 câu hỏi.'] };
  }
  if (rawQuestions.length > 300) {
    return { ok: false, errors: ['Mỗi đề thi tối đa 300 câu hỏi.'] };
  }

  const errors: string[] = [];
  const out: ExamQuestion[] = [];

  rawQuestions.forEach((raw, idx) => {
    if (!isPlainObject(raw)) {
      errors.push(`Câu ${idx + 1}: dữ liệu không hợp lệ.`);
      return;
    }
    const rawType = asTrimmedString(raw.type || 'mcq').toLowerCase();
    const mappedType = (rawType === 'tf' ? 'msq' : rawType) as ExamQuestionType;
    if (!QUESTION_TYPES.includes(mappedType)) {
      errors.push(`Câu ${idx + 1}: loại câu hỏi không hợp lệ (${rawType}).`);
      return;
    }

    const questionText = typeof raw.question === 'string' ? raw.question.trim() : '';
    if (!questionText) {
      errors.push(`Câu ${idx + 1}: thiếu nội dung câu hỏi.`);
      return;
    }

    const difficultyRaw = asTrimmedString(
      raw.difficulty || raw.difficulty_level || 'medium',
    ).toLowerCase();
    const difficulty: ExamDifficulty = DIFFICULTIES.includes(difficultyRaw as ExamDifficulty)
      ? (difficultyRaw as ExamDifficulty)
      : 'medium';

    const points =
      typeof raw.points === 'number' &&
      Number.isFinite(raw.points) &&
      raw.points > 0 &&
      raw.points <= 20
        ? raw.points
        : undefined;

    const itemId = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `q${idx + 1}`;
    const rawSourceStr = asTrimmedString(raw.source).slice(0, 200);
    const explicitBankIdRaw = raw.bank_question_id ?? raw.bankQuestionId;
    let bankQuestionId: number | undefined;
    if (
      typeof explicitBankIdRaw === 'number' &&
      Number.isInteger(explicitBankIdRaw) &&
      explicitBankIdRaw > 0
    ) {
      bankQuestionId = explicitBankIdRaw;
    } else if (typeof explicitBankIdRaw === 'string' && /^\d+$/.test(explicitBankIdRaw.trim())) {
      const parsedId = Number.parseInt(explicitBankIdRaw.trim(), 10);
      if (Number.isInteger(parsedId) && parsedId > 0) bankQuestionId = parsedId;
    } else if (raw.source_bank === 'd1') {
      const d1Match = /^(?:d1_|qb_)?(\d+)$/.exec(itemId);
      if (d1Match?.[1]) {
        const parsedId = Number.parseInt(d1Match[1], 10);
        if (Number.isInteger(parsedId) && parsedId > 0) bankQuestionId = parsedId;
      }
    }

    const sourceBank: 'd1' | undefined =
      raw.source_bank === 'd1' || bankQuestionId !== undefined ? 'd1' : undefined;

    const qGrade = asTrimmedString(raw.grade).slice(0, 60);
    const qChapter = asTrimmedString(raw.chapter).slice(0, 120);
    const qLesson = asTrimmedString(raw.lesson).slice(0, 200);
    const qDangToan = asTrimmedString(raw.dang_toan ?? raw.questionType ?? raw.question_type).slice(
      0,
      160,
    );

    const item: ExamQuestion = {
      id: itemId,
      type: mappedType,
      question: questionText,
      difficulty,
      ...(points !== undefined ? { points } : {}),
      ...(typeof raw.explanation === 'string' ? { explanation: raw.explanation } : {}),
      ...(rawSourceStr ? { source: rawSourceStr } : {}),
      ...(sourceBank ? { source_bank: sourceBank } : {}),
      ...(bankQuestionId !== undefined ? { bank_question_id: bankQuestionId } : {}),
      ...(typeof raw.needs_review === 'boolean' ? { needs_review: raw.needs_review } : {}),
      ...(typeof raw.review_notes === 'string' ? { review_notes: raw.review_notes } : {}),
      ...(qGrade ? { grade: qGrade } : {}),
      ...(qChapter ? { chapter: qChapter } : {}),
      ...(qLesson ? { lesson: qLesson } : {}),
      ...(qDangToan ? { dang_toan: qDangToan } : {}),
    };

    if (mappedType === 'mcq' || mappedType === 'msq') {
      item.option_a =
        typeof raw.option_a === 'string'
          ? raw.option_a
          : typeof raw.optionA === 'string'
            ? raw.optionA
            : '';
      item.option_b =
        typeof raw.option_b === 'string'
          ? raw.option_b
          : typeof raw.optionB === 'string'
            ? raw.optionB
            : '';
      item.option_c =
        typeof raw.option_c === 'string'
          ? raw.option_c
          : typeof raw.optionC === 'string'
            ? raw.optionC
            : '';
      item.option_d =
        typeof raw.option_d === 'string'
          ? raw.option_d
          : typeof raw.optionD === 'string'
            ? raw.optionD
            : '';
    }

    const rawCorrect = raw.correct_option ?? raw.correct ?? '';
    const correctOption =
      typeof rawCorrect === 'string' ? rawCorrect.trim() : String(rawCorrect).trim();
    const rawIsDynamic = raw.is_dynamic ?? raw.isDynamic;
    const isDynamicExplicitTrue =
      rawIsDynamic === true ||
      rawIsDynamic === 1 ||
      rawIsDynamic === '1' ||
      rawIsDynamic === 'true';
    const isDynamicExplicitFalse =
      rawIsDynamic === false ||
      rawIsDynamic === 0 ||
      rawIsDynamic === '0' ||
      rawIsDynamic === 'false';
    const hasDynTokens = hasDynamicTemplateTokens({
      question: questionText,
      option_a: item.option_a,
      option_b: item.option_b,
      option_c: item.option_c,
      option_d: item.option_d,
      correct_option: correctOption,
      explanation: item.explanation,
    });

    if (isDynamicExplicitTrue || hasDynTokens) {
      item.is_dynamic = true;
    } else if (isDynamicExplicitFalse) {
      item.is_dynamic = false;
    }

    const hasDynCorrectExpr = hasDynamicTemplateTokens({ correct_option: correctOption });
    if (
      mappedType === 'mcq' &&
      !/^[ABCD]$/i.test(correctOption) &&
      !(item.is_dynamic && hasDynCorrectExpr)
    ) {
      errors.push(`Câu ${idx + 1} (MCQ): đáp án đúng phải là A, B, C hoặc D.`);
      return;
    }
    if (mappedType === 'sa' && !correctOption) {
      errors.push(`Câu ${idx + 1} (Trả lời ngắn): thiếu đáp án đúng.`);
      return;
    }
    item.correct_option =
      mappedType === 'mcq' && /^[ABCD]$/i.test(correctOption)
        ? correctOption.toUpperCase()
        : correctOption;
    out.push(item);
  });

  if (errors.length > 0) return { ok: false, errors: errors.slice(0, 10) };
  return { ok: true, questions: out };
}

export interface ExamBankImportOptions {
  enabled: boolean;
  grade?: string;
  chapter?: string;
  lesson?: string;
  examTitle?: string;
  questionType?: string;
  source?: string;
}

export interface CreateOrUpdateExamPayload {
  title: string;
  description: string;
  grade: string;
  subject: string;
  sourceType: ExamSourceType;
  questions: ExamQuestion[];
  timeLimitMinutes: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsMode: ExamShowResultsMode;
  showCorrectAnswers: boolean;
  isOfficialExam: boolean;
  openAt: string | null;
  closeAt: string | null;
  examConfig: ExamConfig;
  bankImport?: ExamBankImportOptions;
  password?: string | null;
  status: ExamStatus;
  isPublic: boolean;
}

function parseOptionalIsoDate(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const ts = Date.parse(trimmed);
  if (!Number.isFinite(ts)) return undefined;
  return new Date(ts).toISOString();
}

function parseExamConfig(raw: unknown): ExamConfig {
  if (!isPlainObject(raw)) return {};
  const config: ExamConfig = {};

  if (isPlainObject(raw.scoring)) {
    const mcqPoints =
      typeof raw.scoring.mcqPoints === 'number' &&
      Number.isFinite(raw.scoring.mcqPoints) &&
      raw.scoring.mcqPoints > 0 &&
      raw.scoring.mcqPoints <= 20
        ? raw.scoring.mcqPoints
        : 0.25;
    const saPoints =
      typeof raw.scoring.saPoints === 'number' &&
      Number.isFinite(raw.scoring.saPoints) &&
      raw.scoring.saPoints > 0 &&
      raw.scoring.saPoints <= 20
        ? raw.scoring.saPoints
        : 0.5;
    const maxScore =
      typeof raw.scoring.maxScore === 'number' &&
      Number.isFinite(raw.scoring.maxScore) &&
      raw.scoring.maxScore > 0 &&
      raw.scoring.maxScore <= 100
        ? raw.scoring.maxScore
        : 10;
    config.scoring = { mcqPoints, saPoints, maxScore };
  }

  if (isPlainObject(raw.randomPick)) {
    const parsePick = (val: unknown): number | null => {
      if (typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 300) {
        return val;
      }
      return null;
    };
    config.randomPick = {
      mcq: parsePick(raw.randomPick.mcq),
      msq: parsePick(raw.randomPick.msq),
      sa: parsePick(raw.randomPick.sa),
      tl: parsePick(raw.randomPick.tl),
    };
  }

  return config;
}

export function validateExamPayload(
  input: unknown,
  requireAllFields = true,
): ValidationResult<CreateOrUpdateExamPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu đề thi phải là JSON object.'] };
  }
  const errors: string[] = [];

  const title = asTrimmedString(input.title);
  if (requireAllFields && (title.length < 3 || title.length > 200)) {
    errors.push('Tên đề thi phải từ 3 đến 200 ký tự.');
  } else if (input.title !== undefined && (title.length < 3 || title.length > 200)) {
    errors.push('Tên đề thi phải từ 3 đến 200 ký tự.');
  }

  const description =
    typeof input.description === 'string' ? input.description.trim().slice(0, 1000) : '';
  const grade = asTrimmedString(input.grade) || 'Khác';
  const subject = asTrimmedString(input.subject) || 'Toán';
  const sourceTypeRaw = asTrimmedString(input.sourceType || 'manual') as ExamSourceType;
  const sourceType: ExamSourceType = SOURCE_TYPES.includes(sourceTypeRaw)
    ? sourceTypeRaw
    : 'manual';

  const timeLimitMinutes =
    typeof input.timeLimitMinutes === 'number' && Number.isInteger(input.timeLimitMinutes)
      ? Math.max(0, Math.min(360, input.timeLimitMinutes))
      : 0;
  const maxAttempts =
    typeof input.maxAttempts === 'number' && Number.isInteger(input.maxAttempts)
      ? Math.max(0, Math.min(100, input.maxAttempts))
      : 1;

  const shuffleQuestions = Boolean(input.shuffleQuestions);
  const shuffleOptions = Boolean(input.shuffleOptions);
  const showResultsRaw = asTrimmedString(
    input.showResultsMode || 'immediate',
  ) as ExamShowResultsMode;
  const showResultsMode: ExamShowResultsMode = SHOW_RESULTS_MODES.includes(showResultsRaw)
    ? showResultsRaw
    : 'immediate';
  const showCorrectAnswers =
    input.showCorrectAnswers === undefined ? true : Boolean(input.showCorrectAnswers);
  const isOfficialExam = input.isOfficialExam === undefined ? true : Boolean(input.isOfficialExam);
  const openAt = parseOptionalIsoDate(input.openAt);
  if (openAt === undefined) {
    errors.push('Giờ mở ca thi không hợp lệ.');
  }
  const closeAt = parseOptionalIsoDate(input.closeAt);
  if (closeAt === undefined) {
    errors.push('Giờ đóng ca thi không hợp lệ.');
  }
  if (openAt && closeAt && Date.parse(openAt) >= Date.parse(closeAt)) {
    errors.push('Giờ đóng ca thi phải sau giờ mở ca thi.');
  }
  const examConfig = parseExamConfig(input.examConfig);

  let bankImport: ExamBankImportOptions | undefined = undefined;
  if (isPlainObject(input.bankImport)) {
    const grade = asTrimmedString(input.bankImport.grade).slice(0, 80);
    const chapter = asTrimmedString(input.bankImport.chapter).slice(0, 200);
    const lesson = asTrimmedString(input.bankImport.lesson).slice(0, 200);
    const examTitle = asTrimmedString(input.bankImport.examTitle).slice(0, 200);
    const questionType = asTrimmedString(input.bankImport.questionType).slice(0, 200);
    const source = asTrimmedString(input.bankImport.source).slice(0, 200);
    bankImport = {
      enabled: Boolean(input.bankImport.enabled),
      ...(grade ? { grade } : {}),
      ...(chapter ? { chapter } : {}),
      ...(lesson ? { lesson } : {}),
      ...(examTitle ? { examTitle } : {}),
      ...(questionType ? { questionType } : {}),
      ...(source ? { source } : {}),
    };
  }

  const statusRaw = asTrimmedString(input.status || 'published') as ExamStatus;
  const status: ExamStatus = EXAM_STATUSES.includes(statusRaw) ? statusRaw : 'published';
  const isPublic = input.isPublic === undefined ? true : Boolean(input.isPublic);

  const normalizedQ = normalizeExamQuestions(input.questions);
  if (!normalizedQ.ok) {
    errors.push(...normalizedQ.errors);
  }

  let password: string | null | undefined = undefined;
  if (input.password === null) {
    password = null;
  } else if (typeof input.password === 'string') {
    const trimmedPw = input.password.trim();
    password = trimmedPw ? trimmedPw.slice(0, 64) : null;
  }

  if (errors.length > 0 || !normalizedQ.ok) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      title,
      description,
      grade,
      subject,
      sourceType,
      questions: normalizedQ.questions,
      timeLimitMinutes,
      maxAttempts,
      shuffleQuestions,
      shuffleOptions,
      showResultsMode,
      showCorrectAnswers,
      isOfficialExam,
      openAt: openAt ?? null,
      closeAt: closeAt ?? null,
      examConfig,
      ...(bankImport ? { bankImport } : {}),
      password,
      status,
      isPublic,
    },
  };
}

export interface StartAttemptPayload {
  password?: string;
  studentName: string;
  studentEmail: string;
  studentClass: string;
  studentCode: string;
  attemptId?: string;
  attemptToken?: string;
  fresh?: boolean;
}

export function validateStartAttemptPayload(input: unknown): ValidationResult<StartAttemptPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const studentName = asTrimmedString(input.studentName).slice(0, 120);
  const studentEmail = asTrimmedString(input.studentEmail).toLowerCase().slice(0, 160);
  const studentClass = asTrimmedString(input.studentClass).slice(0, 60);
  const studentCode = asTrimmedString(input.studentCode).slice(0, 40);
  const fresh = Boolean(input.fresh);
  const attemptId = asTrimmedString(input.attemptId);
  const attemptToken = asTrimmedString(input.attemptToken);

  return {
    ok: true,
    data: {
      password: typeof input.password === 'string' ? input.password : undefined,
      studentName,
      studentEmail,
      studentClass,
      studentCode,
      ...(attemptId ? { attemptId } : {}),
      ...(attemptToken ? { attemptToken } : {}),
      fresh,
    },
  };
}

export interface DraftOrSubmitPayload {
  attemptToken: string;
  answers: Record<string, string>;
  studentName: string;
  studentEmail: string;
  studentClass: string;
  studentCode: string;
  tabSwitchCount?: number;
  revision?: number;
}

export function validateDraftOrSubmitPayload(
  input: unknown,
): ValidationResult<DraftOrSubmitPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  const attemptToken = asTrimmedString(input.attemptToken);
  if (!attemptToken) {
    errors.push('Thiếu attemptToken.');
  }
  if (!isPlainObject(input.answers)) {
    errors.push('Trường answers phải là JSON object.');
  }

  const answers: Record<string, string> = {};
  if (isPlainObject(input.answers)) {
    for (const [key, val] of Object.entries(input.answers)) {
      if (typeof val === 'string') {
        answers[key] = val;
      }
    }
  }

  const revision =
    typeof input.revision === 'number' && Number.isInteger(input.revision) && input.revision >= 0
      ? input.revision
      : undefined;
  const tabSwitchCount =
    typeof input.tabSwitchCount === 'number' &&
    Number.isInteger(input.tabSwitchCount) &&
    input.tabSwitchCount >= 0 &&
    input.tabSwitchCount <= 1000
      ? input.tabSwitchCount
      : undefined;

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      attemptToken,
      answers,
      studentName: asTrimmedString(input.studentName).slice(0, 120),
      studentEmail: asTrimmedString(input.studentEmail).toLowerCase().slice(0, 160),
      studentClass: asTrimmedString(input.studentClass).slice(0, 60),
      studentCode: asTrimmedString(input.studentCode).slice(0, 40),
      ...(tabSwitchCount !== undefined ? { tabSwitchCount } : {}),
      ...(revision !== undefined ? { revision } : {}),
    },
  };
}

export interface PracticeGradePayload {
  answers: Record<string, string>;
  practiceMeta: PracticeQuestionMeta[];
  startedAt?: number;
  practiceToken?: string;
}

export function validatePracticeGradePayload(
  input: unknown,
): ValidationResult<PracticeGradePayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  if (!isPlainObject(input.answers)) {
    errors.push('Trường answers phải là JSON object.');
  }
  if (!Array.isArray(input.practiceMeta) || input.practiceMeta.length === 0) {
    errors.push('Thiếu danh sách câu hỏi thực hành (practiceMeta).');
  }

  const answers: Record<string, string> = {};
  if (isPlainObject(input.answers)) {
    for (const [key, val] of Object.entries(input.answers)) {
      if (typeof val === 'string') {
        answers[key] = val;
      }
    }
  }

  const practiceMeta: PracticeQuestionMeta[] = [];
  if (Array.isArray(input.practiceMeta)) {
    for (const raw of input.practiceMeta) {
      if (
        !isPlainObject(raw) ||
        typeof raw.id !== 'string' ||
        typeof raw.sourceIndex !== 'number' ||
        !Number.isInteger(raw.sourceIndex)
      ) {
        errors.push('Dữ liệu practiceMeta không hợp lệ.');
        break;
      }
      const optionOrder = Array.isArray(raw.optionOrder)
        ? (raw.optionOrder.filter(
            (v): v is 'A' | 'B' | 'C' | 'D' => v === 'A' || v === 'B' || v === 'C' || v === 'D',
          ) as ('A' | 'B' | 'C' | 'D')[])
        : undefined;
      const dynamicSeed =
        typeof raw.dynamicSeed === 'number' &&
        Number.isInteger(raw.dynamicSeed) &&
        raw.dynamicSeed >= 1 &&
        raw.dynamicSeed <= 0xffffffff
          ? raw.dynamicSeed
          : undefined;
      practiceMeta.push({
        id: raw.id,
        sourceIndex: raw.sourceIndex,
        ...(optionOrder && optionOrder.length === 4 ? { optionOrder } : {}),
        ...(dynamicSeed !== undefined ? { dynamicSeed } : {}),
      });
    }
  }

  const startedAt =
    typeof input.startedAt === 'number' && Number.isFinite(input.startedAt) && input.startedAt > 0
      ? Math.floor(input.startedAt)
      : undefined;
  const practiceToken = asTrimmedString(input.practiceToken);

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      answers,
      practiceMeta,
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(practiceToken ? { practiceToken } : {}),
    },
  };
}

export interface GradeEssayPayload {
  grades: Record<string, { points: number; feedback?: string }>;
}

export function validateGradeEssayPayload(input: unknown): ValidationResult<GradeEssayPayload> {
  if (!isPlainObject(input) || !isPlainObject(input.grades)) {
    return { ok: false, errors: ['Trường grades phải là JSON object.'] };
  }
  const grades: Record<string, { points: number; feedback?: string }> = {};
  const errors: string[] = [];

  for (const [questionId, rawVal] of Object.entries(input.grades)) {
    if (
      !isPlainObject(rawVal) ||
      typeof rawVal.points !== 'number' ||
      !Number.isFinite(rawVal.points)
    ) {
      errors.push(`Điểm cho câu ${questionId} không hợp lệ.`);
      continue;
    }
    if (rawVal.points < 0 || rawVal.points > 20) {
      errors.push(`Điểm cho câu ${questionId} phải từ 0 đến 20.`);
      continue;
    }
    grades[questionId] = {
      points: rawVal.points,
      ...(typeof rawVal.feedback === 'string' ? { feedback: rawVal.feedback.slice(0, 1000) } : {}),
    };
  }

  if (Object.keys(grades).length === 0 && errors.length === 0) {
    errors.push('Cần nhập điểm cho ít nhất 1 câu tự luận.');
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: { grades } };
}

export interface BankQuestionCreateItem extends ExamQuestion {
  grade?: string;
  chapter?: string;
  lesson?: string;
  questionType?: string;
}

export interface CreateBankQuestionsPayload {
  scope: BankScope;
  grade: string;
  chapter: string;
  lesson: string;
  questionType?: string;
  source?: string;
  subjectId?: number;
  chapterId?: number;
  lessonId?: number;
  questionTypeId?: number;
  questions: BankQuestionCreateItem[];
}

function asOptionalPositiveInt(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined;
}

export function validateCreateBankQuestionsPayload(
  input: unknown,
): ValidationResult<CreateBankQuestionsPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const scope: BankScope = input.scope === 'teacher' ? 'teacher' : 'd1';
  const grade = asTrimmedString(input.grade) || 'Toán 1';
  const chapter = asTrimmedString(input.chapter).slice(0, 160);
  const lesson = asTrimmedString(input.lesson).slice(0, 160);
  const questionType = asTrimmedString(input.questionType).slice(0, 160);
  const source = asTrimmedString(input.source).slice(0, 200);
  const subjectId = asOptionalPositiveInt(input.subjectId);
  const chapterId = asOptionalPositiveInt(input.chapterId);
  const lessonId = asOptionalPositiveInt(input.lessonId);
  const questionTypeId = asOptionalPositiveInt(input.questionTypeId);
  const normalizedQ = normalizeExamQuestions(input.questions);
  if (!normalizedQ.ok) {
    return { ok: false, errors: normalizedQ.errors };
  }

  const rawList = Array.isArray(input.questions) ? input.questions : [];
  const enrichedQuestions: BankQuestionCreateItem[] = normalizedQ.questions.map((q, idx) => {
    const raw = isPlainObject(rawList[idx]) ? rawList[idx] : null;
    if (!raw) return q;
    const itemGrade = asTrimmedString(raw.grade).slice(0, 80);
    const itemChapter = asTrimmedString(raw.chapter).slice(0, 160);
    const itemLesson = asTrimmedString(raw.lesson).slice(0, 160);
    const itemQuestionType = asTrimmedString(
      raw.questionType ?? raw.question_type ?? raw.dang_toan,
    ).slice(0, 160);

    return {
      ...q,
      ...(itemGrade ? { grade: itemGrade } : {}),
      ...(itemChapter ? { chapter: itemChapter } : {}),
      ...(itemLesson ? { lesson: itemLesson } : {}),
      ...(itemQuestionType ? { questionType: itemQuestionType } : {}),
    };
  });

  return {
    ok: true,
    data: {
      scope,
      grade,
      chapter,
      lesson,
      ...(questionType ? { questionType } : {}),
      ...(source ? { source } : {}),
      ...(subjectId !== undefined ? { subjectId } : {}),
      ...(chapterId !== undefined ? { chapterId } : {}),
      ...(lessonId !== undefined ? { lessonId } : {}),
      ...(questionTypeId !== undefined ? { questionTypeId } : {}),
      questions: enrichedQuestions,
    },
  };
}

export interface UpdateBankQuestionPayload {
  grade: string;
  chapter: string;
  lesson: string;
  questionType?: string;
  subjectId?: number;
  chapterId?: number;
  lessonId?: number;
  questionTypeId?: number;
  question: ExamQuestion;
  syncLinkedExams: boolean;
  includeSubmittedOfficial: boolean;
}

export function validateUpdateBankQuestionPayload(
  input: unknown,
): ValidationResult<UpdateBankQuestionPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const grade = asTrimmedString(input.grade).slice(0, 80) || 'Toán 1';
  const chapter = asTrimmedString(input.chapter).slice(0, 160);
  const lesson = asTrimmedString(input.lesson).slice(0, 160);
  const questionType = asTrimmedString(
    input.questionType ?? input.question_type ?? input.dang_toan,
  ).slice(0, 160);
  const subjectId = asOptionalPositiveInt(input.subjectId);
  const chapterId = asOptionalPositiveInt(input.chapterId);
  const lessonId = asOptionalPositiveInt(input.lessonId);
  const questionTypeId = asOptionalPositiveInt(input.questionTypeId);

  const normalizedQ = normalizeExamQuestions([input]);
  if (!normalizedQ.ok) {
    return { ok: false, errors: normalizedQ.errors };
  }
  const firstQuestion = normalizedQ.questions[0];
  if (!firstQuestion) {
    return { ok: false, errors: ['Thiếu nội dung câu hỏi.'] };
  }

  const syncLinkedExams =
    input.syncLinkedExams === undefined ? true : Boolean(input.syncLinkedExams);
  const includeSubmittedOfficial = Boolean(input.includeSubmittedOfficial);

  return {
    ok: true,
    data: {
      grade,
      chapter,
      lesson,
      ...(questionType ? { questionType } : {}),
      ...(subjectId !== undefined ? { subjectId } : {}),
      ...(chapterId !== undefined ? { chapterId } : {}),
      ...(lessonId !== undefined ? { lessonId } : {}),
      ...(questionTypeId !== undefined ? { questionTypeId } : {}),
      question: firstQuestion,
      syncLinkedExams,
      includeSubmittedOfficial,
    },
  };
}

function isSafeLinkUrl(value: string): boolean {
  if (!value) return true;
  if (value.startsWith('/')) return true;
  return /^https?:\/\//i.test(value);
}

function asStringIdList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string' && item.trim()) {
      out.push(item.trim().slice(0, 120));
    }
  }
  return [...new Set(out)];
}

export interface AddTeacherStudentPayload {
  email: string;
  fullName: string;
  studentClass: string;
  studentCode: string;
  notes: string;
  password?: string;
  sendEmail: boolean;
}

export function validateAddTeacherStudentPayload(
  input: unknown,
): ValidationResult<AddTeacherStudentPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  const email = asTrimmedString(input.email).toLowerCase();
  const fullName = asTrimmedString(input.fullName).slice(0, 120);
  const studentClass = asTrimmedString(input.studentClass).slice(0, 50);
  const studentCode = asTrimmedString(input.studentCode).slice(0, 40);
  const notes = asTrimmedString(input.notes).slice(0, 500);
  const password =
    typeof input.password === 'string' && input.password ? input.password : undefined;
  const sendEmail = input.sendEmail === undefined ? true : Boolean(input.sendEmail);

  if (!EMAIL_RE.test(email) || email.length > 160) {
    errors.push('Email học sinh không hợp lệ.');
  }
  if (fullName && fullName.length < 2) {
    errors.push('Họ tên học sinh phải từ 2 ký tự trở lên.');
  }
  if (password !== undefined && (password.length < 6 || password.length > 128)) {
    errors.push('Mật khẩu phải từ 6 đến 128 ký tự.');
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      email,
      fullName,
      studentClass,
      studentCode,
      notes,
      ...(password !== undefined ? { password } : {}),
      sendEmail,
    },
  };
}

export interface CreateAssignmentPayload {
  assignmentType: AssignmentType;
  title: string;
  description: string;
  examId: string | null;
  lessonUrl: string | null;
  studentIds: string[];
  targetClass: string;
  dueAt: string | null;
  sendEmail: boolean;
}

const ASSIGNMENT_TYPES: readonly AssignmentType[] = ['lesson', 'exam', 'homework'];
const ASSIGNMENT_STATUSES: readonly AssignmentStatus[] = ['assigned', 'in_progress', 'completed'];

export function validateCreateAssignmentPayload(
  input: unknown,
): ValidationResult<CreateAssignmentPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  const typeRaw = asTrimmedString(input.assignmentType || 'lesson') as AssignmentType;
  if (!ASSIGNMENT_TYPES.includes(typeRaw)) {
    errors.push('Loại bài giao phải là lesson, exam hoặc homework.');
  }

  const title = asTrimmedString(input.title).slice(0, 200);
  if (title.length < 2) {
    errors.push('Tiêu đề bài giao phải từ 2 đến 200 ký tự.');
  }

  const description =
    typeof input.description === 'string' ? input.description.trim().slice(0, 2000) : '';
  const examIdRaw = asTrimmedString(input.examId);
  const examId = examIdRaw || null;
  if (typeRaw === 'exam' && !examId) {
    errors.push('Vui lòng chọn đề thi để giao.');
  }

  const lessonUrlRaw = asTrimmedString(input.lessonUrl).slice(0, 500);
  if (lessonUrlRaw && !isSafeLinkUrl(lessonUrlRaw)) {
    errors.push('Đường dẫn bài học không hợp lệ (chỉ chấp nhận /... hoặc https://...).');
  }

  const studentIds = asStringIdList(input.studentIds);
  const targetClass = asTrimmedString(input.targetClass).slice(0, 50);
  if (studentIds.length === 0 && !targetClass) {
    errors.push('Vui lòng chọn ít nhất 1 học sinh hoặc 1 lớp học.');
  }

  const dueAt = parseOptionalIsoDate(input.dueAt);
  if (dueAt === undefined) {
    errors.push('Hạn nộp không hợp lệ.');
  }

  const sendEmail = input.sendEmail === undefined ? true : Boolean(input.sendEmail);

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      assignmentType: typeRaw,
      title,
      description,
      examId,
      lessonUrl: lessonUrlRaw || null,
      studentIds,
      targetClass,
      dueAt: dueAt ?? null,
      sendEmail,
    },
  };
}

export interface SendNotificationPayload {
  title: string;
  message: string;
  linkUrl: string | null;
  studentIds: string[];
  targetClass: string;
  sendEmail: boolean;
}

export function validateSendNotificationPayload(
  input: unknown,
): ValidationResult<SendNotificationPayload> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const errors: string[] = [];
  const title = asTrimmedString(input.title).slice(0, 200);
  const message = typeof input.message === 'string' ? input.message.trim().slice(0, 2000) : '';
  const linkUrlRaw = asTrimmedString(input.linkUrl).slice(0, 500);
  const studentIds = asStringIdList(input.studentIds);
  const targetClass = asTrimmedString(input.targetClass).slice(0, 50);
  const sendEmail = input.sendEmail === undefined ? true : Boolean(input.sendEmail);

  if (title.length < 2) {
    errors.push('Tiêu đề thông báo phải từ 2 đến 200 ký tự.');
  }
  if (!message) {
    errors.push('Vui lòng nhập nội dung thông báo.');
  }
  if (linkUrlRaw && !isSafeLinkUrl(linkUrlRaw)) {
    errors.push('Đường dẫn đính kèm không hợp lệ.');
  }
  if (studentIds.length === 0 && !targetClass) {
    errors.push('Vui lòng chọn ít nhất 1 học sinh hoặc 1 lớp học.');
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      title,
      message,
      linkUrl: linkUrlRaw || null,
      studentIds,
      targetClass,
      sendEmail,
    },
  };
}

export function validateAssignmentStatusPayload(
  input: unknown,
): ValidationResult<{ status: AssignmentStatus }> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const status = asTrimmedString(input.status) as AssignmentStatus;
  if (!ASSIGNMENT_STATUSES.includes(status)) {
    return { ok: false, errors: ['Trạng thái không hợp lệ.'] };
  }
  return { ok: true, data: { status } };
}

export type TaxonomyLevel = 'subject' | 'chapter' | 'lesson' | 'question_type';
export type ChildTaxonomyLevel = Exclude<TaxonomyLevel, 'subject'>;

const CHILD_TAXONOMY_LEVELS: readonly ChildTaxonomyLevel[] = ['chapter', 'lesson', 'question_type'];
const ALL_TAXONOMY_LEVELS: readonly TaxonomyLevel[] = [
  'subject',
  'chapter',
  'lesson',
  'question_type',
];

export function isTaxonomyLevel(value: string): value is TaxonomyLevel {
  return (ALL_TAXONOMY_LEVELS as readonly string[]).includes(value);
}

export function validateRenameTaxonomyPayload(input: unknown): ValidationResult<{ name: string }> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const name = asTrimmedString(input.name).slice(0, 160);
  if (!name) {
    return { ok: false, errors: ['Tên chuyên mục không được để trống.'] };
  }
  return { ok: true, data: { name } };
}

export function validateReorderTaxonomyPayload(
  input: unknown,
): ValidationResult<{ level: ChildTaxonomyLevel; parentId: number; orderedIds: number[] }> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const level = asTrimmedString(input.level);
  if (!(CHILD_TAXONOMY_LEVELS as readonly string[]).includes(level)) {
    return {
      ok: false,
      errors: ['Cấp chuyên mục không hợp lệ (chapter | lesson | question_type).'],
    };
  }
  const parentId = asOptionalPositiveInt(input.parentId);
  if (parentId === undefined) {
    return { ok: false, errors: ['parentId phải là số nguyên dương.'] };
  }
  if (!Array.isArray(input.orderedIds) || input.orderedIds.length === 0) {
    return { ok: false, errors: ['orderedIds phải là mảng ID không rỗng.'] };
  }
  if (input.orderedIds.length > 500) {
    return { ok: false, errors: ['Tối đa 500 chuyên mục mỗi lần sắp xếp.'] };
  }
  const seen = new Set<number>();
  const orderedIds: number[] = [];
  for (const rawId of input.orderedIds) {
    const id = asOptionalPositiveInt(rawId);
    if (id === undefined) {
      return { ok: false, errors: ['Mỗi ID trong orderedIds phải là số nguyên dương.'] };
    }
    if (seen.has(id)) {
      return { ok: false, errors: ['orderedIds không được chứa ID trùng lặp.'] };
    }
    seen.add(id);
    orderedIds.push(id);
  }
  return {
    ok: true,
    data: { level: level as ChildTaxonomyLevel, parentId, orderedIds },
  };
}

export function validateMoveTaxonomyPayload(
  input: unknown,
): ValidationResult<{ level: ChildTaxonomyLevel; id: number; targetParentId: number }> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const level = asTrimmedString(input.level);
  if (!(CHILD_TAXONOMY_LEVELS as readonly string[]).includes(level)) {
    return {
      ok: false,
      errors: ['Cấp chuyên mục không hợp lệ (chapter | lesson | question_type).'],
    };
  }
  const id = asOptionalPositiveInt(input.id);
  const targetParentId = asOptionalPositiveInt(input.targetParentId);
  if (id === undefined || targetParentId === undefined) {
    return { ok: false, errors: ['id và targetParentId phải là số nguyên dương.'] };
  }
  return {
    ok: true,
    data: { level: level as ChildTaxonomyLevel, id, targetParentId },
  };
}

export function validateMergeTaxonomyPayload(
  input: unknown,
): ValidationResult<{ level: TaxonomyLevel; sourceId: number; targetId: number }> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Dữ liệu phải là JSON object.'] };
  }
  const level = asTrimmedString(input.level);
  if (!isTaxonomyLevel(level)) {
    return { ok: false, errors: ['Cấp chuyên mục không hợp lệ.'] };
  }
  const sourceId = asOptionalPositiveInt(input.sourceId);
  const targetId = asOptionalPositiveInt(input.targetId);
  if (sourceId === undefined || targetId === undefined) {
    return { ok: false, errors: ['sourceId và targetId phải là số nguyên dương.'] };
  }
  if (sourceId === targetId) {
    return { ok: false, errors: ['Không thể gộp chuyên mục vào chính nó.'] };
  }
  return {
    ok: true,
    data: { level, sourceId, targetId },
  };
}
