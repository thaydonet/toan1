export {
  advanceRound,
  computeAccuracy,
  createGameSession,
  recordRoundAnswer,
  resetGameSession,
  startGameSession,
  type RoundAnswerInput,
} from './session.js';

export {
  clearGameProgress,
  readGameProgress,
  saveGameRun,
  type SaveGameRunInput,
} from './progress.js';

export {
  mountPhaserGame,
  type MountedPhaserGame,
  type PhaserMountOptions,
} from './phaser-bootstrap.js';

export type {
  GameEvent,
  GameEventListener,
  GameScoreRecord,
  GameSessionState,
  GameStatus,
} from './types.js';
