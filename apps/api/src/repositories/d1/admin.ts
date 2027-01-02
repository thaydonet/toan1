import { type AdminOverviewStats } from '@toan1/shared';
import type { Toan1Repository } from '../types.js';
import { getQuizBankMeta } from './quiz-helpers.js';

export function createAdminRepository(
  db: D1Database,
  auth: Pick<Toan1Repository, 'countUsers'>,
): Pick<Toan1Repository, 'getAdminOverviewStats'> {
  return {
    async getAdminOverviewStats(creatorId?: string): Promise<AdminOverviewStats> {
      const [totalUsers, meta] = await Promise.all([auth.countUsers(), getQuizBankMeta(db)]);

      const examsQuery = creatorId
        ? db
            .prepare(
              `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published
               FROM exams WHERE created_by = ?`,
            )
            .bind(creatorId)
        : db.prepare(
            `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published
             FROM exams`,
          );

      const examsRow = await examsQuery.first<{ total: number; published: number | null }>();

      const subQuery = creatorId
        ? db
            .prepare(
              `SELECT
                 COUNT(*) AS total,
                 SUM(CASE WHEN a.grading_status = 'pending' THEN 1 ELSE 0 END) AS pending,
                 AVG(a.percentage) AS avg_pct
               FROM exam_attempts a
               INNER JOIN exams e ON e.id = a.exam_id
               WHERE a.status = 'submitted' AND e.created_by = ?`,
            )
            .bind(creatorId)
        : db.prepare(
            `SELECT
               COUNT(*) AS total,
               SUM(CASE WHEN grading_status = 'pending' THEN 1 ELSE 0 END) AS pending,
               AVG(percentage) AS avg_pct
             FROM exam_attempts
             WHERE status = 'submitted'`,
          );

      const subRow = await subQuery.first<{
        total: number;
        pending: number | null;
        avg_pct: number | null;
      }>();

      return {
        totalUsers,
        totalExams: Number(examsRow?.total ?? 0),
        publishedExams: Number(examsRow?.published ?? 0),
        totalSubmissions: Number(subRow?.total ?? 0),
        pendingEssays: Number(subRow?.pending ?? 0),
        totalBankQuestions: meta.stats.total_questions,
        averageScorePercent: Math.round((Number(subRow?.avg_pct ?? 0) + Number.EPSILON) * 10) / 10,
      };
    },
  };
}
