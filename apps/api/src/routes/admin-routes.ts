import {
  normalizeMsqCorrectOption,
  TEACHER_PRIVATE_BANK_SOURCE,
  type AdminExamDetail,
  type AdminExamSummary,
  type AdminSubmissionDetail,
  type AdminSubmissionSummary,
  type BankQuestionRecord,
  type BankQuestionSyncSummary,
  type BankScope,
  type ExamBankImportSummary,
  type ExamQuestion,
  type SubmissionQuestionGrade,
  type TeacherStudentRecord,
} from '@toan1/shared';
import type { BankQuestionRow, UserRow } from '../repositories/types.js';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { hashPassword, toPublicUser } from '../services/auth-service.js';
import { buildLmsNotificationEmail } from '../services/email-service.js';
import {
  extractD1BankQuestionId,
  extractExamBankLinks,
} from '../services/bank-dynamic-hydrator.js';
import {
  applyEssayGrades,
  countQuestionTypes,
  detectExamGrade,
  resolveAttemptSnapshot,
  slugifyExamTitle,
} from '../services/exam-grader.js';
import {
  isTaxonomyLevel,
  validateAddTeacherStudentPayload,
  validateAdminCreateUserPayload,
  validateAdminUpdateUserPayload,
  validateCreateAssignmentPayload,
  validateCreateBankQuestionsPayload,
  validateExamPayload,
  validateGradeEssayPayload,
  validateMergeTaxonomyPayload,
  validateMoveTaxonomyPayload,
  validateRenameTaxonomyPayload,
  validateReorderTaxonomyPayload,
  validateSendNotificationPayload,
  validateUpdateBankQuestionPayload,
} from '../validators/exam-auth-schemas.js';
import {
  authenticateRequest,
  createId,
  hasRole,
  jsonResponse,
  LARGE_JSON_BODY_BYTES,
  resolveSiteOrigin,
  toPublicExamSummary,
  type RouterContext,
} from './helpers.js';

const DANG_TOAN_LABELS: Record<string, string> = {
  'phuong-trinh-quy-ve-bac-nhat': 'Phương trình quy về bậc nhất',
  'he-phuong-trinh-bac-nhat-hai-an': 'Hệ phương trình bậc nhất hai ẩn',
  'bat-dang-thuc-bat-phuong-trinh': 'Bất đẳng thức & Bất phương trình',
  'can-bac-hai-can-bac-ba': 'Căn bậc hai & Căn bậc ba',
  'he-thuc-luong-tam-giac-vuong': 'Hệ thức lượng trong tam giác vuông',
  'duong-tron': 'Đường tròn',
  'ham-so-bac-hai': 'Hàm số bậc hai',
  'phuong-trinh-bac-hai': 'Phương trình bậc hai',
  'thong-ke-xac-suat': 'Thống kê & Xác suất',
  'hinh-hoc-khong-gian': 'Hình học không gian',
};

function formatDangToanToLessonName(dangToan: string): string {
  const raw = dangToan.trim();
  if (!raw) return '';
  if (!raw.includes('-')) return raw;

  const stripped = raw
    .toLowerCase()
    .replace(/^toan-\d+-(?:g?hk[12]-)?/, '')
    .replace(/^-+|-+$/g, '');

  if (DANG_TOAN_LABELS[stripped]) {
    return DANG_TOAN_LABELS[stripped];
  }

  const words = (stripped || raw).replace(/-/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : raw;
}

function detectBankChapterFromText(text: string): string | undefined {
  const source = text.trim();
  if (!source) return undefined;
  if (/gi[uữ]a\s*h[oọ]c\s*k[yỳ]\s*(?:1|i\b)|ghk[-\s_]*1\b/i.test(source)) {
    return 'Giữa học kỳ 1';
  }
  if (/gi[uữ]a\s*h[oọ]c\s*k[yỳ]\s*(?:2|ii\b)|ghk[-\s_]*2\b/i.test(source)) {
    return 'Giữa học kỳ 2';
  }
  if (/h[oọ]c\s*k[yỳ]\s*(?:2|ii\b)|hk[-\s_]*2\b/i.test(source)) {
    return 'Học kỳ 2';
  }
  if (/h[oọ]c\s*k[yỳ]\s*(?:1|i\b)|hk[-\s_]*1\b/i.test(source)) {
    return 'Học kỳ 1';
  }
  return undefined;
}

function normalizeBankGradeLabel(
  rawGrade?: string,
  fallbackTitle?: string,
  fallbackDangToan?: string,
): string {
  const gradeRe = /(?:to[aá]n|l[oớ]p|toan)[-\s_]*?(1[0-2]|[1-9])\b/i;
  for (const candidate of [rawGrade, fallbackTitle, fallbackDangToan]) {
    if (!candidate) continue;
    const match = gradeRe.exec(candidate.trim());
    if (match?.[1]) {
      return `Toán ${match[1]}`;
    }
  }
  const cleaned = rawGrade?.trim() ?? '';
  if (cleaned && cleaned !== 'Khác') {
    return cleaned;
  }
  return 'Khác';
}

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function toBankQuestionRecord(r: BankQuestionRow): BankQuestionRecord {
  return {
    id: r.id,
    grade: r.grade,
    chapter: r.chapter,
    lesson: r.lesson,
    questionType: r.question_type || undefined,
    questionTypeId: r.question_type_id ?? undefined,
    type: r.type,
    question: r.question,
    option_a: r.option_a || undefined,
    option_b: r.option_b || undefined,
    option_c: r.option_c || undefined,
    option_d: r.option_d || undefined,
    correct_option: r.correct_option || undefined,
    explanation: r.explanation || undefined,
    difficulty: r.difficulty,
    isDynamic: r.is_dynamic === 1 ? true : undefined,
    source: r.source || undefined,
    bankScope: r.is_shared === 0 || r.source === TEACHER_PRIVATE_BANK_SOURCE ? 'teacher' : 'd1',
    createdBy: r.created_by,
    createdAt: r.created_at,
  };
}

function generateTempPassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)] ?? 'x';
  }
  return out;
}

function toFullSiteUrl(ctx: RouterContext, linkUrl: string | null): string | null {
  if (!linkUrl) return null;
  if (/^https?:\/\//i.test(linkUrl)) return linkUrl;
  const origin = resolveSiteOrigin(ctx);
  return `${origin}${linkUrl.startsWith('/') ? '' : '/'}${linkUrl}`;
}

async function resolveTeacherStudents(
  ctx: RouterContext,
  actor: UserRow,
): Promise<TeacherStudentRecord[]> {
  const creatorScope = actor.role === 'admin' ? undefined : actor.id;
  const [rosterRows, submissions, allUsers] = await Promise.all([
    ctx.repo.listTeacherRosterStudents(actor.id),
    ctx.repo.listAdminSubmissions(creatorScope),
    actor.role === 'admin' ? ctx.repo.listUsers() : Promise.resolve<UserRow[]>([]),
  ]);

  const subsByKey = new Map<string, AdminSubmissionSummary[]>();
  for (const sub of submissions) {
    const key = sub.userId || sub.studentEmail.trim().toLowerCase() || `guest:${sub.studentName}`;
    const list = subsByKey.get(key) ?? [];
    list.push(sub);
    subsByKey.set(key, list);
  }

  const recordMap = new Map<string, TeacherStudentRecord>();

  const computeSubStats = (list: AdminSubmissionSummary[] | undefined) => {
    if (!list || list.length === 0) {
      return { attempts: 0, avgPercentage: 0, bestPercentage: 0, lastSubmittedAt: null };
    }
    const graded = list.filter((s) => s.gradingStatus === 'graded');
    const avgPercentage = graded.length
      ? Math.round(graded.reduce((sum, s) => sum + s.percentage, 0) / graded.length)
      : 0;
    const bestPercentage = graded.reduce((max, s) => Math.max(max, s.percentage), 0);
    const lastSubmittedAt =
      list
        .map((s) => s.submittedAt ?? '')
        .filter(Boolean)
        .sort()
        .pop() ?? null;
    return { attempts: list.length, avgPercentage, bestPercentage, lastSubmittedAt };
  };

  for (const r of rosterRows) {
    const subList =
      subsByKey.get(r.student_id) ?? subsByKey.get(r.email.trim().toLowerCase()) ?? [];
    const stats = computeSubStats(subList);
    recordMap.set(r.student_id, {
      id: r.student_id,
      rosterId: r.roster_id,
      email: r.email,
      fullName: r.full_name,
      studentClass: r.class_name || r.student_class,
      studentCode: r.student_code,
      notes: r.notes,
      source: subList.length > 0 ? 'both' : 'roster',
      ...stats,
      createdAt: r.created_at || r.user_created_at,
    });
  }

  if (actor.role === 'admin') {
    for (const u of allUsers) {
      if (u.role !== 'student' || recordMap.has(u.id)) continue;
      const subList = subsByKey.get(u.id) ?? subsByKey.get(u.email.trim().toLowerCase()) ?? [];
      const stats = computeSubStats(subList);
      recordMap.set(u.id, {
        id: u.id,
        rosterId: null,
        email: u.email,
        fullName: u.full_name,
        studentClass: u.student_class,
        studentCode: u.student_code,
        notes: '',
        source: subList.length > 0 ? 'both' : 'roster',
        ...stats,
        createdAt: u.created_at,
      });
    }
  }

  for (const [key, list] of subsByKey.entries()) {
    const first = list[0];
    if (!first) continue;
    const existingById = first.userId ? recordMap.get(first.userId) : undefined;
    if (existingById) continue;

    // Avoid duplicate key if matched by email earlier
    const matchedByEmail = [...recordMap.values()].find(
      (rec) => first.studentEmail && rec.email.toLowerCase() === first.studentEmail.toLowerCase(),
    );
    if (matchedByEmail) continue;

    const stats = computeSubStats(list);
    const resolvedId = first.userId || key;
    recordMap.set(resolvedId, {
      id: resolvedId,
      rosterId: null,
      email: first.studentEmail,
      fullName: first.studentName,
      studentClass: first.studentClass,
      studentCode: first.studentCode || '',
      notes: '',
      source: 'exam',
      ...stats,
      createdAt: first.createdAt,
    });
  }

  return [...recordMap.values()].sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi'));
}

async function resolveTargetStudentUsers(
  ctx: RouterContext,
  actor: UserRow,
  studentIds: readonly string[],
  targetClass: string,
): Promise<UserRow[]> {
  const candidateIds = new Set<string>(studentIds);

  if (targetClass) {
    const visibleStudents = await resolveTeacherStudents(ctx, actor);
    const normalizedClass = targetClass.trim().toLowerCase();
    for (const s of visibleStudents) {
      if (s.studentClass.trim().toLowerCase() === normalizedClass) {
        candidateIds.add(s.id);
      }
    }
  }

  const resolved: UserRow[] = [];
  const seen = new Set<string>();
  for (const id of candidateIds) {
    if (!id || seen.has(id) || id.startsWith('guest:')) continue;
    const user = await ctx.repo.getUserById(id);
    if (!user || user.is_active !== 1 || user.role !== 'student') continue;
    seen.add(user.id);
    resolved.push(user);
  }
  return resolved;
}

export async function handleAdminRoutes(
  request: Request,
  path: string,
  url: URL,
  ctx: RouterContext,
): Promise<Response | null> {
  if (!path.startsWith('/api/v1/admin')) {
    return null;
  }

  const method = request.method;
  const auth = await authenticateRequest(request, ctx.repo);
  if (!auth) {
    return jsonResponse({ error: 'Vui lòng đăng nhập để truy cập trang quản trị.' }, 401);
  }
  if (!hasRole(auth.user, ['teacher', 'admin'])) {
    return jsonResponse({ error: 'Bạn không có quyền Giáo viên hoặc Admin.' }, 403);
  }

  const creatorScope = auth.user.role === 'admin' ? undefined : auth.user.id;

  // Overview stats
  if (method === 'GET' && path === '/api/v1/admin/overview') {
    const stats = await ctx.repo.getAdminOverviewStats(creatorScope);
    return jsonResponse({ stats });
  }

  // List & create exams
  if (method === 'GET' && path === '/api/v1/admin/exams') {
    const rows = await ctx.repo.listAdminExams(creatorScope);
    const items: AdminExamSummary[] = rows.map((row) => ({
      ...toPublicExamSummary(row),
      submissionCount: row.submission_count,
    }));
    return jsonResponse({ items });
  }

  if (method === 'POST' && path === '/api/v1/admin/exams') {
    const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateExamPayload(parsedBody.data, true);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Dữ liệu đề thi không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const data = validation.data;
    const baseSlug = slugifyExamTitle(data.title);
    let slug = baseSlug;
    let suffix = 2;
    while (await ctx.repo.examSlugExists(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const counts = countQuestionTypes(data.questions);
    const resolvedGrade =
      data.grade && data.grade !== 'Khác' ? data.grade : detectExamGrade(data.title);
    const passwordHash = data.password ? await hashPassword(data.password) : null;

    const created = await ctx.repo.insertExam({
      id: createId(),
      slug,
      title: data.title,
      description: data.description,
      grade: resolvedGrade,
      subject: data.subject,
      sourceType: data.sourceType,
      questionsJson: JSON.stringify(data.questions),
      questionCount: data.questions.length,
      mcqCount: counts.mcq,
      msqCount: counts.msq,
      saCount: counts.sa,
      tlCount: counts.tl,
      timeLimitMinutes: data.timeLimitMinutes,
      maxAttempts: data.maxAttempts,
      shuffleQuestions: data.shuffleQuestions ? 1 : 0,
      shuffleOptions: data.shuffleOptions ? 1 : 0,
      showResultsMode: data.showResultsMode,
      showCorrectAnswers: data.showCorrectAnswers ? 1 : 0,
      isOfficialExam: data.isOfficialExam ? 1 : 0,
      openAt: data.openAt,
      closeAt: data.closeAt,
      examConfigJson: JSON.stringify(data.examConfig ?? {}),
      passwordHash,
      status: data.status,
      isPublic: data.isPublic ? 1 : 0,
      createdBy: auth.user.id,
      createdByName: auth.user.full_name,
    });

    await ctx.repo.syncExamBankQuestions(
      created.id,
      extractExamBankLinks(created.id, data.questions),
    );

    let bankImport: ExamBankImportSummary | undefined;
    let bankImportError: string | undefined;
    let finalExamQuestions = data.questions;
    const shouldImportToBank = data.bankImport ? data.bankImport.enabled : true;
    if (data.sourceType === 'json' && shouldImportToBank) {
      const targetScope: BankScope = auth.user.role === 'admin' ? 'd1' : 'teacher';
      const bankCandidates = data.questions.filter((q) => !q.source_bank);
      if (bankCandidates.length > 0) {
        const firstDangToan = bankCandidates.find((q) => q.dang_toan)?.dang_toan ?? '';
        const overrideGrade = data.bankImport?.grade?.trim() || '';
        const overrideChapter = data.bankImport?.chapter?.trim() || '';
        const overrideLesson =
          data.bankImport?.lesson?.trim() || data.bankImport?.examTitle?.trim() || '';
        const overrideQuestionType = data.bankImport?.questionType?.trim() || '';
        const examBankGrade = overrideGrade
          ? normalizeBankGradeLabel(overrideGrade)
          : normalizeBankGradeLabel(resolvedGrade, data.title, firstDangToan);
        const examBankChapter =
          overrideChapter ||
          detectBankChapterFromText(data.title) ||
          detectBankChapterFromText(firstDangToan) ||
          'Đề thi JSON';
        const examBankLesson = overrideLesson || data.title;

        try {
          const requestedExamSource = (
            data.bankImport?.source?.trim() ||
            data.title.trim() ||
            ''
          ).slice(0, 200);
          const sanitizedExamSource =
            requestedExamSource && requestedExamSource !== TEACHER_PRIVATE_BANK_SOURCE
              ? requestedExamSource
              : undefined;
          const fallbackSource =
            targetScope === 'teacher'
              ? (sanitizedExamSource ?? TEACHER_PRIVATE_BANK_SOURCE)
              : (sanitizedExamSource ?? 'json_exam');

          const inserted = await ctx.repo.insertBankQuestions(
            bankCandidates.map((q) => {
              const candidateSource = q.source?.trim();
              const resolvedSource =
                candidateSource && candidateSource !== TEACHER_PRIVATE_BANK_SOURCE
                  ? candidateSource.slice(0, 200)
                  : fallbackSource;
              return {
                grade: overrideGrade
                  ? examBankGrade
                  : q.grade
                    ? normalizeBankGradeLabel(q.grade, undefined, q.dang_toan)
                    : examBankGrade,
                chapter:
                  overrideChapter ||
                  q.chapter?.trim() ||
                  (q.dang_toan ? detectBankChapterFromText(q.dang_toan) : undefined) ||
                  examBankChapter,
                lesson:
                  overrideLesson ||
                  q.lesson?.trim() ||
                  (q.dang_toan ? formatDangToanToLessonName(q.dang_toan) : '') ||
                  examBankLesson,
                questionType: overrideQuestionType || q.dang_toan?.trim() || undefined,
                type: q.type,
                question: q.question,
                optionA: q.option_a ?? '',
                optionB: q.option_b ?? '',
                optionC: q.option_c ?? '',
                optionD: q.option_d ?? '',
                correctOption:
                  q.type === 'msq'
                    ? normalizeMsqCorrectOption(q.correct_option ?? '')
                    : (q.correct_option ?? ''),
                explanation: q.explanation ?? '',
                difficulty: q.difficulty ?? 'medium',
                isDynamic: q.is_dynamic,
                source: resolvedSource,
                isShared: targetScope !== 'teacher',
                createdBy: auth.user.id,
              };
            }),
          );
          if (inserted.length > 0) {
            bankImport = {
              scope: targetScope,
              insertedCount: inserted.length,
              grade: examBankGrade,
              chapter: examBankChapter,
              lesson: examBankLesson,
              ...(overrideQuestionType ? { questionType: overrideQuestionType } : {}),
            };
            if (inserted.length === bankCandidates.length) {
              let insertCursor = 0;
              const linkedQuestions = data.questions.map((q) => {
                if (q.source_bank) return q;
                const rec = inserted[insertCursor++];
                if (!rec) return q;
                const numId = Number(rec.id);
                if (!Number.isInteger(numId) || numId <= 0) return q;
                return {
                  ...q,
                  source_bank: 'd1' as const,
                  bank_question_id: numId,
                };
              });
              finalExamQuestions = linkedQuestions;
              await ctx.repo.updateExamQuestionsJson(created.id, JSON.stringify(linkedQuestions));
              await ctx.repo.syncExamBankQuestions(
                created.id,
                extractExamBankLinks(created.id, linkedQuestions),
              );
            }
          }
        } catch (err) {
          console.error('[admin-routes] bank auto-import failed:', err);
          bankImportError =
            err instanceof Error ? err.message : 'Không thể ghi câu hỏi vào Ngân hàng D1.';
        }
      }
    }

    const exam: AdminExamDetail = {
      ...toPublicExamSummary(created),
      submissionCount: 0,
      questions: finalExamQuestions,
    };

    return jsonResponse(
      {
        exam,
        ...(bankImport ? { bankImport } : {}),
        ...(bankImportError ? { bankImportError } : {}),
      },
      201,
    );
  }

  const examIdMatch = /^\/api\/v1\/admin\/exams\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
  if (examIdMatch) {
    const examId = examIdMatch[1]!;
    const existing = await ctx.repo.getExamBySlugOrId(examId);
    if (!existing || existing.id !== examId) {
      return jsonResponse({ error: 'Không tìm thấy đề thi.' }, 404);
    }
    if (auth.user.role !== 'admin' && existing.created_by !== auth.user.id) {
      return jsonResponse({ error: 'Bạn không có quyền sửa đề thi của người khác.' }, 403);
    }

    if (method === 'GET') {
      const detail: AdminExamDetail = {
        ...toPublicExamSummary(existing),
        questions: parseJsonSafe<ExamQuestion[]>(existing.questions_json, []),
      };
      return jsonResponse({ exam: detail });
    }

    if (method === 'PUT') {
      const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }

      const validation = validateExamPayload(parsedBody.data, false);
      if (!validation.ok) {
        return jsonResponse(
          { error: 'Dữ liệu cập nhật đề thi không hợp lệ.', details: validation.errors },
          400,
        );
      }

      const data = validation.data;
      const counts = countQuestionTypes(data.questions);
      const nextPasswordHash =
        data.password === undefined
          ? undefined
          : data.password === null
            ? null
            : await hashPassword(data.password);

      const updated = await ctx.repo.updateExam(existing.id, {
        title: data.title || existing.title,
        description: data.description,
        grade: data.grade || existing.grade,
        subject: data.subject || existing.subject,
        questionsJson: JSON.stringify(data.questions),
        questionCount: data.questions.length,
        mcqCount: counts.mcq,
        msqCount: counts.msq,
        saCount: counts.sa,
        tlCount: counts.tl,
        timeLimitMinutes: data.timeLimitMinutes,
        maxAttempts: data.maxAttempts,
        shuffleQuestions: data.shuffleQuestions ? 1 : 0,
        shuffleOptions: data.shuffleOptions ? 1 : 0,
        showResultsMode: data.showResultsMode,
        showCorrectAnswers: data.showCorrectAnswers ? 1 : 0,
        isOfficialExam: data.isOfficialExam ? 1 : 0,
        openAt: data.openAt,
        closeAt: data.closeAt,
        examConfigJson: JSON.stringify(data.examConfig ?? {}),
        ...(nextPasswordHash !== undefined ? { passwordHash: nextPasswordHash } : {}),
        status: data.status,
        isPublic: data.isPublic ? 1 : 0,
      });

      if (!updated) {
        return jsonResponse({ error: 'Không thể cập nhật đề thi.' }, 404);
      }

      await ctx.repo.syncExamBankQuestions(
        updated.id,
        extractExamBankLinks(updated.id, data.questions),
      );

      const detail: AdminExamDetail = {
        ...toPublicExamSummary(updated),
        questions: data.questions,
      };
      return jsonResponse({ exam: detail });
    }

    if (method === 'DELETE') {
      await ctx.repo.deleteExam(existing.id);
      return jsonResponse({ deleted: true });
    }
  }

  // Submissions / Teacher Results
  if (method === 'GET' && path === '/api/v1/admin/results') {
    const examId = url.searchParams.get('examId') ?? undefined;
    const items = await ctx.repo.listAdminSubmissions(creatorScope, examId);
    return jsonResponse({ items });
  }

  const resultIdMatch = /^\/api\/v1\/admin\/results\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
  if (resultIdMatch) {
    const attempt = await ctx.repo.getExamAttemptById(resultIdMatch[1]!);
    if (!attempt) {
      return jsonResponse({ error: 'Không tìm thấy bài nộp.' }, 404);
    }
    const exam = await ctx.repo.getExamBySlugOrId(attempt.exam_id);
    if (!exam) {
      return jsonResponse({ error: 'Không tìm thấy đề thi.' }, 404);
    }
    if (auth.user.role !== 'admin' && exam.created_by !== auth.user.id) {
      return jsonResponse({ error: 'Bạn không có quyền xem bài nộp của đề thi khác.' }, 403);
    }

    if (method === 'GET') {
      const detail: AdminSubmissionDetail = {
        submission: {
          id: attempt.id,
          examId: exam.id,
          examTitle: exam.title,
          examSlug: exam.slug,
          userId: attempt.user_id,
          studentName: attempt.student_name,
          studentEmail: attempt.student_email,
          studentClass: attempt.student_class,
          studentCode: attempt.student_code ?? '',
          tabSwitchCount: attempt.tab_switch_count ?? 0,
          score: attempt.score,
          totalPoints: attempt.total_points,
          percentage: attempt.percentage,
          correctCount: attempt.correct_count,
          wrongCount: attempt.wrong_count,
          unansweredCount: attempt.unanswered_count,
          totalQuestions: exam.question_count,
          status: attempt.status,
          gradingStatus: attempt.grading_status,
          attemptNumber: attempt.attempt_number,
          timeSpentSeconds: attempt.time_spent_seconds,
          startedAt: attempt.started_at,
          submittedAt: attempt.submitted_at,
          createdAt: attempt.created_at,
        },
        questions: resolveAttemptSnapshot(attempt.snapshot_questions_json, exam.questions_json),
        answers: parseJsonSafe<Record<string, string>>(attempt.answers_json, {}),
        results: parseJsonSafe<SubmissionQuestionGrade[]>(attempt.result_details_json, []),
      };
      return jsonResponse({ detail });
    }

    if (method === 'DELETE') {
      await ctx.repo.deleteExamAttempt(attempt.id);
      return jsonResponse({ deleted: true });
    }
  }

  const gradeMatch = /^\/api\/v1\/admin\/results\/([a-zA-Z0-9_-]{1,100})\/grade$/.exec(path);
  if (method === 'POST' && gradeMatch) {
    const attempt = await ctx.repo.getExamAttemptById(gradeMatch[1]!);
    if (!attempt) {
      return jsonResponse({ error: 'Không tìm thấy bài nộp.' }, 404);
    }
    const exam = await ctx.repo.getExamBySlugOrId(attempt.exam_id);
    if (!exam) {
      return jsonResponse({ error: 'Không tìm thấy đề thi.' }, 404);
    }
    if (auth.user.role !== 'admin' && exam.created_by !== auth.user.id) {
      return jsonResponse({ error: 'Bạn không có quyền chấm bài nộp này.' }, 403);
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateGradeEssayPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse({ error: 'Điểm tự luận không hợp lệ.', details: validation.errors }, 400);
    }

    const existingResults = parseJsonSafe<SubmissionQuestionGrade[]>(
      attempt.result_details_json,
      [],
    );
    const regraded = applyEssayGrades(existingResults, validation.data.grades);
    const updated = await ctx.repo.updateAttemptEssayGrades(
      attempt.id,
      regraded.score,
      regraded.totalPoints,
      regraded.percentage,
      regraded.correctCount,
      regraded.wrongCount,
      regraded.unansweredCount,
      regraded.gradingStatus,
      JSON.stringify(regraded.results),
    );

    if (!updated) {
      return jsonResponse({ error: 'Không thể cập nhật điểm.' }, 404);
    }

    return jsonResponse({
      score: updated.score,
      totalPoints: updated.total_points,
      percentage: updated.percentage,
      gradingStatus: updated.grading_status,
      results: regraded.results,
    });
  }

  // Custom D1 Question Bank & Private Teacher Bank
  if (method === 'GET' && path === '/api/v1/admin/bank') {
    const grade = url.searchParams.get('grade') ?? undefined;
    const type = url.searchParams.get('type') ?? undefined;
    const scope: BankScope = url.searchParams.get('scope') === 'teacher' ? 'teacher' : 'd1';
    if (scope === 'teacher' && auth.user.role !== 'teacher') {
      return jsonResponse({ error: 'Ngân hàng GV chỉ dành cho tài khoản Giáo viên.' }, 403);
    }
    const rows = await ctx.repo.listBankQuestions({
      grade,
      type,
      scope,
      ...(scope === 'teacher' ? { ownerId: auth.user.id } : {}),
    });
    const items: BankQuestionRecord[] = rows.map(toBankQuestionRecord);
    return jsonResponse({ items });
  }

  if (method === 'POST' && path === '/api/v1/admin/bank') {
    const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateCreateBankQuestionsPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Câu hỏi ngân hàng không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const scope: BankScope =
      url.searchParams.get('scope') === 'teacher' || validation.data.scope === 'teacher'
        ? 'teacher'
        : 'd1';

    if (scope === 'teacher' && auth.user.role !== 'teacher') {
      return jsonResponse(
        {
          error:
            'Chỉ tài khoản Giáo viên mới tạo câu hỏi trong Ngân hàng GV. Admin vui lòng lưu vào Ngân hàng D1.',
        },
        403,
      );
    }

    if (scope === 'd1' && auth.user.role !== 'admin') {
      return jsonResponse(
        {
          error:
            'Chỉ Admin mới có quyền thêm câu hỏi vào Ngân hàng D1 chung. Vui lòng lưu vào Ngân hàng GV của bạn.',
        },
        403,
      );
    }

    const inserted = await ctx.repo.insertBankQuestions(
      validation.data.questions.map((q) => {
        const itemGrade = q.grade || validation.data.grade;
        const itemChapter = q.chapter ?? validation.data.chapter;
        const itemLesson = q.lesson ?? validation.data.lesson;
        const itemQuestionType = q.questionType ?? validation.data.questionType;

        const sameGrade = !q.grade || q.grade === validation.data.grade;
        const sameChapter = sameGrade && (!q.chapter || q.chapter === validation.data.chapter);
        const sameLesson = sameChapter && (!q.lesson || q.lesson === validation.data.lesson);
        const sameQType =
          sameLesson && (!q.questionType || q.questionType === validation.data.questionType);

        const requestedSource = (q.source?.trim() || validation.data.source?.trim() || '').slice(
          0,
          200,
        );
        const sanitizedSource =
          requestedSource && requestedSource !== TEACHER_PRIVATE_BANK_SOURCE
            ? requestedSource
            : undefined;
        const resolvedSource =
          scope === 'teacher' ? (sanitizedSource ?? TEACHER_PRIVATE_BANK_SOURCE) : sanitizedSource;

        return {
          grade: itemGrade,
          chapter: itemChapter,
          lesson: itemLesson,
          questionType: itemQuestionType,
          subjectId: sameGrade ? validation.data.subjectId : undefined,
          chapterId: sameChapter ? validation.data.chapterId : undefined,
          lessonId: sameLesson ? validation.data.lessonId : undefined,
          questionTypeId: sameQType ? validation.data.questionTypeId : undefined,
          type: q.type,
          question: q.question,
          optionA: q.option_a ?? '',
          optionB: q.option_b ?? '',
          optionC: q.option_c ?? '',
          optionD: q.option_d ?? '',
          correctOption: q.correct_option ?? '',
          explanation: q.explanation ?? '',
          difficulty: q.difficulty ?? 'medium',
          isDynamic: q.is_dynamic,
          source: resolvedSource,
          isShared: scope !== 'teacher',
          createdBy: auth.user.id,
        };
      }),
    );

    return jsonResponse(
      { insertedCount: inserted.length, items: inserted.map(toBankQuestionRecord) },
      201,
    );
  }

  // Admin-only D1 Taxonomy Manager endpoints
  if (path.startsWith('/api/v1/admin/bank/taxonomy')) {
    if (auth.user.role !== 'admin') {
      return jsonResponse(
        { error: 'Chỉ Admin mới có quyền quản lý chuyên mục Ngân hàng D1.' },
        403,
      );
    }

    const taxRenameMatch = /^\/api\/v1\/admin\/bank\/taxonomy\/([a-z_]+)\/(\d+)$/.exec(path);
    if (method === 'PATCH' && taxRenameMatch) {
      const levelRaw = taxRenameMatch[1]!;
      const nodeId = Number.parseInt(taxRenameMatch[2]!, 10);
      if (!isTaxonomyLevel(levelRaw) || !Number.isInteger(nodeId) || nodeId <= 0) {
        return jsonResponse({ error: 'Cấp hoặc ID chuyên mục không hợp lệ.' }, 400);
      }
      const parsedBody = await readJsonBodyWithLimit(request);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }
      const validation = validateRenameTaxonomyPayload(parsedBody.data);
      if (!validation.ok) {
        return jsonResponse({ error: validation.errors[0] ?? 'Tên không hợp lệ.' }, 400);
      }
      const updated = await ctx.repo.renameQuizBankNode(levelRaw, nodeId, validation.data.name);
      if (!updated) {
        return jsonResponse({ error: 'Không tìm thấy chuyên mục.' }, 404);
      }
      return jsonResponse({ item: updated });
    }

    if (method === 'POST' && path === '/api/v1/admin/bank/taxonomy/reorder') {
      const parsedBody = await readJsonBodyWithLimit(request);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }
      const validation = validateReorderTaxonomyPayload(parsedBody.data);
      if (!validation.ok) {
        return jsonResponse(
          {
            error: validation.errors[0] ?? 'Dữ liệu sắp xếp không hợp lệ.',
            details: validation.errors,
          },
          400,
        );
      }
      await ctx.repo.reorderQuizBankNodes(
        validation.data.level,
        validation.data.parentId,
        validation.data.orderedIds,
      );
      return jsonResponse({ reordered: true });
    }

    if (method === 'POST' && path === '/api/v1/admin/bank/taxonomy/move') {
      const parsedBody = await readJsonBodyWithLimit(request);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }
      const validation = validateMoveTaxonomyPayload(parsedBody.data);
      if (!validation.ok) {
        return jsonResponse(
          {
            error: validation.errors[0] ?? 'Dữ liệu chuyển chuyên mục không hợp lệ.',
            details: validation.errors,
          },
          400,
        );
      }
      const moved = await ctx.repo.moveQuizBankNode(
        validation.data.level,
        validation.data.id,
        validation.data.targetParentId,
      );
      if (!moved) {
        return jsonResponse({ error: 'Không tìm thấy chuyên mục nguồn hoặc mục cha đích.' }, 404);
      }
      return jsonResponse({ moved: true });
    }

    if (method === 'POST' && path === '/api/v1/admin/bank/taxonomy/merge') {
      const parsedBody = await readJsonBodyWithLimit(request);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }
      const validation = validateMergeTaxonomyPayload(parsedBody.data);
      if (!validation.ok) {
        return jsonResponse(
          {
            error: validation.errors[0] ?? 'Dữ liệu gộp chuyên mục không hợp lệ.',
            details: validation.errors,
          },
          400,
        );
      }
      const result = await ctx.repo.mergeQuizBankNodes(
        validation.data.level,
        validation.data.sourceId,
        validation.data.targetId,
      );
      if (!result) {
        return jsonResponse({ error: 'Không tìm thấy chuyên mục nguồn hoặc đích.' }, 404);
      }
      return jsonResponse({ merged: true, movedQuestions: result.movedQuestions });
    }

    return jsonResponse({ error: 'Not Found', path }, 404);
  }

  const bankItemMatch = /^\/api\/v1\/admin\/bank\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
  if (bankItemMatch) {
    const questionId = bankItemMatch[1]!;

    if (method === 'PUT' || method === 'DELETE') {
      const existing = await ctx.repo.getBankQuestionById(questionId);
      if (!existing) {
        return jsonResponse({ error: 'Không tìm thấy câu hỏi.' }, 404);
      }
      const isTeacherPrivate =
        existing.is_shared === 0 || existing.source === TEACHER_PRIVATE_BANK_SOURCE;
      if (isTeacherPrivate) {
        if (auth.user.role !== 'teacher' || existing.created_by !== auth.user.id) {
          return jsonResponse(
            {
              error:
                'Bạn không có quyền chỉnh sửa hoặc xóa câu hỏi trong Ngân hàng GV của người khác.',
            },
            403,
          );
        }
      } else if (auth.user.role !== 'admin') {
        return jsonResponse(
          { error: 'Chỉ Admin mới có quyền chỉnh sửa hoặc xóa câu hỏi trong Ngân hàng D1 chung.' },
          403,
        );
      }
    }

    if (method === 'PUT') {
      const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }

      const validation = validateUpdateBankQuestionPayload(parsedBody.data);
      if (!validation.ok) {
        return jsonResponse(
          { error: 'Câu hỏi ngân hàng không hợp lệ.', details: validation.errors },
          400,
        );
      }

      const q = validation.data.question;
      const updated = await ctx.repo.updateBankQuestion(questionId, {
        grade: validation.data.grade,
        chapter: validation.data.chapter,
        lesson: validation.data.lesson,
        questionType: validation.data.questionType,
        subjectId: validation.data.subjectId,
        chapterId: validation.data.chapterId,
        lessonId: validation.data.lessonId,
        questionTypeId: validation.data.questionTypeId,
        type: q.type,
        question: q.question,
        optionA: q.option_a ?? '',
        optionB: q.option_b ?? '',
        optionC: q.option_c ?? '',
        optionD: q.option_d ?? '',
        correctOption: q.correct_option ?? '',
        explanation: q.explanation ?? '',
        difficulty: q.difficulty ?? 'medium',
        isDynamic: q.is_dynamic,
        updatedBy: auth.user.id,
      });
      if (!updated) {
        return jsonResponse({ error: 'Không tìm thấy câu hỏi.' }, 404);
      }

      const syncSummary: BankQuestionSyncSummary = {
        linkedExamCount: 0,
        syncedExamCount: 0,
        skippedSubmittedCount: 0,
      };

      if (validation.data.syncLinkedExams) {
        const numericBankId = Number(questionId);
        if (Number.isInteger(numericBankId) && numericBankId > 0) {
          const linkedExamIds = await ctx.repo.listLinkedExamIdsByBankQuestion('d1', numericBankId);
          syncSummary.linkedExamCount = linkedExamIds.length;

          for (const examId of linkedExamIds) {
            const exam = await ctx.repo.getExamBySlugOrId(examId);
            if (!exam) continue;
            if (auth.user.role !== 'admin' && exam.created_by !== auth.user.id) continue;

            const submittedCount =
              exam.is_official_exam === 1
                ? await ctx.repo.countSubmittedAttemptsForExam(exam.id)
                : 0;
            if (
              exam.is_official_exam === 1 &&
              submittedCount > 0 &&
              !validation.data.includeSubmittedOfficial
            ) {
              syncSummary.skippedSubmittedCount += 1;
              continue;
            }

            const examQuestions = parseJsonSafe<ExamQuestion[]>(exam.questions_json, []);
            let changed = false;
            const isMcqOrMsq = updated.type === 'mcq' || updated.type === 'msq';
            const nextQuestions = examQuestions.map((eq) => {
              if (eq.source_bank !== 'd1' || extractD1BankQuestionId(eq) !== numericBankId) {
                return eq;
              }
              changed = true;
              return {
                id: eq.id,
                type: updated.type,
                question: updated.question,
                ...(isMcqOrMsq
                  ? {
                      option_a: updated.option_a || '',
                      option_b: updated.option_b || '',
                      option_c: updated.option_c || '',
                      option_d: updated.option_d || '',
                    }
                  : {}),
                correct_option: updated.correct_option || '',
                explanation: updated.explanation || '',
                difficulty: updated.difficulty,
                ...(eq.points !== undefined ? { points: eq.points } : {}),
                ...(eq.source ? { source: eq.source } : {}),
                source_bank: 'd1' as const,
                bank_question_id: numericBankId,
                is_dynamic: updated.is_dynamic === 1,
                ...(eq.needs_review !== undefined ? { needs_review: eq.needs_review } : {}),
                ...(eq.review_notes ? { review_notes: eq.review_notes } : {}),
                ...(eq.grade ? { grade: eq.grade } : {}),
                ...(eq.chapter ? { chapter: eq.chapter } : {}),
                ...(eq.lesson ? { lesson: eq.lesson } : {}),
                ...(eq.dang_toan ? { dang_toan: eq.dang_toan } : {}),
              } satisfies ExamQuestion;
            });

            if (changed) {
              const counts = countQuestionTypes(nextQuestions);
              await ctx.repo.updateExam(exam.id, {
                questionsJson: JSON.stringify(nextQuestions),
                mcqCount: counts.mcq,
                msqCount: counts.msq,
                saCount: counts.sa,
                tlCount: counts.tl,
              });
              await ctx.repo.syncExamBankQuestions(
                exam.id,
                extractExamBankLinks(exam.id, nextQuestions),
              );
              syncSummary.syncedExamCount += 1;
            }
          }
        }
      }

      return jsonResponse({ item: toBankQuestionRecord(updated), syncSummary });
    }

    if (method === 'DELETE') {
      const deleted = await ctx.repo.deleteBankQuestion(questionId);
      if (!deleted) {
        return jsonResponse({ error: 'Không tìm thấy câu hỏi.' }, 404);
      }
      return jsonResponse({ deleted: true });
    }
  }

  // Optional backend Gemini AI proxy (when teacher has no personal key)
  if (method === 'POST' && path === '/api/v1/admin/ai/generate') {
    if (!ctx.aiApiKey) {
      return jsonResponse(
        {
          error:
            'Máy chủ chưa cấu hình AI_API_KEY. Vui lòng nhập Gemini API Key cá nhân ở bảng cấu hình AI.',
        },
        503,
      );
    }

    const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const body = parsedBody.data as {
      prompt?: string;
      systemPrompt?: string;
      files?: Array<{ mimeType?: string; data?: string }>;
      model?: string;
    };
    if (!body?.prompt || typeof body.prompt !== 'string') {
      return jsonResponse({ error: 'Thiếu nội dung prompt AI.' }, 400);
    }

    const LEGACY_MODELS: Record<string, string> = {
      'gemini-2.0-flash': 'gemini-3.5-flash-lite',
      'gemini-2.0-flash-lite': 'gemini-3.5-flash-lite',
      'gemini-2.0-flash-exp': 'gemini-3.5-flash-lite',
      'gemini-2.5-flash': 'gemini-3.5-flash-lite',
      'gemini-2.5-pro': 'gemini-3.8-flash',
      'gemini-1.5-flash': 'gemini-3.5-flash-lite',
      'gemini-1.5-pro': 'gemini-3.8-flash',
      'gemini-3.1-flash-lite-preview': 'gemini-3.1-flash-lite',
      'gemini-3-flash-preview': 'gemini-3.8-flash',
    };
    const FALLBACK_MODELS = [
      'gemini-3.8-flash',
      'gemini-3.5-flash-lite',
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
      'gemini-2.5-flash-lite',
    ] as const;
    const rawModel = (body.model || ctx.aiModel || 'gemini-3.8-flash')
      .trim()
      .replace(/^models\//i, '');
    const preferredModel = LEGACY_MODELS[rawModel] ?? (rawModel || 'gemini-3.8-flash');
    const modelsToTry = Array.from(new Set([preferredModel, ...FALLBACK_MODELS]));

    const parts: Array<Record<string, unknown>> = [{ text: body.prompt }];
    if (Array.isArray(body.files)) {
      for (const f of body.files.slice(0, 3)) {
        if (f?.mimeType && f?.data) {
          parts.push({ inlineData: { mimeType: f.mimeType, data: f.data } });
        }
      }
    }

    let lastStatus = 502;
    let lastPayload: unknown = null;
    for (const model of modelsToTry) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(ctx.aiApiKey)}`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            ...(body.systemPrompt
              ? { systemInstruction: { parts: [{ text: body.systemPrompt }] } }
              : {}),
            contents: [{ role: 'user', parts }],
            generationConfig: {
              responseMimeType: 'application/json',
            },
          }),
        },
      );

      const payload = (await geminiRes.json()) as unknown;
      if (geminiRes.ok) {
        return jsonResponse({ data: payload });
      }
      lastStatus = geminiRes.status;
      lastPayload = payload;
      if (geminiRes.status !== 404 && geminiRes.status !== 429 && geminiRes.status !== 503) {
        break;
      }
    }

    return jsonResponse({ error: 'Gemini API trả về lỗi.', details: lastPayload }, lastStatus);
  }

  // Teacher/Admin Student Roster, Assignments & Notifications
  if (method === 'GET' && path === '/api/v1/admin/students') {
    const items = await resolveTeacherStudents(ctx, auth.user);
    return jsonResponse({ items });
  }

  if (method === 'POST' && path === '/api/v1/admin/students') {
    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const validation = validateAddTeacherStudentPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Dữ liệu học sinh không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const data = validation.data;
    const existing = await ctx.repo.getUserByEmail(data.email);
    let studentUser: UserRow;
    let createdNewUser = false;
    let generatedPassword: string | undefined;

    if (existing) {
      if (existing.role !== 'student') {
        return jsonResponse({ error: 'Email này thuộc tài khoản Giáo viên hoặc Admin.' }, 400);
      }
      const nextClass =
        !existing.student_class && data.studentClass ? data.studentClass : undefined;
      const nextCode = !existing.student_code && data.studentCode ? data.studentCode : undefined;
      if (nextClass || nextCode) {
        const updated = await ctx.repo.updateUser(existing.id, {
          ...(nextClass ? { studentClass: nextClass } : {}),
          ...(nextCode ? { studentCode: nextCode } : {}),
        });
        studentUser = updated ?? existing;
      } else {
        studentUser = existing;
      }
    } else {
      if (!data.fullName || data.fullName.length < 2) {
        return jsonResponse(
          {
            error:
              'Email chưa có tài khoản trên hệ thống. Vui lòng nhập Họ tên học sinh để tạo tài khoản mới.',
          },
          400,
        );
      }
      const rawPassword = data.password || generateTempPassword();
      if (!data.password) {
        generatedPassword = rawPassword;
      }
      const passwordHash = await hashPassword(rawPassword);
      studentUser = await ctx.repo.insertUser({
        id: createId(),
        email: data.email,
        fullName: data.fullName,
        passwordHash,
        role: 'student',
        studentClass: data.studentClass,
        studentCode: data.studentCode,
        emailVerified: 1,
      });
      createdNewUser = true;
    }

    await ctx.repo.upsertTeacherStudent({
      id: createId(),
      teacherId: auth.user.id,
      studentId: studentUser.id,
      className: data.studentClass || studentUser.student_class,
      notes: data.notes,
    });

    if (createdNewUser && data.sendEmail && ctx.emailSender) {
      const loginUrl = toFullSiteUrl(ctx, '/tai-khoan/');
      const passwordLine = data.password ? '(theo mật khẩu giáo viên đã đặt)' : generatedPassword;
      const msg = buildLmsNotificationEmail({
        studentName: studentUser.full_name,
        teacherName: auth.user.full_name,
        type: 'announcement',
        title: 'Tài khoản học sinh TOAN1.COM đã sẵn sàng',
        message: [
          `Giáo viên ${auth.user.full_name} đã thêm bạn vào danh sách lớp trên TOAN1.COM.`,
          `Email đăng nhập: ${studentUser.email}`,
          `Mật khẩu tạm thời: ${passwordLine}`,
          'Sau khi đăng nhập tại /tai-khoan/, bạn có thể đổi mật khẩu mới và xem bài tập được giao.',
        ].join('\n'),
        actionUrl: loginUrl,
        actionLabel: 'Đăng nhập TOAN1.COM',
      });
      try {
        await ctx.emailSender({ to: studentUser.email, ...msg });
      } catch {
        /* ignore email error on student creation */
      }
    }

    const updatedRoster = await resolveTeacherStudents(ctx, auth.user);
    const student = updatedRoster.find((item) => item.id === studentUser.id);

    return jsonResponse(
      {
        createdNewUser,
        ...(generatedPassword ? { generatedPassword } : {}),
        student,
      },
      201,
    );
  }

  const removeStudentMatch = /^\/api\/v1\/admin\/students\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
  if (method === 'DELETE' && removeStudentMatch) {
    const deleted = await ctx.repo.deleteTeacherStudent(auth.user.id, removeStudentMatch[1]!);
    return jsonResponse({ deleted });
  }

  if (method === 'GET' && path === '/api/v1/admin/assignments') {
    const items = await ctx.repo.listTeacherAssignments(creatorScope);
    return jsonResponse({ items });
  }

  if (method === 'POST' && path === '/api/v1/admin/assignments') {
    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const validation = validateCreateAssignmentPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Dữ liệu giao bài không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const data = validation.data;
    const targets = await resolveTargetStudentUsers(
      ctx,
      auth.user,
      data.studentIds,
      data.targetClass,
    );
    if (targets.length === 0) {
      return jsonResponse(
        { error: 'Chưa chọn được học sinh hợp lệ có tài khoản trên hệ thống.' },
        400,
      );
    }

    let resolvedExamId: string | null = null;
    let resolvedExamSlug: string | null = null;
    let resolvedLinkUrl = data.lessonUrl;

    if (data.assignmentType === 'exam' && data.examId) {
      const exam = await ctx.repo.getExamBySlugOrId(data.examId);
      if (!exam) {
        return jsonResponse({ error: 'Không tìm thấy đề thi được chọn.' }, 404);
      }
      if (auth.user.role !== 'admin' && exam.created_by !== auth.user.id) {
        return jsonResponse({ error: 'Bạn chỉ có thể giao đề thi do chính mình tạo.' }, 403);
      }
      resolvedExamId = exam.id;
      resolvedExamSlug = exam.slug;
      resolvedLinkUrl = `/thi-toan/lam-bai/?slug=${encodeURIComponent(exam.slug)}`;
    } else if (data.assignmentType === 'lesson' && !resolvedLinkUrl) {
      resolvedLinkUrl = '/hoc-toan/';
    } else if (data.assignmentType === 'homework' && !resolvedLinkUrl) {
      resolvedLinkUrl = '/tai-khoan/?tab=assignments';
    }

    const assignmentId = createId();
    const assignment = await ctx.repo.insertAssignmentWithRecipients(
      {
        id: assignmentId,
        teacherId: auth.user.id,
        teacherName: auth.user.full_name,
        assignmentType: data.assignmentType,
        title: data.title,
        description: data.description,
        examId: resolvedExamId,
        examSlug: resolvedExamSlug,
        lessonUrl: resolvedLinkUrl,
        targetClass: data.targetClass,
        dueAt: data.dueAt,
      },
      targets.map((student) => ({ id: createId(), studentId: student.id })),
    );

    const notifType = data.assignmentType === 'exam' ? 'exam' : 'assignment';
    const notifPrefix =
      data.assignmentType === 'exam'
        ? 'Đề thi mới được giao'
        : data.assignmentType === 'lesson'
          ? 'Bài học mới được giao'
          : 'Bài tập mới được giao';
    const notifTitle = `${notifPrefix}: ${data.title}`;
    const notifMessage =
      data.description ||
      `Giáo viên ${auth.user.full_name} vừa giao ${
        data.assignmentType === 'exam'
          ? 'đề thi'
          : data.assignmentType === 'lesson'
            ? 'bài học'
            : 'bài tập'
      } "${data.title}" cho bạn.`;

    await ctx.repo.insertNotifications(
      targets.map((student) => ({
        id: createId(),
        userId: student.id,
        senderId: auth.user.id,
        senderName: auth.user.full_name,
        type: notifType,
        title: notifTitle,
        message: notifMessage,
        linkUrl: resolvedLinkUrl,
      })),
    );

    let emailSentCount = 0;
    let emailFailedCount = 0;
    if (data.sendEmail && ctx.emailSender) {
      const fullActionUrl = toFullSiteUrl(ctx, resolvedLinkUrl);
      const actionLabel =
        data.assignmentType === 'exam'
          ? 'Làm đề thi ngay'
          : data.assignmentType === 'lesson'
            ? 'Mở bài học ngay'
            : 'Xem chi tiết bài giao';
      for (const student of targets) {
        const msg = buildLmsNotificationEmail({
          studentName: student.full_name,
          teacherName: auth.user.full_name,
          type: notifType,
          title: data.title,
          message: notifMessage,
          dueAt: data.dueAt,
          actionUrl: fullActionUrl,
          actionLabel,
        });
        try {
          const sent = await ctx.emailSender({ to: student.email, ...msg });
          if (sent.ok) emailSentCount += 1;
          else emailFailedCount += 1;
        } catch {
          emailFailedCount += 1;
        }
      }
    }

    return jsonResponse(
      {
        assignment,
        notifiedCount: targets.length,
        emailSentCount,
        emailFailedCount,
        emailConfigured: Boolean(ctx.emailSender),
      },
      201,
    );
  }

  const assignmentDeleteMatch = /^\/api\/v1\/admin\/assignments\/([a-zA-Z0-9_-]{1,100})$/.exec(
    path,
  );
  if (method === 'DELETE' && assignmentDeleteMatch) {
    const deleted = await ctx.repo.deleteAssignment(assignmentDeleteMatch[1]!, creatorScope);
    if (!deleted) {
      return jsonResponse({ error: 'Không tìm thấy bài giao.' }, 404);
    }
    return jsonResponse({ deleted: true });
  }

  if (method === 'POST' && path === '/api/v1/admin/notifications') {
    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const validation = validateSendNotificationPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Dữ liệu thông báo không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const data = validation.data;
    const targets = await resolveTargetStudentUsers(
      ctx,
      auth.user,
      data.studentIds,
      data.targetClass,
    );
    if (targets.length === 0) {
      return jsonResponse(
        { error: 'Chưa chọn được học sinh hợp lệ có tài khoản trên hệ thống.' },
        400,
      );
    }

    const resolvedLinkUrl = data.linkUrl || '/tai-khoan/?tab=notifications';
    await ctx.repo.insertNotifications(
      targets.map((student) => ({
        id: createId(),
        userId: student.id,
        senderId: auth.user.id,
        senderName: auth.user.full_name,
        type: 'announcement',
        title: data.title,
        message: data.message,
        linkUrl: resolvedLinkUrl,
      })),
    );

    let emailSentCount = 0;
    let emailFailedCount = 0;
    if (data.sendEmail && ctx.emailSender) {
      const fullActionUrl = toFullSiteUrl(ctx, resolvedLinkUrl);
      for (const student of targets) {
        const msg = buildLmsNotificationEmail({
          studentName: student.full_name,
          teacherName: auth.user.full_name,
          type: 'announcement',
          title: data.title,
          message: data.message,
          actionUrl: fullActionUrl,
          actionLabel: 'Xem trên TOAN1.COM',
        });
        try {
          const sent = await ctx.emailSender({ to: student.email, ...msg });
          if (sent.ok) emailSentCount += 1;
          else emailFailedCount += 1;
        } catch {
          emailFailedCount += 1;
        }
      }
    }

    return jsonResponse(
      {
        notifiedCount: targets.length,
        emailSentCount,
        emailFailedCount,
        emailConfigured: Boolean(ctx.emailSender),
      },
      201,
    );
  }

  // User management (Admin only)
  if (path === '/api/v1/admin/users' || path.startsWith('/api/v1/admin/users/')) {
    if (auth.user.role !== 'admin') {
      return jsonResponse({ error: 'Chỉ Admin mới có quyền quản lý người dùng.' }, 403);
    }

    if (method === 'GET' && path === '/api/v1/admin/users') {
      const users = await ctx.repo.listUsers();
      return jsonResponse({ items: users.map(toPublicUser) });
    }

    if (method === 'POST' && path === '/api/v1/admin/users') {
      const parsedBody = await readJsonBodyWithLimit(request);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }
      const validation = validateAdminCreateUserPayload(parsedBody.data);
      if (!validation.ok) {
        return jsonResponse(
          { error: 'Dữ liệu tài khoản không hợp lệ.', details: validation.errors },
          400,
        );
      }

      const existing = await ctx.repo.getUserByEmail(validation.data.email);
      if (existing) {
        return jsonResponse({ error: 'Email đã tồn tại.' }, 409);
      }

      const passwordHash = await hashPassword(validation.data.password);
      const created = await ctx.repo.insertUser({
        id: createId(),
        email: validation.data.email,
        fullName: validation.data.fullName,
        passwordHash,
        role: validation.data.role,
        studentClass: validation.data.studentClass,
        studentCode: validation.data.studentCode,
      });

      return jsonResponse({ user: toPublicUser(created) }, 201);
    }

    const userIdMatch = /^\/api\/v1\/admin\/users\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
    if (userIdMatch) {
      const targetUserId = userIdMatch[1]!;

      if (method === 'PATCH') {
        const parsedBody = await readJsonBodyWithLimit(request);
        if (!parsedBody.ok) {
          return jsonResponse({ error: parsedBody.error }, parsedBody.status);
        }
        const validation = validateAdminUpdateUserPayload(parsedBody.data);
        if (!validation.ok) {
          return jsonResponse(
            { error: 'Dữ liệu cập nhật không hợp lệ.', details: validation.errors },
            400,
          );
        }

        if (targetUserId === auth.user.id && validation.data.isActive === false) {
          return jsonResponse({ error: 'Không thể tự khóa tài khoản của chính mình.' }, 400);
        }
        if (
          targetUserId === auth.user.id &&
          validation.data.role &&
          validation.data.role !== 'admin'
        ) {
          return jsonResponse({ error: 'Không thể tự hạ quyền Admin của chính mình.' }, 400);
        }

        const newHash = validation.data.password
          ? await hashPassword(validation.data.password)
          : undefined;

        const updated = await ctx.repo.updateUser(targetUserId, {
          ...(validation.data.fullName !== undefined ? { fullName: validation.data.fullName } : {}),
          ...(validation.data.role !== undefined ? { role: validation.data.role } : {}),
          ...(validation.data.studentClass !== undefined
            ? { studentClass: validation.data.studentClass }
            : {}),
          ...(validation.data.studentCode !== undefined
            ? { studentCode: validation.data.studentCode }
            : {}),
          ...(validation.data.emailVerified !== undefined
            ? { emailVerified: validation.data.emailVerified ? 1 : 0 }
            : {}),
          ...(validation.data.isActive !== undefined
            ? { isActive: validation.data.isActive ? 1 : 0 }
            : {}),
          ...(newHash ? { passwordHash: newHash } : {}),
        });

        if (!updated) {
          return jsonResponse({ error: 'Không tìm thấy người dùng.' }, 404);
        }
        if (updated.is_active === 0) {
          await ctx.repo.deleteSessionsByUserId(updated.id);
        }

        return jsonResponse({ user: toPublicUser(updated) });
      }

      if (method === 'DELETE') {
        if (targetUserId === auth.user.id) {
          return jsonResponse({ error: 'Không thể tự xóa tài khoản đang đăng nhập.' }, 400);
        }
        const deleted = await ctx.repo.deleteUser(targetUserId);
        if (!deleted) {
          return jsonResponse({ error: 'Không tìm thấy người dùng.' }, 404);
        }
        return jsonResponse({ deleted: true });
      }
    }
  }

  return jsonResponse({ error: 'Not Found', path }, 404);
}
