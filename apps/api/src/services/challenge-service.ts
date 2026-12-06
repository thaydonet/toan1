import type { ChallengeRow } from '../repositories/types.js';

interface AnswerConfig {
  topic?: string;
  options?: string[];
  correctIndex?: number;
  hint?: string;
  explanation?: string;
}

export interface PublicChallenge {
  id: string;
  slug: string;
  title: string;
  promptMd: string;
  difficulty: number;
  topic: string;
  options: string[];
  hint: string | null;
}

export interface GradedAttempt {
  isCorrect: boolean;
  score: number;
  explanation: string | null;
}

function parseAnswerConfig(raw: string | null): AnswerConfig {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null) {
      return parsed as AnswerConfig;
    }
    return {};
  } catch {
    return {};
  }
}

export function toPublicChallenge(row: ChallengeRow): PublicChallenge {
  const cfg = parseAnswerConfig(row.answer_config_json);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    promptMd: row.prompt_md,
    difficulty: row.difficulty,
    topic: typeof cfg.topic === 'string' ? cfg.topic : 'Toán học',
    options: Array.isArray(cfg.options) ? cfg.options.map(String) : [],
    hint: typeof cfg.hint === 'string' ? cfg.hint : null,
  };
}

export function gradeChallengeAttempt(
  row: ChallengeRow,
  selectedIndex: number,
): GradedAttempt | null {
  const cfg = parseAnswerConfig(row.answer_config_json);
  if (!Array.isArray(cfg.options) || selectedIndex >= cfg.options.length) {
    return null;
  }
  const isCorrect = typeof cfg.correctIndex === 'number' && selectedIndex === cfg.correctIndex;
  return {
    isCorrect,
    score: isCorrect ? 100 : 0,
    explanation: typeof cfg.explanation === 'string' ? cfg.explanation : null,
  };
}
