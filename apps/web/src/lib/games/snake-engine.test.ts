import { describe, expect, it } from 'vitest';
import { createSeededRng } from './edu-games-engine.js';
import {
  createSnakeState,
  queueSnakeDirection,
  snakeFoodPoints,
  spawnSnakeFood,
  stepSnake,
  type SnakeState,
} from './snake-engine.js';

function makeState(overrides: Partial<SnakeState> = {}): SnakeState {
  return {
    difficulty: 'normal',
    cols: 10,
    rows: 10,
    snake: [
      { r: 5, c: 5 },
      { r: 5, c: 4 },
      { r: 5, c: 3 },
    ],
    dir: 'right',
    nextDir: 'right',
    food: { r: 2, c: 2 },
    score: 0,
    eaten: 0,
    alive: true,
    won: false,
    ...overrides,
  };
}

describe('snake engine', () => {
  it('starts with the configured length and a food cell off the snake', () => {
    const state = createSnakeState('normal', 20, 20, createSeededRng('snake'));
    expect(state.snake).toHaveLength(3);
    expect(state.alive).toBe(true);
    expect(state.food).not.toBeNull();
    expect(state.snake.some((s) => s.r === state.food!.r && s.c === state.food!.c)).toBe(false);
  });

  it('moves one cell per tick and grows when eating food', () => {
    const state = makeState({ food: { r: 5, c: 6 } });
    const res = stepSnake(state, createSeededRng('snake-eat'));
    expect(res.ate).toBe(true);
    expect(res.died).toBe(false);
    expect(res.state.snake[0]).toEqual({ r: 5, c: 6 });
    expect(res.state.snake).toHaveLength(4);
    expect(res.state.score).toBe(snakeFoodPoints('normal'));
    expect(res.state.eaten).toBe(1);
  });

  it('dies on a wall and on its own body', () => {
    const wall = makeState({
      snake: [
        { r: 0, c: 0 },
        { r: 0, c: 1 },
      ],
      dir: 'up',
      nextDir: 'up',
    });
    const wallRes = stepSnake(wall);
    expect(wallRes.died).toBe(true);
    expect(wallRes.state.alive).toBe(false);

    const body = makeState({
      snake: [
        { r: 5, c: 5 },
        { r: 5, c: 6 },
        { r: 6, c: 6 },
        { r: 6, c: 5 },
        { r: 6, c: 4 },
      ],
      dir: 'down',
      nextDir: 'down',
    });
    const bodyRes = stepSnake(body);
    expect(bodyRes.died).toBe(true);
    expect(bodyRes.state.alive).toBe(false);
  });

  it('ignores reversing into the neck and keeps only one queued turn per tick', () => {
    const state = makeState({ dir: 'right', nextDir: 'right' });
    expect(queueSnakeDirection(state, 'left').nextDir).toBe('right');
    const turned = queueSnakeDirection(state, 'up');
    expect(turned.nextDir).toBe('up');
    // A second turn in the same tick is ignored so the snake cannot fold on itself.
    expect(queueSnakeDirection(turned, 'down').nextDir).toBe('up');
  });

  it('never spawns food on an occupied cell', () => {
    const snake = [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
    ];
    for (let i = 0; i < 20; i += 1) {
      const food = spawnSnakeFood(snake, 4, 4, createSeededRng(`food-${i}`));
      expect(food).not.toBeNull();
      expect(snake.some((s) => s.r === food!.r && s.c === food!.c)).toBe(false);
    }
  });
});
