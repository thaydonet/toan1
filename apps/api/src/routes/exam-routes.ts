import type { ExamDraft, ExamQuestion, SubmissionAttempt, SubmissionResult } from '@toan1/shared';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import { generateOpaqueToken, sha256Hex, verifyPassword } from '../services/auth-service.js';
import {
  createAttemptSnapshot,
  formatPublicResults,
  gradeExamSubmission,
  stripQuestionAnswers,
  validateExamAnswers,
} from '../services/exam-grader.js';
import {
  validateDraftOrSubmitPayload,
  validateStartAttemptPayload,
} from '../validators/exam-auth-schemas.js';
import {
  authenticateRequest,
  createId,
  jsonResponse,
  LARGE_JSON_BODY_BYTES,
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
    await ctx.repo.incrementExamViewCount(exam.id);
    return jsonResponse({
      exam: toPublicExamSummary({ ...exam, view_count: exam.view_count + 1 }),
    });
  }

  const startAttemptMatch = /^\/api\/v1\/exams\/([a-zA-Z0-9_-]{1,100})\/attempts$/.exec(path);
  if (method === 'POST' && startAttemptMatch) {
    const rate = ctx.rateLimiter.check(getClientRateKey(request, 'exam-start'), 30, 60_000);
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
        const snapshot = parseJsonSafe<ExamQuestion[]>(existing.snapshot_questions_json, []);
        const answers = parseJsonSafe<Record<string, string>>(existing.answers_json, {});
        const draft: ExamDraft = {
          answers,
          studentName: existing.student_name,
          studentEmail: existing.student_email,
          studentClass: existing.student_class,
        };

        let resultPayload: SubmissionResult | null = null;
        if (existing.status === 'submitted') {
          const hideResults = exam.show_results_mode === 'never';
          const showCorrect = exam.show_correct_answers === 1 && !hideResults;
          const storedDetails = parseJsonSafe(existing.result_details_json, []);
          resultPayload = {
            id: existing.id,
            examId: existing.exam_id,
            hidden: hideResults,
            gradingPending: existing.grading_status === 'pending',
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
          draft,
          draftRevision: existing.draft_revision,
          result: resultPayload,
        };
        return jsonResponse({ attempt: resumed }, 200);
      }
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

    const baseQuestions = parseJsonSafe<ExamQuestion[]>(exam.questions_json, []);
    if (baseQuestions.length === 0) {
      return jsonResponse({ error: 'Đề thi chưa có câu hỏi hợp lệ.' }, 400);
    }

    const snapshot = createAttemptSnapshot(
      baseQuestions,
      exam.shuffle_questions === 1,
      exam.shuffle_options === 1,
    );
    const attemptId = createId();
    const attemptToken = generateOpaqueToken();
    const attemptTokenHash = await sha256Hex(attemptToken);
    const nowSec = Math.floor(Date.now() / 1000);
    const deadlineAt = exam.time_limit_minutes > 0 ? nowSec + exam.time_limit_minutes * 60 : null;

    const studentName = data.studentName || auth?.user.full_name || 'Học sinh';
    const studentClass = data.studentClass || auth?.user.student_class || '';
    const studentEmail = actorEmail || `guest_${attemptId.slice(0, 8)}@toan1.local`;

    await ctx.repo.insertExamAttempt({
      id: attemptId,
      examId: exam.id,
      userId: actorUserId,
      attemptTokenHash,
      studentName,
      studentEmail,
      studentClass,
      snapshotQuestionsJson: JSON.stringify(snapshot),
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
      draft: {
        answers: {},
        studentName,
        studentEmail,
        studentClass,
      },
      draftRevision: 0,
      result: null,
    };

    return jsonResponse({ attempt }, 201);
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

    const snapshot = parseJsonSafe<ExamQuestion[]>(attempt.snapshot_questions_json, []);
    const ansError = validateExamAnswers(snapshot, validation.data.answers);
    if (ansError) {
      return jsonResponse({ error: ansError }, 400);
    }

    const updated = await ctx.repo.updateExamAttemptDraft(
      attempt.id,
      JSON.stringify(validation.data.answers),
      validation.data.studentName || attempt.student_name,
      validation.data.studentEmail || attempt.student_email,
      validation.data.studentClass || attempt.student_class,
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
    const showCorrect = exam.show_correct_answers === 1 && !hideResults;

    // Idempotent if already submitted
    if (attempt.status === 'submitted') {
      const existingDetails = parseJsonSafe(attempt.result_details_json, []);
      const existingResult: SubmissionResult = {
        id: attempt.id,
        examId: attempt.exam_id,
        hidden: hideResults,
        gradingPending: attempt.grading_status === 'pending',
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

    const snapshot = parseJsonSafe<ExamQuestion[]>(attempt.snapshot_questions_json, []);
    const ansError = validateExamAnswers(snapshot, validation.data.answers);
    if (ansError) {
      return jsonResponse({ error: ansError }, 400);
    }

    const graded = gradeExamSubmission(snapshot, validation.data.answers);
    const nowSec = Math.floor(Date.now() / 1000);
    const timeSpent = Math.max(0, nowSec - attempt.started_at);
    const submittedAt = new Date().toISOString();

    await ctx.repo.completeExamAttempt(attempt.id, {
      answersJson: JSON.stringify(validation.data.answers),
      studentName: validation.data.studentName || attempt.student_name,
      studentEmail: validation.data.studentEmail || attempt.student_email,
      studentClass: validation.data.studentClass || attempt.student_class,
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
