import type {
  ArenaRoomInsert,
  ArenaRoomPlayerInsert,
  ArenaRoomPlayerRow,
  ArenaRoomRow,
  ArenaRoomStatus,
  ArenaRunInsert,
  ArenaSession,
  ArenaRunRow,
  Toan1Repository,
} from '../types.js';

export function createArenaRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'startArenaSession'
  | 'getArenaSession'
  | 'insertArenaRun'
  | 'listArenaLeaderboard'
  | 'createArenaRoom'
  | 'getArenaRoomByPin'
  | 'updateArenaRoomState'
  | 'insertArenaRoomPlayer'
  | 'listArenaRoomPlayers'
  | 'getArenaRoomPlayerById'
  | 'recordArenaPlayerAnswer'
> {
  return {
    async startArenaSession(session) {
      await db.batch([
        db.prepare('DELETE FROM arena_sessions WHERE expires_ms <= ?').bind(session.started_ms),
        db
          .prepare(
            'INSERT INTO arena_sessions (id,user_id,grade,answers_json,started_ms,expires_ms) VALUES (?,?,?,?,?,?)',
          )
          .bind(
            session.id,
            session.user_id,
            session.grade,
            session.answers_json,
            session.started_ms,
            session.expires_ms,
          ),
      ]);
    },
    async getArenaSession(id) {
      return db.prepare('SELECT * FROM arena_sessions WHERE id = ?').bind(id).first<ArenaSession>();
    },
    async insertArenaRun(run: ArenaRunInsert): Promise<ArenaRunRow | null> {
      // Session ID is the run primary key. Only one concurrent submission can win.
      const result = await db
        .prepare(
          `INSERT INTO arena_runs (
             id, user_id, nickname, grade, format, mode, seed,
             score, correct_count, total_count, best_combo, duration_seconds, created_at, verified
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1) ON CONFLICT(id) DO NOTHING`,
        )
        .bind(
          run.id,
          run.userId,
          run.nickname,
          run.grade,
          run.format,
          run.mode,
          run.seed,
          run.score,
          run.correctCount,
          run.totalCount,
          run.bestCombo,
          run.durationSeconds,
          run.createdAt,
        )
        .run();
      if (!result.meta.changes) return null;
      return {
        id: run.id,
        user_id: run.userId,
        nickname: run.nickname,
        grade: run.grade,
        format: run.format,
        mode: run.mode,
        seed: run.seed,
        score: run.score,
        correct_count: run.correctCount,
        total_count: run.totalCount,
        best_combo: run.bestCombo,
        duration_seconds: run.durationSeconds,
        created_at: run.createdAt,
      };
    },

    async listArenaLeaderboard(grade: string, format: string, limit = 20): Promise<ArenaRunRow[]> {
      const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
      const { results } = await db
        .prepare(
          `SELECT * FROM arena_runs
           WHERE verified = 1 AND grade = ? AND format = ?
           ORDER BY score DESC, correct_count DESC, duration_seconds ASC
           LIMIT ?`,
        )
        .bind(grade, format, safeLimit)
        .all<ArenaRunRow>();
      return results.map((r) => ({
        ...r,
        score: Number(r.score),
        correct_count: Number(r.correct_count),
        total_count: Number(r.total_count),
        best_combo: Number(r.best_combo),
        duration_seconds: Number(r.duration_seconds),
      }));
    },

    async createArenaRoom(room: ArenaRoomInsert): Promise<ArenaRoomRow> {
      await db
        .prepare(
          `INSERT INTO arena_rooms (
             id, pin_code, host_user_id, title, grade, format, questions_json,
             status, current_index, question_started_at, created_at, expires_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          room.id,
          room.pinCode,
          room.hostUserId,
          room.title,
          room.grade,
          room.format,
          room.questionsJson,
          room.status,
          room.currentIndex,
          room.questionStartedAt,
          room.createdAt,
          room.expiresAt,
        )
        .run();
      return {
        id: room.id,
        pin_code: room.pinCode,
        host_user_id: room.hostUserId,
        title: room.title,
        grade: room.grade,
        format: room.format,
        questions_json: room.questionsJson,
        status: room.status,
        current_index: room.currentIndex,
        question_started_at: room.questionStartedAt,
        created_at: room.createdAt,
        expires_at: room.expiresAt,
      };
    },

    async getArenaRoomByPin(pinCode: string): Promise<ArenaRoomRow | null> {
      const row = await db
        .prepare(`SELECT * FROM arena_rooms WHERE pin_code = ? LIMIT 1`)
        .bind(pinCode)
        .first<ArenaRoomRow>();
      if (!row) return null;
      return { ...row, current_index: Number(row.current_index) };
    },

    async updateArenaRoomState(
      pinCode: string,
      patch: { status?: ArenaRoomStatus; currentIndex?: number; questionStartedAt?: string | null },
    ): Promise<ArenaRoomRow | null> {
      const current = await this.getArenaRoomByPin(pinCode);
      if (!current) return null;
      const nextStatus = patch.status ?? current.status;
      const nextIdx = patch.currentIndex ?? current.current_index;
      const nextStarted =
        patch.questionStartedAt !== undefined
          ? patch.questionStartedAt
          : current.question_started_at;
      await db
        .prepare(
          `UPDATE arena_rooms
           SET status = ?, current_index = ?, question_started_at = ?
           WHERE pin_code = ?`,
        )
        .bind(nextStatus, nextIdx, nextStarted, pinCode)
        .run();
      return {
        ...current,
        status: nextStatus,
        current_index: nextIdx,
        question_started_at: nextStarted,
      };
    },

    async insertArenaRoomPlayer(player: ArenaRoomPlayerInsert): Promise<ArenaRoomPlayerRow> {
      await db
        .prepare(
          `INSERT INTO arena_room_players (
             id, room_id, nickname, avatar, score, combo, last_answered_idx, joined_at
           ) VALUES (?, ?, ?, ?, 0, 0, -1, ?)`,
        )
        .bind(player.id, player.roomId, player.nickname, player.avatar, player.joinedAt)
        .run();
      return {
        id: player.id,
        room_id: player.roomId,
        nickname: player.nickname,
        avatar: player.avatar,
        score: 0,
        combo: 0,
        last_answered_idx: -1,
        joined_at: player.joinedAt,
      };
    },

    async listArenaRoomPlayers(roomId: string): Promise<ArenaRoomPlayerRow[]> {
      const { results } = await db
        .prepare(
          `SELECT * FROM arena_room_players
           WHERE room_id = ?
           ORDER BY score DESC, joined_at ASC`,
        )
        .bind(roomId)
        .all<ArenaRoomPlayerRow>();
      return results.map((r) => ({
        ...r,
        score: Number(r.score),
        combo: Number(r.combo),
        last_answered_idx: Number(r.last_answered_idx),
      }));
    },

    async getArenaRoomPlayerById(playerId: string): Promise<ArenaRoomPlayerRow | null> {
      const row = await db
        .prepare(`SELECT * FROM arena_room_players WHERE id = ? LIMIT 1`)
        .bind(playerId)
        .first<ArenaRoomPlayerRow>();
      if (!row) return null;
      return {
        ...row,
        score: Number(row.score),
        combo: Number(row.combo),
        last_answered_idx: Number(row.last_answered_idx),
      };
    },

    async recordArenaPlayerAnswer(
      playerId: string,
      questionIdx: number,
      pointsDelta: number,
      isCorrect: boolean,
    ): Promise<{ ok: boolean; player: ArenaRoomPlayerRow | null }> {
      const res = await db
        .prepare(
          `UPDATE arena_room_players
           SET score = score + ?,
               combo = CASE WHEN ? = 1 THEN combo + 1 ELSE 0 END,
               last_answered_idx = ?
           WHERE id = ? AND last_answered_idx < ?`,
        )
        .bind(pointsDelta, isCorrect ? 1 : 0, questionIdx, playerId, questionIdx)
        .run();
      const updated = await this.getArenaRoomPlayerById(playerId);
      return { ok: Number(res.meta.changes ?? 0) > 0, player: updated };
    },
  };
}
