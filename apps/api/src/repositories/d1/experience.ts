import type {
  AttemptInsert,
  ChallengeRow,
  ExperienceRow,
  FeedbackInsert,
  ProjectInsert,
  ProjectRow,
  Toan1Repository,
} from '../types.js';

export function createExperienceRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'listPublishedExperiences'
  | 'experienceExists'
  | 'getTodayChallenge'
  | 'getChallengeById'
  | 'insertAttempt'
  | 'insertFeedback'
  | 'insertProject'
  | 'getShareableProjectById'
> {
  return {
    async listPublishedExperiences(typeFilter?: string): Promise<ExperienceRow[]> {
      if (typeFilter) {
        const res = await db
          .prepare(
            `SELECT id, slug, title, summary, type, level, manifest_json, status
             FROM experiences
             WHERE status = 'published' AND type = ?
             ORDER BY title ASC`,
          )
          .bind(typeFilter)
          .all<ExperienceRow>();
        return res.results;
      }

      const res = await db
        .prepare(
          `SELECT id, slug, title, summary, type, level, manifest_json, status
           FROM experiences
           WHERE status = 'published'
           ORDER BY title ASC`,
        )
        .all<ExperienceRow>();
      return res.results;
    },

    async experienceExists(id: string): Promise<boolean> {
      const row = await db
        .prepare(`SELECT id FROM experiences WHERE id = ? LIMIT 1`)
        .bind(id)
        .first<{ id: string }>();
      return Boolean(row);
    },

    async getTodayChallenge(): Promise<ChallengeRow | null> {
      const row = await db
        .prepare(
          `SELECT id, slug, title, prompt_md, answer_config_json, difficulty, publish_at, status
           FROM challenges
           WHERE status = 'published'
           ORDER BY publish_at DESC, created_at DESC
           LIMIT 1`,
        )
        .first<ChallengeRow>();
      return row ?? null;
    },

    async getChallengeById(id: string): Promise<ChallengeRow | null> {
      const row = await db
        .prepare(
          `SELECT id, slug, title, prompt_md, answer_config_json, difficulty, publish_at, status
           FROM challenges
           WHERE id = ? AND status = 'published'
           LIMIT 1`,
        )
        .bind(id)
        .first<ChallengeRow>();
      return row ?? null;
    },

    async insertAttempt(attempt: AttemptInsert): Promise<void> {
      await db
        .prepare(
          `INSERT INTO attempts (id, challenge_id, anonymous_session_id, answer_json, is_correct, score, duration_ms)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          attempt.id,
          attempt.challengeId,
          attempt.anonymousSessionId,
          attempt.answerJson,
          attempt.isCorrect,
          attempt.score,
          attempt.durationMs,
        )
        .run();
    },

    async insertFeedback(feedback: FeedbackInsert): Promise<void> {
      await db
        .prepare(
          `INSERT INTO feedback (id, experience_id, category, message, contact)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(
          feedback.id,
          feedback.experienceId,
          feedback.category,
          feedback.message,
          feedback.contact,
        )
        .run();
    },

    async insertProject(project: ProjectInsert): Promise<ProjectRow> {
      await db
        .prepare(
          `INSERT INTO projects (id, anonymous_session_id, slug, title, project_type, config_json, visibility, schema_version)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          project.id,
          project.anonymousSessionId,
          project.slug,
          project.title,
          project.projectType,
          project.configJson,
          project.visibility,
          project.schemaVersion,
        )
        .run();

      return {
        id: project.id,
        slug: project.slug,
        title: project.title,
        project_type: project.projectType,
        config_json: project.configJson,
        visibility: project.visibility,
        schema_version: project.schemaVersion,
        created_at: new Date().toISOString(),
      };
    },

    async getShareableProjectById(id: string): Promise<ProjectRow | null> {
      const row = await db
        .prepare(
          `SELECT id, slug, title, project_type, config_json, visibility, schema_version, created_at
           FROM projects
           WHERE id = ? AND visibility IN ('unlisted', 'public')
           LIMIT 1`,
        )
        .bind(id)
        .first<ProjectRow>();
      return row ?? null;
    },
  };
}
