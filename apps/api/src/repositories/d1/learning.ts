import type {
  LearningEventInsert,
  LearningEventRow,
  LearningStreakRow,
  LearningStreakUpsert,
  Toan1Repository,
} from '../types.js';

export function createLearningRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'listLearningPage'
  | 'learningActivity'
  | 'listLearningEvents'
  | 'upsertLearningEvents'
  | 'getLearningStreak'
  | 'upsertLearningStreak'
> {
  return {
    async listLearningPage(userId, afterId, limit) {
      // Cursor is the last event ID, never the device clock. Offline events may arrive late.
      const { results } = await db
        .prepare(
          `SELECT * FROM learning_events
        WHERE user_id = ? AND rowid > COALESCE(
          (SELECT rowid FROM learning_events WHERE user_id = ? AND id = ?), 0)
        ORDER BY rowid LIMIT ?`,
        )
        .bind(userId, userId, afterId, limit)
        .all<LearningEventRow>();
      return results;
    },

    async learningActivity(userId) {
      // Only return active days and the aggregate. Do not load answers into the Worker.
      const { results } = await db
        .prepare(
          `WITH activity AS (
        SELECT target, kind, score_pct, date(created_at,'+7 hours') AS day
        FROM learning_events WHERE user_id = ?
      ), points AS (
        SELECT count(DISTINCT CASE WHEN kind='read' THEN target END)
          + 2 * count(DISTINCT CASE WHEN kind='practice' THEN day || ':' || target END)
          + 5 * count(DISTINCT CASE WHEN kind='check' AND score_pct >= 80 THEN target END) AS stars
        FROM activity
      )
      SELECT DISTINCT day, stars FROM activity CROSS JOIN points ORDER BY day`,
        )
        .bind(userId)
        .all<{ day: string | null; stars: number }>();
      return {
        dates: results
          .map((r) => r.day)
          .filter((d): d is string => typeof d === 'string' && d.length > 0),
        stars: Number(results[0]?.stars ?? 0),
      };
    },

    async listLearningEvents(userId: string, grade?: number): Promise<LearningEventRow[]> {
      const hasGrade = typeof grade === 'number' && Number.isInteger(grade);
      const sql = hasGrade
        ? `SELECT * FROM learning_events
           WHERE user_id = ? AND grade = ?
           ORDER BY created_at ASC, id ASC`
        : `SELECT * FROM learning_events
           WHERE user_id = ?
           ORDER BY created_at ASC, id ASC`;
      const stmt = hasGrade ? db.prepare(sql).bind(userId, grade) : db.prepare(sql).bind(userId);
      const { results } = await stmt.all<LearningEventRow>();
      return results.map((r) => ({
        ...r,
        grade: Number(r.grade),
        score_pct: r.score_pct === null || r.score_pct === undefined ? null : Number(r.score_pct),
      }));
    },

    async upsertLearningEvents(
      items: readonly LearningEventInsert[],
    ): Promise<{ inserted: number }> {
      if (!items.length) return { inserted: 0 };
      // 10 rows x 8 bindings. Keep all statements in one atomic D1 batch.
      const statements: D1PreparedStatement[] = [];
      for (let offset = 0; offset < items.length; offset += 10) {
        const chunk = items.slice(offset, offset + 10);
        const values = chunk.map(() => '(?,?,?,?,?,?,?,?)').join(',');
        statements.push(
          db
            .prepare(
              `INSERT INTO learning_events
          (id,user_id,grade,target,kind,score_pct,payload_json,created_at)
          VALUES ${values} ON CONFLICT(user_id,id) DO NOTHING`,
            )
            .bind(
              ...chunk.flatMap((item) => [
                item.id,
                item.userId,
                item.grade,
                item.target,
                item.kind,
                item.scorePct,
                item.payloadJson,
                item.createdAt,
              ]),
            ),
        );
      }
      const results = await db.batch(statements);
      return { inserted: results.reduce((n, r) => n + r.meta.changes, 0) };
    },

    async getLearningStreak(userId: string): Promise<LearningStreakRow | null> {
      const row = await db
        .prepare(`SELECT * FROM learning_streaks WHERE user_id = ? LIMIT 1`)
        .bind(userId)
        .first<LearningStreakRow>();
      if (!row) return null;
      return {
        ...row,
        stars: Number(row.stars),
        current_streak: Number(row.current_streak),
        best_streak: Number(row.best_streak),
      };
    },

    async upsertLearningStreak(streak: LearningStreakUpsert): Promise<LearningStreakRow> {
      await db
        .prepare(
          `INSERT INTO learning_streaks (
             user_id, stars, current_streak, best_streak, last_active_date, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             stars = excluded.stars,
             current_streak = excluded.current_streak,
             best_streak = excluded.best_streak,
             last_active_date = excluded.last_active_date,
             updated_at = excluded.updated_at`,
        )
        .bind(
          streak.userId,
          streak.stars,
          streak.currentStreak,
          streak.bestStreak,
          streak.lastActiveDate,
          streak.updatedAt,
        )
        .run();

      return {
        user_id: streak.userId,
        stars: streak.stars,
        current_streak: streak.currentStreak,
        best_streak: streak.bestStreak,
        last_active_date: streak.lastActiveDate,
        updated_at: streak.updatedAt,
      };
    },
  };
}
