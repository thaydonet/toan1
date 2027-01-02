import type { Toan1Repository } from './types.js';
import { createExperienceRepository } from './d1/experience.js';
import { createAuthRepository } from './d1/auth.js';
import { createExamRepository } from './d1/exam.js';
import { createBankRepository } from './d1/bank.js';
import { createAdminRepository } from './d1/admin.js';
import { createQuizBankRepository } from './d1/quizBank.js';
import { createClassroomRepository } from './d1/classroom.js';
import { createLearningRepository } from './d1/learning.js';
import { createArenaRepository } from './d1/arena.js';
import { createCommunityRepository } from './d1/community.js';
import { createDiscoveryRepository } from './d1/discovery.js';
import { createSolveRepository } from './d1/solve.js';

export function createD1Repository(db: D1Database): Toan1Repository {
  const auth = createAuthRepository(db);
  return {
    ...createExperienceRepository(db),
    ...auth,
    ...createExamRepository(db),
    ...createBankRepository(db),
    ...createAdminRepository(db, auth),
    ...createQuizBankRepository(db),
    ...createClassroomRepository(db),
    ...createLearningRepository(db),
    ...createArenaRepository(db),
    ...createCommunityRepository(db),
    ...createDiscoveryRepository(db),
    ...createSolveRepository(db),
  };
}
