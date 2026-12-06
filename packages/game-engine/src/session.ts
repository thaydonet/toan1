import type { GameSessionState } from './types.js';

export interface RoundAnswerInput {
  correct: boolean;
  usedHint?: boolean;
  basePoints?: number;
}

export function createGameSession(totalRounds: number): GameSessionState {
  const safeRounds = Math.max(1, Math.floor(totalRounds));
  return {
    status: 'idle',
    currentRound: 0,
    totalRounds: safeRounds,
    score: 0,
    correctCount: 0,
    answeredCount: 0,
    hintsUsed: 0,
  };
}

export function startGameSession(totalRounds: number): GameSessionState {
  return {
    ...createGameSession(totalRounds),
    status: 'playing',
  };
}

export function recordRoundAnswer(
  session: GameSessionState,
  input: RoundAnswerInput,
): { next: GameSessionState; pointsEarned: number } {
  const base = input.basePoints ?? 100;
  const usedHint = Boolean(input.usedHint);
  const pointsEarned = input.correct ? (usedHint ? Math.round(base * 0.7) : base) : 0;

  return {
    pointsEarned,
    next: {
      ...session,
      score: session.score + pointsEarned,
      correctCount: session.correctCount + (input.correct ? 1 : 0),
      answeredCount: session.answeredCount + 1,
      hintsUsed: session.hintsUsed + (usedHint ? 1 : 0),
    },
  };
}

export function advanceRound(session: GameSessionState): GameSessionState {
  const nextRound = session.currentRound + 1;
  if (nextRound >= session.totalRounds) {
    return {
      ...session,
      status: 'completed',
    };
  }
  return {
    ...session,
    currentRound: nextRound,
    status: 'playing',
  };
}

export function resetGameSession(totalRounds: number): GameSessionState {
  return startGameSession(totalRounds);
}

export function computeAccuracy(session: GameSessionState): number {
  if (session.answeredCount <= 0) return 0;
  return Math.round((session.correctCount / session.answeredCount) * 100);
}
