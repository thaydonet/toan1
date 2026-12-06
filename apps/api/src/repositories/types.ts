export interface ExperienceRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  type: 'explore' | 'game' | 'studio' | 'solver' | 'lesson';
  level: string;
  manifest_json: string;
  status: string;
}

export interface ChallengeRow {
  id: string;
  slug: string;
  title: string;
  prompt_md: string;
  answer_config_json: string | null;
  difficulty: number;
  publish_at: string | null;
  status: string;
}

export interface AttemptInsert {
  id: string;
  challengeId: string;
  anonymousSessionId: string | null;
  answerJson: string;
  isCorrect: 0 | 1;
  score: number;
  durationMs: number | null;
}

export interface FeedbackInsert {
  id: string;
  experienceId: string | null;
  category: string;
  message: string;
  contact: string | null;
}

export interface ProjectRow {
  id: string;
  slug: string | null;
  title: string;
  project_type: string;
  config_json: string;
  visibility: 'private' | 'unlisted' | 'public';
  schema_version: number;
  created_at: string;
}

export interface ProjectInsert {
  id: string;
  anonymousSessionId: string | null;
  slug: string | null;
  title: string;
  projectType: string;
  configJson: string;
  visibility: 'private' | 'unlisted' | 'public';
  schemaVersion: number;
}

export interface Toan1Repository {
  listPublishedExperiences(typeFilter?: string): Promise<ExperienceRow[]>;
  experienceExists(id: string): Promise<boolean>;
  getTodayChallenge(): Promise<ChallengeRow | null>;
  getChallengeById(id: string): Promise<ChallengeRow | null>;
  insertAttempt(attempt: AttemptInsert): Promise<void>;
  insertFeedback(feedback: FeedbackInsert): Promise<void>;
  insertProject(project: ProjectInsert): Promise<ProjectRow>;
  getShareableProjectById(id: string): Promise<ProjectRow | null>;
}
