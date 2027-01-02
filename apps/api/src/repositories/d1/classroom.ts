import {
  type AssignmentRecipientSummary,
  type AssignmentStatus,
  type AssignmentType,
  type NotificationType,
  type StudentAssignmentItem,
  type TeacherAssignment,
  type UserNotification,
} from '@toan1/shared';
import type {
  AssignmentInsert,
  NotificationInsert,
  TeacherStudentRow,
  Toan1Repository,
} from '../types.js';

export function createClassroomRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'listTeacherRosterStudents'
  | 'upsertTeacherStudent'
  | 'deleteTeacherStudent'
  | 'insertAssignmentWithRecipients'
  | 'listTeacherAssignments'
  | 'deleteAssignment'
  | 'listStudentAssignments'
  | 'updateStudentAssignmentStatus'
  | 'insertNotifications'
  | 'listUserNotifications'
  | 'markNotificationRead'
  | 'markAllNotificationsRead'
> {
  return {
    async listTeacherRosterStudents(teacherId: string): Promise<TeacherStudentRow[]> {
      const res = await db
        .prepare(
          `SELECT
             ts.id AS roster_id,
             ts.teacher_id,
             ts.student_id,
             ts.class_name,
             ts.notes,
             ts.created_at,
             u.email,
             u.full_name,
             u.student_class,
             COALESCE(u.student_code, '') AS student_code,
             u.created_at AS user_created_at
           FROM teacher_students ts
           INNER JOIN users u ON u.id = ts.student_id
           WHERE ts.teacher_id = ?
           ORDER BY ts.created_at DESC`,
        )
        .bind(teacherId)
        .all<TeacherStudentRow>();
      return res.results;
    },

    async upsertTeacherStudent(input: {
      id: string;
      teacherId: string;
      studentId: string;
      className: string;
      notes: string;
    }): Promise<void> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO teacher_students (id, teacher_id, student_id, class_name, notes, created_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(teacher_id, student_id) DO UPDATE SET
             class_name = CASE WHEN excluded.class_name <> '' THEN excluded.class_name ELSE teacher_students.class_name END,
             notes = CASE WHEN excluded.notes <> '' THEN excluded.notes ELSE teacher_students.notes END`,
        )
        .bind(input.id, input.teacherId, input.studentId, input.className, input.notes, now)
        .run();
    },

    async deleteTeacherStudent(teacherId: string, studentId: string): Promise<boolean> {
      const res = await db
        .prepare(`DELETE FROM teacher_students WHERE teacher_id = ? AND student_id = ?`)
        .bind(teacherId, studentId)
        .run();
      return (res.meta.changes ?? 0) > 0;
    },

    async insertAssignmentWithRecipients(
      assignment: AssignmentInsert,
      recipients: Array<{ id: string; studentId: string }>,
    ): Promise<TeacherAssignment> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO assignments (
             id, teacher_id, teacher_name, assignment_type, title, description,
             exam_id, exam_slug, lesson_url, target_class, due_at, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          assignment.id,
          assignment.teacherId,
          assignment.teacherName,
          assignment.assignmentType,
          assignment.title,
          assignment.description,
          assignment.examId,
          assignment.examSlug,
          assignment.lessonUrl,
          assignment.targetClass,
          assignment.dueAt,
          now,
        )
        .run();

      for (const rec of recipients) {
        await db
          .prepare(
            `INSERT INTO assignment_recipients (id, assignment_id, student_id, status, created_at)
             VALUES (?, ?, ?, 'assigned', ?)
             ON CONFLICT(assignment_id, student_id) DO NOTHING`,
          )
          .bind(rec.id, assignment.id, rec.studentId, now)
          .run();
      }

      const list = await this.listTeacherAssignments(assignment.teacherId);
      const created = list.find((a) => a.id === assignment.id);
      if (created) return created;
      return {
        ...assignment,
        createdAt: now,
        recipients: [],
      };
    },

    async listTeacherAssignments(teacherId?: string): Promise<TeacherAssignment[]> {
      const baseQuery = teacherId
        ? db
            .prepare(
              `SELECT * FROM assignments WHERE teacher_id = ? ORDER BY created_at DESC LIMIT 200`,
            )
            .bind(teacherId)
        : db.prepare(`SELECT * FROM assignments ORDER BY created_at DESC LIMIT 200`);

      const assignmentsRes = await baseQuery.all<{
        id: string;
        teacher_id: string;
        teacher_name: string;
        assignment_type: AssignmentType;
        title: string;
        description: string;
        exam_id: string | null;
        exam_slug: string | null;
        lesson_url: string | null;
        target_class: string;
        due_at: string | null;
        created_at: string;
      }>();

      const assignmentRows = assignmentsRes.results;
      if (assignmentRows.length === 0) return [];

      const assignmentIds = assignmentRows.map((a) => a.id);
      const placeholders = assignmentIds.map(() => '?').join(', ');
      const recRes = await db
        .prepare(
          `SELECT
             ar.assignment_id,
             ar.student_id,
             ar.status,
             ar.completed_at,
             u.full_name,
             u.email,
             u.student_class,
             COALESCE(u.student_code, '') AS student_code
           FROM assignment_recipients ar
           INNER JOIN users u ON u.id = ar.student_id
           WHERE ar.assignment_id IN (${placeholders})
           ORDER BY u.full_name ASC`,
        )
        .bind(...assignmentIds)
        .all<{
          assignment_id: string;
          student_id: string;
          status: AssignmentStatus;
          completed_at: string | null;
          full_name: string;
          email: string;
          student_class: string;
          student_code: string;
        }>();

      // Lookup exam attempts for assigned exams so teacher sees live completion from D1 exam submissions
      const examIds = [
        ...new Set(assignmentRows.map((a) => a.exam_id).filter((id): id is string => Boolean(id))),
      ];
      const attemptStats = new Map<
        string,
        { count: number; bestPct: number; latestAt: string | null }
      >();
      if (examIds.length > 0) {
        const examPlaceholders = examIds.map(() => '?').join(', ');
        const attRes = await db
          .prepare(
            `SELECT
               exam_id,
               user_id,
               COUNT(*) AS cnt,
               MAX(percentage) AS best_pct,
               MAX(submitted_at) AS latest_at
             FROM exam_attempts
             WHERE status = 'submitted' AND user_id IS NOT NULL AND exam_id IN (${examPlaceholders})
             GROUP BY exam_id, user_id`,
          )
          .bind(...examIds)
          .all<{
            exam_id: string;
            user_id: string;
            cnt: number;
            best_pct: number | null;
            latest_at: string | null;
          }>();
        for (const r of attRes.results) {
          attemptStats.set(`${r.exam_id}::${r.user_id}`, {
            count: Number(r.cnt ?? 0),
            bestPct: Number(r.best_pct ?? 0),
            latestAt: r.latest_at ?? null,
          });
        }
      }

      const byAssignment = new Map<string, AssignmentRecipientSummary[]>();
      const examByAssignment = new Map(assignmentRows.map((a) => [a.id, a.exam_id]));

      for (const r of recRes.results) {
        const examId = examByAssignment.get(r.assignment_id) ?? null;
        const stat = examId ? attemptStats.get(`${examId}::${r.student_id}`) : undefined;
        const effectiveStatus: AssignmentStatus = stat && stat.count > 0 ? 'completed' : r.status;
        const summary: AssignmentRecipientSummary = {
          studentId: r.student_id,
          studentName: r.full_name,
          studentEmail: r.email,
          studentClass: r.student_class,
          studentCode: r.student_code,
          status: effectiveStatus,
          completedAt: r.completed_at ?? stat?.latestAt ?? null,
          examAttemptCount: stat?.count ?? 0,
          examBestPercentage: stat ? stat.bestPct : null,
        };
        const list = byAssignment.get(r.assignment_id) ?? [];
        list.push(summary);
        byAssignment.set(r.assignment_id, list);
      }

      return assignmentRows.map((a) => ({
        id: a.id,
        teacherId: a.teacher_id,
        teacherName: a.teacher_name,
        assignmentType: a.assignment_type,
        title: a.title,
        description: a.description,
        examId: a.exam_id,
        examSlug: a.exam_slug,
        lessonUrl: a.lesson_url,
        targetClass: a.target_class,
        dueAt: a.due_at,
        createdAt: a.created_at,
        recipients: byAssignment.get(a.id) ?? [],
      }));
    },

    async deleteAssignment(id: string, teacherId?: string): Promise<boolean> {
      const res = teacherId
        ? await db
            .prepare(`DELETE FROM assignments WHERE id = ? AND teacher_id = ?`)
            .bind(id, teacherId)
            .run()
        : await db.prepare(`DELETE FROM assignments WHERE id = ?`).bind(id).run();
      return (res.meta.changes ?? 0) > 0;
    },

    async listStudentAssignments(studentId: string): Promise<StudentAssignmentItem[]> {
      const res = await db
        .prepare(
          `SELECT
             a.id,
             ar.id AS recipient_id,
             a.teacher_id,
             a.teacher_name,
             a.assignment_type,
             a.title,
             a.description,
             a.exam_id,
             a.exam_slug,
             a.lesson_url,
             a.target_class,
             a.due_at,
             ar.status,
             ar.completed_at,
             a.created_at
           FROM assignment_recipients ar
           INNER JOIN assignments a ON a.id = ar.assignment_id
           WHERE ar.student_id = ?
           ORDER BY a.created_at DESC
           LIMIT 200`,
        )
        .bind(studentId)
        .all<{
          id: string;
          recipient_id: string;
          teacher_id: string;
          teacher_name: string;
          assignment_type: AssignmentType;
          title: string;
          description: string;
          exam_id: string | null;
          exam_slug: string | null;
          lesson_url: string | null;
          target_class: string;
          due_at: string | null;
          status: AssignmentStatus;
          completed_at: string | null;
          created_at: string;
        }>();

      const rows = res.results;
      if (rows.length === 0) return [];

      const examIds = [
        ...new Set(rows.map((r) => r.exam_id).filter((id): id is string => Boolean(id))),
      ];
      const bestAttempts = new Map<
        string,
        {
          id: string;
          score: number;
          totalPoints: number;
          percentage: number;
          submittedAt: string | null;
        }
      >();

      if (examIds.length > 0) {
        const placeholders = examIds.map(() => '?').join(', ');
        const attRes = await db
          .prepare(
            `SELECT id, exam_id, score, total_points, percentage, submitted_at
             FROM exam_attempts
             WHERE user_id = ? AND status = 'submitted' AND exam_id IN (${placeholders})
             ORDER BY percentage DESC, submitted_at DESC`,
          )
          .bind(studentId, ...examIds)
          .all<{
            id: string;
            exam_id: string;
            score: number;
            total_points: number;
            percentage: number;
            submitted_at: string | null;
          }>();
        for (const att of attRes.results) {
          if (!bestAttempts.has(att.exam_id)) {
            bestAttempts.set(att.exam_id, {
              id: att.id,
              score: Number(att.score),
              totalPoints: Number(att.total_points),
              percentage: Number(att.percentage),
              submittedAt: att.submitted_at,
            });
          }
        }
      }

      return rows.map((r) => {
        const best = r.exam_id ? bestAttempts.get(r.exam_id) : undefined;
        return {
          id: r.id,
          recipientId: r.recipient_id,
          teacherId: r.teacher_id,
          teacherName: r.teacher_name,
          assignmentType: r.assignment_type,
          title: r.title,
          description: r.description,
          examId: r.exam_id,
          examSlug: r.exam_slug,
          lessonUrl: r.lesson_url,
          targetClass: r.target_class,
          dueAt: r.due_at,
          status: best ? 'completed' : r.status,
          completedAt: r.completed_at ?? best?.submittedAt ?? null,
          createdAt: r.created_at,
          examAttemptId: best?.id ?? null,
          examBestScore: best?.score ?? null,
          examTotalPoints: best?.totalPoints ?? null,
          examBestPercentage: best?.percentage ?? null,
        };
      });
    },

    async updateStudentAssignmentStatus(
      assignmentId: string,
      studentId: string,
      status: AssignmentStatus,
    ): Promise<boolean> {
      const completedAt = status === 'completed' ? new Date().toISOString() : null;
      const res = await db
        .prepare(
          `UPDATE assignment_recipients
           SET status = ?, completed_at = ?
           WHERE assignment_id = ? AND student_id = ?`,
        )
        .bind(status, completedAt, assignmentId, studentId)
        .run();
      return (res.meta.changes ?? 0) > 0;
    },

    async insertNotifications(items: readonly NotificationInsert[]): Promise<UserNotification[]> {
      if (items.length === 0) return [];
      const now = new Date().toISOString();
      const inserted: UserNotification[] = [];
      for (const item of items) {
        await db
          .prepare(
            `INSERT INTO notifications (
               id, user_id, sender_id, sender_name, type, title, message, link_url, is_read, created_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
          )
          .bind(
            item.id,
            item.userId,
            item.senderId,
            item.senderName,
            item.type,
            item.title,
            item.message,
            item.linkUrl,
            now,
          )
          .run();

        inserted.push({
          id: item.id,
          userId: item.userId,
          senderId: item.senderId,
          senderName: item.senderName,
          type: item.type,
          title: item.title,
          message: item.message,
          linkUrl: item.linkUrl,
          isRead: false,
          readAt: null,
          createdAt: now,
        });
      }
      return inserted;
    },

    async listUserNotifications(
      userId: string,
      limit = 30,
    ): Promise<{ items: UserNotification[]; unreadCount: number }> {
      const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
      const [listRes, countRow] = await Promise.all([
        db
          .prepare(
            `SELECT * FROM notifications
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT ?`,
          )
          .bind(userId, safeLimit)
          .all<{
            id: string;
            user_id: string;
            sender_id: string | null;
            sender_name: string;
            type: NotificationType;
            title: string;
            message: string;
            link_url: string | null;
            is_read: number;
            read_at: string | null;
            created_at: string;
          }>(),
        db
          .prepare(`SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0`)
          .bind(userId)
          .first<{ cnt: number }>(),
      ]);

      return {
        items: listRes.results.map((r) => ({
          id: r.id,
          userId: r.user_id,
          senderId: r.sender_id,
          senderName: r.sender_name,
          type: r.type,
          title: r.title,
          message: r.message,
          linkUrl: r.link_url,
          isRead: r.is_read === 1,
          readAt: r.read_at,
          createdAt: r.created_at,
        })),
        unreadCount: Number(countRow?.cnt ?? 0),
      };
    },

    async markNotificationRead(id: string, userId: string): Promise<boolean> {
      const now = new Date().toISOString();
      const res = await db
        .prepare(
          `UPDATE notifications
           SET is_read = 1, read_at = COALESCE(read_at, ?)
           WHERE id = ? AND user_id = ?`,
        )
        .bind(now, id, userId)
        .run();
      return (res.meta.changes ?? 0) > 0;
    },

    async markAllNotificationsRead(userId: string): Promise<number> {
      const now = new Date().toISOString();
      const res = await db
        .prepare(
          `UPDATE notifications
           SET is_read = 1, read_at = COALESCE(read_at, ?)
           WHERE user_id = ? AND is_read = 0`,
        )
        .bind(now, userId)
        .run();
      return Number(res.meta.changes ?? 0);
    },
  };
}
