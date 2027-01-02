import type { SolveHistoryRow, SolveHistoryUpsert, Toan1Repository } from '../types.js';

export function createSolveRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'listSolveHistory'
  | 'upsertSolveHistory'
  | 'toggleSolveHistoryFavorite'
  | 'deleteSolveHistoryItem'
> {
  return {
    async listSolveHistory(
      userId: string,
      options: { favoritesOnly?: boolean; limit?: number } = {},
    ): Promise<SolveHistoryRow[]> {
      const limit = Math.max(1, Math.min(200, options.limit ?? 100));
      try {
        if (options.favoritesOnly) {
          const res = await db
            .prepare(
              `SELECT id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at
               FROM solve_history
               WHERE user_id = ? AND is_favorite = 1
               ORDER BY updated_at DESC
               LIMIT ?`,
            )
            .bind(userId, limit)
            .all<SolveHistoryRow>();
          return res.results ?? [];
        }
        const res = await db
          .prepare(
            `SELECT id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at
             FROM solve_history
             WHERE user_id = ?
             ORDER BY updated_at DESC
             LIMIT ?`,
          )
          .bind(userId, limit)
          .all<SolveHistoryRow>();
        return res.results ?? [];
      } catch (err) {
        if (String(err).includes('no such table')) return [];
        throw err;
      }
    },

    async upsertSolveHistory(item: SolveHistoryUpsert): Promise<SolveHistoryRow> {
      const now = new Date().toISOString();
      const createdAt = item.createdAt || now;
      const updatedAt = item.updatedAt || now;
      await db
        .prepare(
          `INSERT INTO solve_history (id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             query = excluded.query,
             interpreted_as = excluded.interpreted_as,
             result_value = excluded.result_value,
             result_latex = excluded.result_latex,
             topic = excluded.topic,
             is_favorite = excluded.is_favorite,
             updated_at = excluded.updated_at
           WHERE solve_history.user_id = excluded.user_id`,
        )
        .bind(
          item.id,
          item.userId,
          item.query,
          item.interpretedAs,
          item.resultValue,
          item.resultLatex,
          item.topic,
          item.isFavorite,
          createdAt,
          updatedAt,
        )
        .run();

      const existing = await db
        .prepare(
          `SELECT id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at
           FROM solve_history
           WHERE id = ? AND user_id = ?
           LIMIT 1`,
        )
        .bind(item.id, item.userId)
        .first<SolveHistoryRow>();

      return (
        existing ?? {
          id: item.id,
          user_id: item.userId,
          query: item.query,
          interpreted_as: item.interpretedAs,
          result_value: item.resultValue,
          result_latex: item.resultLatex,
          topic: item.topic,
          is_favorite: item.isFavorite,
          created_at: createdAt,
          updated_at: updatedAt,
        }
      );
    },

    async toggleSolveHistoryFavorite(
      id: string,
      userId: string,
      isFavorite: boolean,
    ): Promise<SolveHistoryRow | null> {
      const now = new Date().toISOString();
      const res = await db
        .prepare(
          `UPDATE solve_history
           SET is_favorite = ?, updated_at = ?
           WHERE id = ? AND user_id = ?`,
        )
        .bind(isFavorite ? 1 : 0, now, id, userId)
        .run();
      if ((res.meta?.changes ?? 0) === 0) return null;
      return db
        .prepare(
          `SELECT id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at
           FROM solve_history
           WHERE id = ? AND user_id = ?
           LIMIT 1`,
        )
        .bind(id, userId)
        .first<SolveHistoryRow>();
    },

    async deleteSolveHistoryItem(id: string, userId: string): Promise<boolean> {
      const res = await db
        .prepare(`DELETE FROM solve_history WHERE id = ? AND user_id = ?`)
        .bind(id, userId)
        .run();
      return (res.meta?.changes ?? 0) > 0;
    },
  };
}
