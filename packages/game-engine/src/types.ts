export type GameStatus = 'idle' | 'playing' | 'paused' | 'completed';

export interface GameSessionState {
  status: GameStatus;
  currentRound: number;
  totalRounds: number;
  score: number;
  correctCount: number;
  answeredCount: number;
  hintsUsed: number;
}

export interface GameScoreRecord {
  gameId: string;
  bestScore: number;
  lastScore: number;
  bestAccuracy: number;
  runsCompleted: number;
  updatedAt: string;
}

export type GameEvent =
  | { type: 'session_started'; totalRounds: number }
  | { type: 'round_answered'; round: number; correct: boolean; pointsEarned: number }
  | { type: 'session_completed'; score: number; accuracy: number };

export type GameEventListener = (event: GameEvent) => void;
