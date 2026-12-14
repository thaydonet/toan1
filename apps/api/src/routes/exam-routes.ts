import type { ExamDraft, ExamQuestion, SubmissionAttempt, SubmissionResult } from '@toan1/shared';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import { generateOpaqueToken, sha256Hex, verifyPassword } from '../services/auth-service.js';
import {
  extractExamBankLinks,
  hydrateBankQuestionsIfNeeded,
} from '../services/bank-dynamic-hydrator.js';
import {
  createAttemptSnapshotWithMeta,
  formatPublicResults,
  gradeExamSubmission,
  reconstructPracticeSnapshot,
  resolveAttemptSnapshot,
  serializeCompactAttemptSnapshot,
  stripQuestionAnswers,
  validateExamAnswers,
  validateExamAnswersFromSnapshotJson,
} from '../services/exam-grader.js';
import {
  validateDraftOrSubmitPayload,
  validatePracticeGradePayload,
  validateStartAttemptPayload,
} from '../validators/exam-auth-schemas.js';
import {
  authenticateRequest,
  createId,
  jsonResponse,
  LARGE_JSON_BODY_BYTES,
  parseExamConfigJson,
  toPublicExamSummary,
  type RouterContext,
} from './helpers.js';

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function canRevealCorrectAnswers(
  showCorrectAnswers: number,
  showResultsMode: string,
  closeAt: string | null | undefined,
): boolean {
  if (showResultsMode === 'never' || showCorrectAnswers !== 1) return false;
  if (showResultsMode === 'after_deadline' && closeAt) {
    const closeMs = Date.parse(closeAt);
    if (Number.isFinite(closeMs) && Date.now() < closeMs) {
      return false;
    }
  }
  return true;
}

function checkExamScheduleWindow(
  openAt: string | null | undefined,
  closeAt: string | null | undefined,
): string | null {
  const now = Date.now();
  if (openAt) {
    const openMs = Date.parse(openAt);
    if (Number.isFinite(openMs) && now < openMs) {
      return 'Ca thi chưa mở. Vui lòng quay lại đúng giờ mở ca thi.';
    }
  }
  if (closeAt) {
    const closeMs = Date.parse(closeAt);
    if (Number.isFinite(closeMs) && now > closeMs) {
      return 'Ca thi đã đóng. Không thể tham gia làm bài nữa.';
    }
  }
  return null;
}

export async function handleExamRoutes(
  request: Request,
  path: string,
  url: URL,
  ctx: RouterContext,
): Promise<Response | null> {
  const method = request.method;

  if (method === 'GET' && path === '/api/v1/exams') {
    const grade = url.searchParams.get('grade') ?? undefined;
    const rows = await ctx.repo.listPublicExams(grade);
    return jsonResponse({ items: rows.map(toPublicExamSummary) });
  }

  const getExamMatch = /^\/api\/v1\/exams\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
  if (method === 'GET' && getExamMatch) {
    const slugOrId = getExamMatch[1]!;
    const exam = await ctx.repo.getExamBySlugOrId(slugOrId);
    if (!exam || exam.status !== 'published') {
      return jsonResponse({ error: 'Không tìm thấy đề thi.' }, 404);
    }
    if (exam.is_official_exam === 0) {
      await ctx.repo.incrementExamViewCount(exam.id);
      return jsonResponse({
        exam: toPublicExamSummary({ ...exam, view_count: exam.view_count + 1 }),
      });
    }
    return jsonResponse({
      exam: toPublicExamSummary(exam),
    });
  }

  const startAttemptMatch = /^\/api\/v1\/exams\/([a-zA-Z0-9_-]{1,100})\/attempts$/.exec(path);
  if (method === 'POST' && startAttemptMatch) {
    const rate = ctx.rateLimiter.check(getClientRateKey(request, 'exam-start'), 2_000, 60_000);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Quá nhiều lượt mở đề. Vui lòng thử lại sau.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateStartAttemptPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Thông tin thí sinh không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const exam = await ctx.repo.getExamBySlugOrId(startAttemptMatch[1]!);
    if (!exam || exam.status !== 'published') {
      return jsonResponse({ error: 'Đề thi không tồn tại hoặc chưa được xuất bản.' }, 404);
    }

    const auth = await authenticateRequest(request, ctx.repo);
    const data = validation.data;

    // Resume existing attempt if attemptId & attemptToken provided and not fresh
    if (!data.fresh && data.attemptId && data.attemptToken) {
      const existing = await ctx.repo.getExamAttemptById(data.attemptId);
      const tokenHash = await sha256Hex(data.attemptToken);
      if (existing && existing.exam_id === exam.id && existing.attempt_token_hash === tokenHash) {
        const snapshot = resolveAttemptSnapshot(
          existing.snapshot_questions_json,
          exam.questions_json,
        );
        const answers = parseJsonSafe<Record<string, string>>(existing.answers_json, {});
        const draft: ExamDraft = {
          answers,
          studentName: existing.student_name,
          studentEmail: existing.student_email,
          studentClass: existing.student_class,
          studentCode: existing.student_code ?? '',
        };

        let resultPayload: SubmissionResult | null = null;
        if (existing.status === 'submitted') {
          const hideResults = exam.show_results_mode === 'never';
          const showCorrect = canRevealCorrectAnswers(
            exam.show_correct_answers,
            exam.show_results_mode,
            exam.close_at,
          );
          const storedDetails = parseJsonSafe(existing.result_details_json, []);
          resultPayload = {
            id: existing.id,
            examId: existing.exam_id,
            hidden: hideResults,
            gradingPending: existing.grading_status === 'pending',
            timeSpentSeconds: existing.time_spent_seconds,
            score: hideResults ? 0 : existing.score,
            totalPoints: hideResults ? 0 : existing.total_points,
            percentage: hideResults ? 0 : existing.percentage,
            correctCount: hideResults ? 0 : existing.correct_count,
            wrongCount: hideResults ? 0 : existing.wrong_count,
            unansweredCount: hideResults ? 0 : existing.unanswered_count,
            totalQuestions: exam.question_count,
            showCorrectAnswers: showCorrect,
            submittedAt: existing.submitted_at ?? existing.created_at,
            results: hideResults ? [] : formatPublicResults(storedDetails, showCorrect),
          };
        }

        const resumed: SubmissionAttempt = {
          attemptId: existing.id,
          attemptToken: data.attemptToken,
          examId: exam.id,
          title: exam.title,
          grade: exam.grade,
          startedAt: existing.started_at,
          deadlineAt: existing.deadline_at,
          serverTime: Math.floor(Date.now() / 1000),
          questions: stripQuestionAnswers(snapshot),
          submitted: existing.status === 'submitted',
          tabSwitchCount: existing.tab_switch_count ?? 0,
          draft,
          draftRevision: existing.draft_revision,
          result: resultPayload,
        };
        return jsonResponse({ attempt: resumed }, 200);
      }
    }

    const scheduleErr = checkExamScheduleWindow(exam.open_at, exam.close_at);
    if (scheduleErr) {
      return jsonResponse({ error: scheduleErr }, 403);
    }

    if (exam.password_hash) {
      if (!data.password) {
        return jsonResponse({ error: 'Đề thi yêu cầu mật khẩu.' }, 403);
      }
      const pwOk = await verifyPassword(data.password, exam.password_hash);
      if (!pwOk) {
        return jsonResponse({ error: 'Mật khẩu đề thi không đúng.' }, 403);
      }
    }

    const rawBaseQuestions = parseJsonSafe<ExamQuestion[]>(exam.questions_json, []);
    if (rawBaseQuestions.length === 0) {
      return jsonResponse({ error: 'Đề thi chưa có câu hỏi hợp lệ.' }, 400);
    }

    const hydrated = await hydrateBankQuestionsIfNeeded(rawBaseQuestions, ctx);
    const baseQuestions = hydrated.questions;
    if (hydrated.changed) {
      try {
        await ctx.repo.updateExamQuestionsJson(exam.id, JSON.stringify(baseQuestions));
        await ctx.repo.syncExamBankQuestions(exam.id, extractExamBankLinks(exam.id, baseQuestions));
      } catch {
        /* non-fatal cache backfill failure */
      }
    }

    const examConfig = parseExamConfigJson(exam.exam_config_json);
    const nowSec = Math.floor(Date.now() / 1000);
    const deadlineAt = exam.time_limit_minutes > 0 ? nowSec + exam.time_limit_minutes * 60 : null;

    // Practice mode (not an official scored exam): no student info required, no DB persistence
    if (exam.is_official_exam === 0) {
      const { snapshot, meta } = createAttemptSnapshotWithMeta(
        baseQuestions,
        exam.shuffle_questions === 1,
        exam.shuffle_options === 1,
        examConfig.randomPick,
      );
      const practiceAttempt: SubmissionAttempt = {
        attemptId: `practice_${createId()}`,
        attemptToken: '',
        examId: exam.id,
        title: exam.title,
        grade: exam.grade,
        startedAt: nowSec,
        deadlineAt,
        serverTime: nowSec,
        questions: stripQuestionAnswers(snapshot),
        submitted: false,
        practiceMode: true,
        practiceMeta: meta,
        draft: {
          answers: {},
          studentName: '',
          studentEmail: '',
          studentClass: '',
          studentCode: '',
        },
        draftRevision: 0,
        result: null,
      };
      return jsonResponse({ attempt: practiceAttempt }, 201);
    }

    // Official exam mode: validate student info & attempt limit, persist to D1
    if (!data.studentName) {
      return jsonResponse({ error: 'Vui lòng nhập họ và tên hợp lệ.' }, 400);
    }
    if (!data.studentClass) {
      return jsonResponse({ error: 'Vui lòng nhập lớp hợp lệ.' }, 400);
    }

    const actorUserId = auth?.user.id ?? null;
    const actorEmail = auth?.user.email ?? data.studentEmail;
    const priorSubmissions = await ctx.repo.countAttemptsForExamActor(
      exam.id,
      actorUserId,
      actorEmail,
    );
    if (exam.max_attempts > 0 && priorSubmissions >= exam.max_attempts) {
      return jsonResponse(
        { error: `Bạn đã hết số lượt làm bài cho phép (${exam.max_attempts} lượt).` },
        403,
      );
    }

    const { snapshot, meta } = createAttemptSnapshotWithMeta(
      baseQuestions,
      exam.shuffle_questions === 1,
      exam.shuffle_options === 1,
      examConfig.randomPick,
    );
    const attemptId = createId();
    const attemptToken = generateOpaqueToken();
    const attemptTokenHash = await sha256Hex(attemptToken);

    const studentName = data.studentName || auth?.user.full_name || 'Học sinh';
    const studentClass = data.studentClass || auth?.user.student_class || '';
    const studentCode = data.studentCode || auth?.user.student_code || '';
    const studentEmail = actorEmail || `guest_${attemptId.slice(0, 8)}@toan1.local`;

    await ctx.repo.insertExamAttempt({
      id: attemptId,
      examId: exam.id,
      userId: actorUserId,
      attemptTokenHash,
      studentName,
      studentEmail,
      studentClass,
      studentCode,
      snapshotQuestionsJson: serializeCompactAttemptSnapshot(meta, snapshot),
      answersJson: '{}',
      startedAt: nowSec,
      deadlineAt,
      totalPoints: 0,
      attemptNumber: priorSubmissions + 1,
    });

    const attempt: SubmissionAttempt = {
      attemptId,
      attemptToken,
      examId: exam.id,
      title: exam.title,
      grade: exam.grade,
      startedAt: nowSec,
      deadlineAt,
      serverTime: nowSec,
      questions: stripQuestionAnswers(snapshot),
      submitted: false,
      practiceMode: false,
      tabSwitchCount: 0,
      draft: {
        answers: {},
        studentName,
        studentEmail,
        studentClass,
        studentCode,
      },
      draftRevision: 0,
      result: null,
    };

    return jsonResponse({ attempt }, 201);
  }

  // Stateless practice grading (no DB write)
  const practiceGradeMatch = /^\/api\/v1\/exams\/([a-zA-Z0-9_-]{1,100})\/practice-grade$/.exec(
    path,
  );
  if (method === 'POST' && practiceGradeMatch) {
    const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validatePracticeGradePayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Dữ liệu chấm bài thực hành không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const exam = await ctx.repo.getExamBySlugOrId(practiceGradeMatch[1]!);
    if (!exam || exam.status !== 'published') {
      return jsonResponse({ error: 'Không tìm thấy đề thi.' }, 404);
    }
    if (exam.is_official_exam !== 0) {
      return jsonResponse({ error: 'Đề thi chính thức phải nộp bài theo lượt thi được cấp.' }, 400);
    }

    const rawBaseQuestions = parseJsonSafe<ExamQuestion[]>(exam.questions_json, []);
    let baseQuestions = rawBaseQuestions;
    if (validation.data.practiceMeta.some((m) => m.dynamicSeed !== undefined)) {
      const hydrated = await hydrateBankQuestionsIfNeeded(rawBaseQuestions, ctx);
      baseQuestions = hydrated.questions;
    }
    const snapshot = reconstructPracticeSnapshot(baseQuestions, validation.data.practiceMeta);
    if (!snapshot) {
      return jsonResponse({ error: 'Danh sách câu hỏi thực hành không khớp với đề gốc.' }, 400);
    }

    const ansError = validateExamAnswers(snapshot, validation.data.answers);
    if (ansError) {
      return jsonResponse({ error: ansError }, 400);
    }

    const examConfig = parseExamConfigJson(exam.exam_config_json);
    const graded = gradeExamSubmission(snapshot, validation.data.answers, examConfig.scoring);
    const nowSec = Math.floor(Date.now() / 1000);
    const timeSpent =
      validation.data.startedAt !== undefined ? Math.max(0, nowSec - validation.data.startedAt) : 0;
    const showCorrect = canRevealCorrectAnswers(
      exam.show_correct_answers,
      exam.show_results_mode,
      exam.close_at,
    );

    const result: SubmissionResult = {
      id: `practice_${createId()}`,
      examId: exam.id,
      hidden: false,
      gradingPending: graded.gradingStatus === 'pending',
      practiceMode: true,
      timeSpentSeconds: timeSpent,
      score: graded.score,
      totalPoints: graded.totalPoints,
      percentage: graded.percentage,
      correctCount: graded.correctCount,
      wrongCount: graded.wrongCount,
      unansweredCount: graded.unansweredCount,
      totalQuestions: snapshot.length,
      showCorrectAnswers: showCorrect,
      submittedAt: new Date().toISOString(),
      results: formatPublicResults(graded.results, showCorrect),
    };

    return jsonResponse({ result }, 200);
  }

  const draftMatch = /^\/api\/v1\/exam-attempts\/([a-zA-Z0-9_-]{1,100})\/draft$/.exec(path);
  if (method === 'POST' && draftMatch) {
    const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateDraftOrSubmitPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse({ error: 'Bản nháp không hợp lệ.', details: validation.errors }, 400);
    }

    const attempt = await ctx.repo.getExamAttemptById(draftMatch[1]!);
    if (!attempt) {
      return jsonResponse({ error: 'Không tìm thấy lượt thi.' }, 404);
    }

    const tokenHash = await sha256Hex(validation.data.attemptToken);
    if (tokenHash !== attempt.attempt_token_hash) {
      return jsonResponse({ error: 'Token lượt thi không hợp lệ.' }, 403);
    }
    if (attempt.status === 'submitted') {
      return jsonResponse({ error: 'Bài thi đã được nộp.' }, 409);
    }

    const ansError = validateExamAnswersFromSnapshotJson(
      attempt.snapshot_questions_json,
      validation.data.answers,
    );
    if (ansError) {
      return jsonResponse({ error: ansError }, 400);
    }

    const updated = await ctx.repo.updateExamAttemptDraft(
      attempt.id,
      JSON.stringify(validation.data.answers),
      validation.data.studentName || attempt.student_name,
      validation.data.studentEmail || attempt.student_email,
      validation.data.studentClass || attempt.student_class,
      validation.data.studentCode || attempt.student_code || '',
      validation.data.tabSwitchCount,
      validation.data.revision,
    );

    if (!updated.ok) {
      return jsonResponse(
        { error: 'Xung đột phiên bản bản nháp.', revision: updated.revision },
        409,
      );
    }

    return jsonResponse({ revision: updated.revision });
  }

  const submitMatch = /^\/api\/v1\/exam-attempts\/([a-zA-Z0-9_-]{1,100})\/submit$/.exec(path);
  if (method === 'POST' && submitMatch) {
    const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateDraftOrSubmitPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Dữ liệu nộp bài không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const attempt = await ctx.repo.getExamAttemptById(submitMatch[1]!);
    if (!attempt) {
      return jsonResponse({ error: 'Không tìm thấy lượt thi.' }, 404);
    }

    const tokenHash = await sha256Hex(validation.data.attemptToken);
    if (tokenHash !== attempt.attempt_token_hash) {
      return jsonResponse({ error: 'Token lượt thi không hợp lệ.' }, 403);
    }

    const exam = await ctx.repo.getExamBySlugOrId(attempt.exam_id);
    if (!exam) {
      return jsonResponse({ error: 'Không tìm thấy đề thi.' }, 404);
    }

    const hideResults = exam.show_results_mode === 'never';
    const showCorrect = canRevealCorrectAnswers(
      exam.show_correct_answers,
      exam.show_results_mode,
      exam.close_at,
    );

    // Idempotent if already submitted
    if (attempt.status === 'submitted') {
      const existingDetails = parseJsonSafe(attempt.result_details_json, []);
      const existingResult: SubmissionResult = {
        id: attempt.id,
        examId: attempt.exam_id,
        hidden: hideResults,
        gradingPending: attempt.grading_status === 'pending',
        timeSpentSeconds: attempt.time_spent_seconds,
        score: hideResults ? 0 : attempt.score,
        totalPoints: hideResults ? 0 : attempt.total_points,
        percentage: hideResults ? 0 : attempt.percentage,
        correctCount: hideResults ? 0 : attempt.correct_count,
        wrongCount: hideResults ? 0 : attempt.wrong_count,
        unansweredCount: hideResults ? 0 : attempt.unanswered_count,
        totalQuestions: exam.question_count,
        showCorrectAnswers: showCorrect,
        submittedAt: attempt.submitted_at ?? attempt.created_at,
        results: hideResults ? [] : formatPublicResults(existingDetails, showCorrect),
      };
      return jsonResponse({ result: existingResult }, 200);
    }

    const snapshot = resolveAttemptSnapshot(attempt.snapshot_questions_json, exam.questions_json);
    const ansError = validateExamAnswers(snapshot, validation.data.answers);
    if (ansError) {
      return jsonResponse({ error: ansError }, 400);
    }

    const examConfig = parseExamConfigJson(exam.exam_config_json);
    const graded = gradeExamSubmission(snapshot, validation.data.answers, examConfig.scoring);
    const nowSec = Math.floor(Date.now() / 1000);
    const timeSpent = Math.max(0, nowSec - attempt.started_at);
    const submittedAt = new Date().toISOString();

    await ctx.repo.completeExamAttempt(attempt.id, {
      answersJson: JSON.stringify(validation.data.answers),
      studentName: validation.data.studentName || attempt.student_name,
      studentEmail: validation.data.studentEmail || attempt.student_email,
      studentClass: validation.data.studentClass || attempt.student_class,
      studentCode: validation.data.studentCode || attempt.student_code || '',
      tabSwitchCount: validation.data.tabSwitchCount,
      submittedAt,
      timeSpentSeconds: timeSpent,
      gradingStatus: graded.gradingStatus,
      score: graded.score,
      totalPoints: graded.totalPoints,
      percentage: graded.percentage,
      correctCount: graded.correctCount,
      wrongCount: graded.wrongCount,
      unansweredCount: graded.unansweredCount,
      resultDetailsJson: JSON.stringify(graded.results),
    });

    const result: SubmissionResult = {
      id: attempt.id,
      examId: attempt.exam_id,
      hidden: hideResults,
      gradingPending: graded.gradingStatus === 'pending',
      timeSpentSeconds: timeSpent,
      score: hideResults ? 0 : graded.score,
      totalPoints: hideResults ? 0 : graded.totalPoints,
      percentage: hideResults ? 0 : graded.percentage,
      correctCount: hideResults ? 0 : graded.correctCount,
      wrongCount: hideResults ? 0 : graded.wrongCount,
      unansweredCount: hideResults ? 0 : graded.unansweredCount,
      totalQuestions: snapshot.length,
      showCorrectAnswers: showCorrect,
      submittedAt,
      results: hideResults ? [] : formatPublicResults(graded.results, showCorrect),
    };

    return jsonResponse({ result }, 201);
  }

  return null;
}
