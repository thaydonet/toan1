import type {
  AdminExamDetail,
  AdminSubmissionDetail,
  BankQuestionRecord,
  ExamQuestion,
  SubmissionQuestionGrade,
} from '@toan1/shared';
import type { BankQuestionRow } from '../repositories/types.js';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { hashPassword, toPublicUser } from '../services/auth-service.js';
import {
  applyEssayGrades,
  countQuestionTypes,
  detectExamGrade,
  slugifyExamTitle,
} from '../services/exam-grader.js';
import {
  validateAdminCreateUserPayload,
  validateAdminUpdateUserPayload,
  validateCreateBankQuestionsPayload,
  validateExamPayload,
  validateGradeEssayPayload,
} from '../validators/exam-auth-schemas.js';
import {
  authenticateRequest,
  createId,
  hasRole,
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
    createdBy: r.created_by,
    createdAt: r.created_at,
  };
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
    const items: AdminExamDetail[] = rows.map((row) => ({
      ...toPublicExamSummary(row),
      submissionCount: row.submission_count,
      questions: parseJsonSafe<ExamQuestion[]>(row.questions_json, []),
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

    const exam: AdminExamDetail = {
      ...toPublicExamSummary(created),
      submissionCount: 0,
      questions: data.questions,
    };

    return jsonResponse({ exam }, 201);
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
        questions: parseJsonSafe<ExamQuestion[]>(attempt.snapshot_questions_json, []),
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

  // Custom D1 Question Bank
  if (method === 'GET' && path === '/api/v1/admin/bank') {
    const grade = url.searchParams.get('grade') ?? undefined;
    const type = url.searchParams.get('type') ?? undefined;
    const rows = await ctx.repo.listBankQuestions(grade, type);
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

    const inserted = await ctx.repo.insertBankQuestions(
      validation.data.questions.map((q) => ({
        grade: validation.data.grade,
        chapter: validation.data.chapter,
        lesson: validation.data.lesson,
        questionType: validation.data.questionType,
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
        source: q.source,
        createdBy: auth.user.id,
      })),
    );

    return jsonResponse(
      { insertedCount: inserted.length, items: inserted.map(toBankQuestionRecord) },
      201,
    );
  }

  const bankDeleteMatch = /^\/api\/v1\/admin\/bank\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
  if (method === 'DELETE' && bankDeleteMatch) {
    const deleted = await ctx.repo.deleteBankQuestion(bankDeleteMatch[1]!);
    if (!deleted) {
      return jsonResponse({ error: 'Không tìm thấy câu hỏi.' }, 404);
    }
    return jsonResponse({ deleted: true });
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

    const model = body.model || ctx.aiModel || 'gemini-2.5-flash';
    const parts: Array<Record<string, unknown>> = [{ text: body.prompt }];
    if (Array.isArray(body.files)) {
      for (const f of body.files.slice(0, 3)) {
        if (f?.mimeType && f?.data) {
          parts.push({ inlineData: { mimeType: f.mimeType, data: f.data } });
        }
      }
    }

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
            temperature: 0.25,
          },
        }),
      },
    );

    const payload = (await geminiRes.json()) as unknown;
    if (!geminiRes.ok) {
      return jsonResponse({ error: 'Gemini API trả về lỗi.', details: payload }, geminiRes.status);
    }
    return jsonResponse({ data: payload });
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
