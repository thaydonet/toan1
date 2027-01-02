import type {
  AuthTokenInsert,
  AuthTokenPurpose,
  AuthTokenRow,
  SessionInsert,
  SessionWithUser,
  Toan1Repository,
  UserInsert,
  UserRow,
  UserUpdate,
} from '../types.js';

export function createAuthRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'countUsers'
  | 'getUserByEmail'
  | 'getUserById'
  | 'insertUser'
  | 'listUsers'
  | 'updateUser'
  | 'deleteUser'
  | 'insertSession'
  | 'getSessionWithUserByTokenHash'
  | 'deleteSessionByTokenHash'
  | 'deleteSessionsByUserId'
  | 'insertAuthToken'
  | 'getAuthTokenByHash'
  | 'markAuthTokenUsed'
  | 'invalidateAuthTokensForUser'
> {
  return {
    async countUsers(): Promise<number> {
      const row = await db.prepare(`SELECT COUNT(*) AS cnt FROM users`).first<{ cnt: number }>();
      return Number(row?.cnt ?? 0);
    },

    async getUserByEmail(email: string): Promise<UserRow | null> {
      const row = await db
        .prepare(
          `SELECT id, email, full_name, password_hash, role, student_class, student_code, email_verified, is_active, created_at, updated_at
           FROM users
           WHERE lower(email) = lower(?)
           LIMIT 1`,
        )
        .bind(email.trim())
        .first<UserRow>();
      return row ?? null;
    },

    async getUserById(id: string): Promise<UserRow | null> {
      const row = await db
        .prepare(
          `SELECT id, email, full_name, password_hash, role, student_class, student_code, email_verified, is_active, created_at, updated_at
           FROM users
           WHERE id = ?
           LIMIT 1`,
        )
        .bind(id)
        .first<UserRow>();
      return row ?? null;
    },

    async insertUser(user: UserInsert): Promise<UserRow> {
      const now = new Date().toISOString();
      const emailVerified = user.emailVerified ?? 1;
      await db
        .prepare(
          `INSERT INTO users (id, email, full_name, password_hash, role, student_class, student_code, email_verified, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        )
        .bind(
          user.id,
          user.email.trim().toLowerCase(),
          user.fullName,
          user.passwordHash,
          user.role,
          user.studentClass,
          user.studentCode,
          emailVerified,
          now,
          now,
        )
        .run();

      return {
        id: user.id,
        email: user.email.trim().toLowerCase(),
        full_name: user.fullName,
        password_hash: user.passwordHash,
        role: user.role,
        student_class: user.studentClass,
        student_code: user.studentCode,
        email_verified: emailVerified,
        is_active: 1,
        created_at: now,
        updated_at: now,
      };
    },

    async listUsers(): Promise<UserRow[]> {
      const res = await db
        .prepare(
          `SELECT id, email, full_name, password_hash, role, student_class, student_code, email_verified, is_active, created_at, updated_at
           FROM users
           ORDER BY created_at DESC`,
        )
        .all<UserRow>();
      return res.results;
    },

    async updateUser(id: string, patch: UserUpdate): Promise<UserRow | null> {
      const existing = await this.getUserById(id);
      if (!existing) return null;

      const now = new Date().toISOString();
      const fullName = patch.fullName ?? existing.full_name;
      const role = patch.role ?? existing.role;
      const studentClass = patch.studentClass ?? existing.student_class;
      const studentCode = patch.studentCode ?? existing.student_code;
      const emailVerified = patch.emailVerified ?? existing.email_verified ?? 1;
      const isActive = patch.isActive ?? existing.is_active;
      const passwordHash = patch.passwordHash ?? existing.password_hash;

      await db
        .prepare(
          `UPDATE users
           SET full_name = ?, role = ?, student_class = ?, student_code = ?, email_verified = ?, is_active = ?, password_hash = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          fullName,
          role,
          studentClass,
          studentCode,
          emailVerified,
          isActive,
          passwordHash,
          now,
          id,
        )
        .run();

      return {
        ...existing,
        full_name: fullName,
        role,
        student_class: studentClass,
        student_code: studentCode,
        email_verified: emailVerified,
        is_active: isActive,
        password_hash: passwordHash,
        updated_at: now,
      };
    },

    async deleteUser(id: string): Promise<boolean> {
      const res = await db.prepare(`DELETE FROM users WHERE id = ?`).bind(id).run();
      return (res.meta.changes ?? 0) > 0;
    },

    async insertSession(session: SessionInsert): Promise<void> {
      await db
        .prepare(
          `INSERT INTO sessions (id, user_id, token_hash, expires_at)
           VALUES (?, ?, ?, ?)`,
        )
        .bind(session.id, session.userId, session.tokenHash, session.expiresAt)
        .run();
    },

    async getSessionWithUserByTokenHash(tokenHash: string): Promise<SessionWithUser | null> {
      const row = await db
        .prepare(
          `SELECT
             s.id AS session_id,
             s.expires_at AS session_expires_at,
             u.id,
             u.email,
             u.full_name,
             u.password_hash,
             u.role,
             u.student_class,
             u.student_code,
             u.email_verified,
             u.is_active,
             u.created_at,
             u.updated_at
           FROM sessions s
           INNER JOIN users u ON u.id = s.user_id
           WHERE s.token_hash = ?
           LIMIT 1`,
        )
        .bind(tokenHash)
        .first<
          UserRow & {
            session_id: string;
            session_expires_at: string;
          }
        >();

      if (!row) return null;
      return {
        sessionId: row.session_id,
        expiresAt: row.session_expires_at,
        user: {
          id: row.id,
          email: row.email,
          full_name: row.full_name,
          password_hash: row.password_hash,
          role: row.role,
          student_class: row.student_class,
          student_code: row.student_code ?? '',
          email_verified: row.email_verified ?? 1,
          is_active: row.is_active,
          created_at: row.created_at,
          updated_at: row.updated_at,
        },
      };
    },

    async deleteSessionByTokenHash(tokenHash: string): Promise<void> {
      await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
    },

    async deleteSessionsByUserId(userId: string): Promise<void> {
      await db.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(userId).run();
    },

    async insertAuthToken(token: AuthTokenInsert): Promise<void> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO auth_tokens (id, user_id, token_hash, purpose, expires_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(token.id, token.userId, token.tokenHash, token.purpose, token.expiresAt, now)
        .run();
    },

    async getAuthTokenByHash(
      tokenHash: string,
      purpose: AuthTokenPurpose,
    ): Promise<AuthTokenRow | null> {
      const row = await db
        .prepare(
          `SELECT id, user_id, token_hash, purpose, expires_at, used_at, created_at
           FROM auth_tokens
           WHERE token_hash = ? AND purpose = ?
           LIMIT 1`,
        )
        .bind(tokenHash, purpose)
        .first<AuthTokenRow>();
      return row ?? null;
    },

    async markAuthTokenUsed(id: string, usedAt: string): Promise<void> {
      await db.prepare(`UPDATE auth_tokens SET used_at = ? WHERE id = ?`).bind(usedAt, id).run();
    },

    async invalidateAuthTokensForUser(userId: string, purpose: AuthTokenPurpose): Promise<void> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `UPDATE auth_tokens
           SET used_at = ?
           WHERE user_id = ? AND purpose = ? AND used_at IS NULL`,
        )
        .bind(now, userId, purpose)
        .run();
    },
  };
}
