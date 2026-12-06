import { describe, expect, it } from 'vitest';
import { getDailyQuestRounds } from './daily-challenge/daily-quest-data.js';
import {
  GEOMETRY_LEVELS,
  clampGridPoint,
  evaluateGeometryAttempt,
} from './geometry-challenge/geometry-challenge-data.js';
import { LOGIC_PUZZLES, scoreLogicAnswer } from './logic-puzzle/logic-puzzle-data.js';

describe('Play MVP game logic', () => {
  it('validates all logic puzzle rounds and scores answers accurately', () => {
    expect(LOGIC_PUZZLES).toHaveLength(5);
    for (const puzzle of LOGIC_PUZZLES) {
      expect(scoreLogicAnswer(puzzle, puzzle.correctIndex)).toBe(true);
      const wrongIdx = (puzzle.correctIndex + 1) % puzzle.options.length;
      expect(scoreLogicAnswer(puzzle, wrongIdx)).toBe(false);
    }
  });

  it('validates all 5 geometry challenge levels and clamps grid coordinates', () => {
    expect(GEOMETRY_LEVELS).toHaveLength(5);
    for (const lvl of GEOMETRY_LEVELS) {
      expect(evaluateGeometryAttempt(lvl, lvl.target)).toBe(true);
      expect(evaluateGeometryAttempt(lvl, { x: lvl.target.x + 1, y: lvl.target.y })).toBe(false);
    }

    expect(clampGridPoint({ x: 99, y: -99 })).toEqual({ x: 5, y: -4 });
  });

  it('builds deterministic 3-round daily quests by UTC calendar date', () => {
    const q1 = getDailyQuestRounds(new Date('2026-12-04T02:00:00Z'), 3);
    const q2 = getDailyQuestRounds(new Date('2026-12-04T22:00:00Z'), 3);
    expect(q1.dateKey).toBe('2026-12-04');
    expect(q1.rounds).toHaveLength(3);
    expect(q1.rounds.map((r) => r.id)).toEqual(q2.rounds.map((r) => r.id));
  });
});
