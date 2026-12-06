import type {
  AttemptInsert,
  ChallengeRow,
  ExperienceRow,
  FeedbackInsert,
  ProjectInsert,
  ProjectRow,
  Toan1Repository,
} from './types.js';

const DEFAULT_EXPERIENCES: ExperienceRow[] = [
  {
    id: 'function-explorer',
    slug: 'function-explorer',
    title: 'Function Explorer',
    summary: 'Khám phá đồ thị hàm số với tham số a, b, c.',
    type: 'explore',
    level: 'school',
    manifest_json: '{"id":"function-explorer","slug":"function-explorer","type":"explore"}',
    status: 'published',
  },
  {
    id: 'logic-puzzle',
    slug: 'logic-puzzle',
    title: 'Logic Puzzle',
    summary: '5 câu đố suy luận logic tăng dần độ khó.',
    type: 'game',
    level: 'beginner',
    manifest_json: '{"id":"logic-puzzle","slug":"logic-puzzle","type":"game"}',
    status: 'published',
  },
];

const DEFAULT_CHALLENGES: ChallengeRow[] = [
  {
    id: 'daily-derivative-sin',
    slug: 'daily-derivative-sin',
    title: 'Đạo hàm & Tiếp tuyến tại x = 0',
    prompt_md: 'Với hàm số f(x) = 2·sin(x), hệ số góc của tiếp tuyến tại x = 0 là bao nhiêu?',
    answer_config_json: JSON.stringify({
      topic: 'Đạo hàm & Tiếp tuyến',
      options: ['0', '1', '2', '-2'],
      correctIndex: 2,
      hint: 'Đạo hàm của sin(x) là cos(x), và cos(0) = 1.',
      explanation: "Vì f'(x) = 2·cos(x), tại x = 0 ta có f'(0) = 2.",
    }),
    difficulty: 2,
    publish_at: '2026-12-01T00:00:00Z',
    status: 'published',
  },
];

export interface MemoryRepository extends Toan1Repository {
  readonly attempts: AttemptInsert[];
  readonly feedbacks: FeedbackInsert[];
}

export function createMemoryRepository(
  seedExperiences: readonly ExperienceRow[] = DEFAULT_EXPERIENCES,
  seedChallenges: readonly ChallengeRow[] = DEFAULT_CHALLENGES,
): MemoryRepository {
  const experiences = [...seedExperiences];
  const challenges = [...seedChallenges];
  const attempts: AttemptInsert[] = [];
  const feedbacks: FeedbackInsert[] = [];
  const projects = new Map<string, ProjectRow>();

  return {
    attempts,
    feedbacks,

    async listPublishedExperiences(typeFilter?: string) {
      return experiences.filter(
        (exp) => exp.status === 'published' && (!typeFilter || exp.type === typeFilter),
      );
    },

    async experienceExists(id: string) {
      return experiences.some((exp) => exp.id === id);
    },

    async getTodayChallenge() {
      return challenges.find((c) => c.status === 'published') ?? null;
    },

    async getChallengeById(id: string) {
      return challenges.find((c) => c.id === id && c.status === 'published') ?? null;
    },

    async insertAttempt(attempt: AttemptInsert) {
      attempts.push(attempt);
    },

    async insertFeedback(feedback: FeedbackInsert) {
      feedbacks.push(feedback);
    },

    async insertProject(project: ProjectInsert) {
      const row: ProjectRow = {
        id: project.id,
        slug: project.slug,
        title: project.title,
        project_type: project.projectType,
        config_json: project.configJson,
        visibility: project.visibility,
        schema_version: project.schemaVersion,
        created_at: new Date().toISOString(),
      };
      projects.set(project.id, row);
      return row;
    },

    async getShareableProjectById(id: string) {
      const row = projects.get(id);
      if (!row || row.visibility === 'private') return null;
      return row;
    },
  };
}
