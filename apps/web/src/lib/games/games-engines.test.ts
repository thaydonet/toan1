import { describe, expect, it } from 'vitest';
import { checkCaroWinner, createCaroBoard, getCaroAiMove } from './caro-engine.js';
import {
  applyChessMove,
  createInitialChessState,
  getAllLegalChessMoves,
  getChessAiMove,
  getChessStatus,
  getLegalChessMoves,
} from './chess-engine.js';
import {
  createGroupMatch,
  createSeededRng,
  generateEduQuestion,
  generateMatchPairs,
  rankGroupPlayers,
  recordGroupAnswer,
} from './edu-games-engine.js';
import {
  canMove2048,
  create2048State,
  slide2048,
  suggest2048Move,
  type Game2048State,
} from './game2048-engine.js';
import {
  awardGameReward,
  claimDailyChest,
  consumeBooster,
  getRankForPoints,
  purchaseShopItem,
  readGamesRewards,
} from './rewards.js';
import {
  findSudokuConflicts,
  generateSudoku,
  getSudokuHint,
  isSudokuSolved,
} from './sudoku-engine.js';
import {
  XIANGQI_UPSIDE_DOWN_VARIANT,
  analyzeXiangqiMove,
  applyXiangqiMove,
  areGeneralsFacing,
  createInitialXiangqiState,
  getLegalXiangqiMoves,
  getXiangqiAiMove,
  getXiangqiStatus,
  type XiangqiState,
} from './xiangqi-engine.js';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('games engines', () => {
  it('manages rewards, ranks, badges, daily chest, and shop boosters accurately', () => {
    const store = createMemoryStorage();
    const today = new Date('2026-12-07T08:00:00Z');

    const initial = readGamesRewards(store, today);
    expect(initial.points).toBe(0);
    expect(initial.coins).toBe(40);
    expect(getRankForPoints(0).id).toBe('tan-binh');

    // Play 1 entertainment game (win Caro)
    const r1 = awardGameReward(
      { category: 'entertainment', gameId: 'caro', points: 160, coins: 30, stars: 3, won: true },
      store,
      today,
    );
    expect(r1.state.points).toBe(160);
    expect(r1.state.coins).toBe(70);
    expect(r1.rankUp?.id).toBe('kham-pha');
    expect(r1.newlyUnlockedBadges.some((b) => b.id === 'first-play')).toBe(true);
    expect(r1.newlyUnlockedBadges.some((b) => b.id === 'board-master')).toBe(true);

    // Chest not ready until 1 edu game is also played
    expect(claimDailyChest(store, today).ok).toBe(false);

    // Play 1 edu group game
    const r2 = awardGameReward(
      {
        category: 'edu',
        gameId: 'group-battle',
        points: 350,
        coins: 40,
        stars: 4,
        isGroup: true,
        combo: 5,
      },
      store,
      today,
    );
    expect(r2.state.points).toBe(510);
    expect(r2.newlyUnlockedBadges.some((b) => b.id === 'team-captain')).toBe(true);
    expect(r2.newlyUnlockedBadges.some((b) => b.id === 'combo-fire')).toBe(true);
    expect(r2.newlyUnlockedBadges.some((b) => b.id === 'point-collector')).toBe(true);

    // Daily chest now ready and only claimable once per day
    const chest = claimDailyChest(store, today);
    expect(chest.ok).toBe(true);
    expect(chest.rewardCoins).toBe(50);
    expect(claimDailyChest(store, today).ok).toBe(false);

    // Purchase & consume booster
    const buy = purchaseShopItem('booster-extra-time', store, today);
    expect(buy.ok).toBe(true);
    expect(buy.state.boosters.extraTime).toBe(2);
    const used = consumeBooster('extraTime', store, today);
    expect(used.ok).toBe(true);
    expect(used.state.boosters.extraTime).toBe(1);

    // Purchase & consume new Game Show boosters + badge triggers
    const buySkip = purchaseShopItem('booster-skip-question', store, today);
    expect(buySkip.ok).toBe(true);
    expect(buySkip.state.boosters.skipQuestion).toBe(2);
    const usedSkip = consumeBooster('skipQuestion', store, today);
    expect(usedSkip.ok).toBe(true);
    expect(usedSkip.state.boosters.skipQuestion).toBe(1);

    const buyOwl = purchaseShopItem('booster-owl-hint', store, today);
    expect(buyOwl.ok).toBe(true);
    expect(buyOwl.state.boosters.owlHint).toBe(2);
    const usedOwl = consumeBooster('owlHint', store, today);
    expect(usedOwl.ok).toBe(true);
    expect(usedOwl.state.boosters.owlHint).toBe(1);

    const r3 = awardGameReward(
      {
        category: 'edu',
        gameId: 'classroom-show',
        points: 120,
        coins: 30,
        stars: 5,
        isGroup: true,
        combo: 6,
        badgeTriggers: ['millionaire-master', 'golden-bell'],
      },
      store,
      today,
    );
    expect(r3.state.unlockedBadges).toContain('classroom-champion');
    expect(r3.state.unlockedBadges).toContain('millionaire-master');
    expect(r3.state.unlockedBadges).toContain('golden-bell');
  });

  it('detects 5-in-a-row Caro wins on all axes and AI blocks 4-in-a-row', () => {
    const board = createCaroBoard(10);
    for (let i = 0; i < 5; i += 1) {
      board[2 + i]![2 + i] = 1;
    }
    const win = checkCaroWinner(board, 4, 4);
    expect(win?.winner).toBe(1);
    expect(win?.line).toHaveLength(5);

    // AI should block opponent's 4-in-a-row threat at (5,4) or (5,8)
    const threatBoard = createCaroBoard(10);
    threatBoard[5]![4] = 1;
    threatBoard[5]![5] = 1;
    threatBoard[5]![6] = 1;
    threatBoard[5]![7] = 1;
    threatBoard[4]![4] = 2;
    const aiMove = getCaroAiMove(threatBoard, 2, 'hard', createSeededRng('caro'));
    expect(aiMove).not.toBeNull();
    expect(aiMove!.r).toBe(5);
    expect([3, 8]).toContain(aiMove!.c);
  });

  it('enforces Chess legal moves, Fool’s Mate checkmate, and returns valid AI move', () => {
    const init = createInitialChessState();
    expect(getAllLegalChessMoves(init)).toHaveLength(20);

    // Fool's Mate: 1. f3 e5 2. g4 Qh4#
    let s = applyChessMove(init, { from: { r: 6, c: 5 }, to: { r: 5, c: 5 } });
    s = applyChessMove(s, { from: { r: 1, c: 4 }, to: { r: 3, c: 4 } });
    s = applyChessMove(s, { from: { r: 6, c: 6 }, to: { r: 4, c: 6 } });
    s = applyChessMove(s, { from: { r: 0, c: 3 }, to: { r: 4, c: 7 } });
    expect(getChessStatus(s)).toBe('checkmate');

    const aiMove = getChessAiMove(init, 'medium', createSeededRng('chess'));
    expect(aiMove).not.toBeNull();
    const legalFrom = getLegalChessMoves(init, aiMove!.from.r, aiMove!.from.c);
    expect(legalFrom.some((m) => m.to.r === aiMove!.to.r && m.to.c === aiMove!.to.c)).toBe(true);
  });

  it('enforces Xiangqi rules (horse leg, cannon screen, flying general) and AI move', () => {
    const init = createInitialXiangqiState();
    let totalPieces = 0;
    for (const row of init.board) {
      for (const cell of row) {
        if (cell) totalPieces += 1;
      }
    }
    expect(totalPieces).toBe(32);

    // Cannon at (7,1) can jump over (2,1)? No, there is no piece in between initially except (2,1) itself;
    // Actually (7,1) -> (0,1) jumps over (2,1) black cannon to capture black horse at (0,1)!
    const cannonMoves = getLegalXiangqiMoves(init, 7, 1);
    expect(cannonMoves.some((m) => m.to.r === 0 && m.to.c === 1)).toBe(true);

    // Flying general check: empty column 4 except two generals and one red rook blocking at (5,4)
    const flyingState: XiangqiState = {
      board: Array.from({ length: 10 }, () => Array.from({ length: 9 }, () => null)),
      turn: 'r',
      moveCount: 1,
    };
    flyingState.board[0]![4] = { color: 'b', type: 'K' };
    flyingState.board[9]![4] = { color: 'r', type: 'K' };
    flyingState.board[5]![4] = { color: 'r', type: 'R' };
    expect(areGeneralsFacing(flyingState.board)).toBe(false);

    // Moving the blocking rook horizontally off col 4 would expose flying general -> illegal!
    const rookMoves = getLegalXiangqiMoves(flyingState, 5, 4);
    expect(rookMoves.every((m) => m.to.c === 4)).toBe(true);

    const next = applyXiangqiMove(init, { from: { r: 7, c: 1 }, to: { r: 7, c: 4 } });
    const aiMove = getXiangqiAiMove(next, 'medium', createSeededRng('xiangqi'));
    expect(aiMove).not.toBeNull();
  });

  it('upgraded Xiangqi AI searches deeper and finds a free piece', () => {
    const board: XiangqiState['board'] = Array.from({ length: 10 }, () =>
      Array.from({ length: 9 }, () => null),
    );
    board[0]![3] = { color: 'b', type: 'K' };
    board[9]![4] = { color: 'r', type: 'K' };
    board[1]![0] = { color: 'b', type: 'R' };
    board[1]![8] = { color: 'r', type: 'R' };
    const tactical: XiangqiState = { board, turn: 'b', moveCount: 1 };

    const analysis = analyzeXiangqiMove(tactical, 'medium', createSeededRng('xq-tactic'));
    expect(analysis.move).not.toBeNull();
    expect(analysis.depth).toBeGreaterThanOrEqual(2);
    expect(analysis.nodes).toBeGreaterThan(0);
    expect(analysis.legalMoves).toBeGreaterThan(0);
    expect(analysis.move!.to).toEqual({ r: 1, c: 8 });

    const legal = getLegalXiangqiMoves(tactical, 1, 0);
    expect(
      legal.some((move) => move.to.r === analysis.move!.to.r && move.to.c === analysis.move!.to.c),
    ).toBe(true);
  });

  it('supports cờ úp Sĩ/Tượng crossing the river and their checks', () => {
    const empty = (): XiangqiState['board'] =>
      Array.from({ length: 10 }, () => Array.from({ length: 9 }, () => null));

    // Sĩ đứng ngoài cung: cờ tướng chuẩn không có nước, cờ úp đi chéo 1 ô.
    const advisorBoard = empty();
    advisorBoard[9]![3] = { color: 'r', type: 'K' };
    advisorBoard[0]![4] = { color: 'b', type: 'K' };
    advisorBoard[5]![4] = { color: 'r', type: 'A' };
    const advisorState: XiangqiState = { board: advisorBoard, turn: 'r', moveCount: 1 };
    expect(getLegalXiangqiMoves(advisorState, 5, 4)).toHaveLength(0);
    expect(getLegalXiangqiMoves(advisorState, 5, 4, XIANGQI_UPSIDE_DOWN_VARIANT)).toHaveLength(4);

    // Tượng đã ở bên kia sông: cờ úp được đi cả 4 hướng.
    const elephantBoard = empty();
    elephantBoard[9]![4] = { color: 'r', type: 'K' };
    elephantBoard[0]![3] = { color: 'b', type: 'K' };
    elephantBoard[4]![2] = { color: 'r', type: 'E' };
    const elephantState: XiangqiState = { board: elephantBoard, turn: 'r', moveCount: 1 };
    expect(getLegalXiangqiMoves(elephantState, 4, 2)).toHaveLength(2);
    expect(getLegalXiangqiMoves(elephantState, 4, 2, XIANGQI_UPSIDE_DOWN_VARIANT)).toHaveLength(4);

    // Sĩ chiến chiếu Tướng: chỉ được nhận diện khi bật luật cờ úp.
    const checkBoard = empty();
    checkBoard[0]![4] = { color: 'b', type: 'K' };
    checkBoard[9]![3] = { color: 'r', type: 'K' };
    checkBoard[1]![3] = { color: 'r', type: 'A' };
    const checkState: XiangqiState = { board: checkBoard, turn: 'b', moveCount: 1 };
    expect(getXiangqiStatus(checkState)).toBe('playing');
    expect(getXiangqiStatus(checkState, XIANGQI_UPSIDE_DOWN_VARIANT)).toBe('check');
  });

  it('generates valid Sudoku puzzles, detects conflicts, and provides accurate hints', () => {
    const data = generateSudoku('medium', createSeededRng('sudoku-1'));
    expect(isSudokuSolved(data.solution)).toBe(true);
    expect(findSudokuConflicts(data.solution).size).toBe(0);

    let clues = 0;
    for (const row of data.puzzle) {
      for (const cell of row) {
        if (cell !== 0) clues += 1;
      }
    }
    expect(clues).toBe(31);

    const grid = data.puzzle.map((r) => [...r]);
    const hint = getSudokuHint(grid, data.solution);
    expect(hint).not.toBeNull();
    expect(hint!.value).toBe(data.solution[hint!.r]![hint!.c]);

    // Introduce duplicate in row 0
    const broken = data.solution.map((r) => [...r]);
    broken[0]![1] = broken[0]![0]!;
    expect(findSudokuConflicts(broken).size).toBeGreaterThanOrEqual(2);
    expect(isSudokuSolved(broken)).toBe(false);
  });

  it('slides and merges 2048 tiles properly and detects game over', () => {
    const initial = create2048State(createSeededRng('2048'));
    let nonZero = 0;
    for (const row of initial.board) {
      for (const val of row) if (val > 0) nonZero += 1;
    }
    expect(nonZero).toBe(2);

    const custom: Game2048State = {
      board: [
        [2, 2, 4, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      score: 0,
      won: false,
      gameOver: false,
    };
    const res = slide2048(custom, 'left', createSeededRng('2048-step'));
    expect(res.moved).toBe(true);
    expect(res.state.board[0]![0]).toBe(4);
    expect(res.state.board[0]![1]).toBe(4);
    expect(res.state.score).toBe(4);

    const lockedBoard = [
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ];
    expect(canMove2048(lockedBoard)).toBe(false);
  });

  it('reports which tiles merged (2 + 2 = 4) and suggests a safe next move for 2048', () => {
    const custom: Game2048State = {
      board: [
        [2, 2, 4, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      score: 0,
      won: false,
      gameOver: false,
    };
    const res = slide2048(custom, 'left', createSeededRng('2048-merge'));
    expect(res.merges).toEqual([{ from: 2, to: 4, index: 0 }]);
    expect(res.mergedCells).toEqual([{ r: 0, c: 0, value: 4 }]);
    expect(res.gained).toBe(4);
    expect(res.spawned).not.toBeNull();

    const hint = suggest2048Move(custom);
    expect(hint).not.toBeNull();
    expect(['left', 'right', 'up', 'down']).toContain(hint);

    const stuck: Game2048State = {
      board: [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ],
      score: 0,
      won: false,
      gameOver: true,
    };
    expect(suggest2048Move(stuck)).toBeNull();
  });

  it('supports seeded educational questions across all 12 grades, unique match pairs, and group battles', () => {
    const rA = createSeededRng('seed-123');
    const rB = createSeededRng('seed-123');
    expect(generateEduQuestion(5, rA).prompt).toBe(generateEduQuestion(5, rB).prompt);

    for (let grade = 1; grade <= 12; grade += 1) {
      const q = generateEduQuestion(grade, createSeededRng(`g-${grade}`));
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
    }

    const pairs = generateMatchPairs(4, 6, createSeededRng('pairs-4'));
    expect(pairs).toHaveLength(6);
    expect(new Set(pairs.map((p) => p.answer)).size).toBe(6);

    let match = createGroupMatch({
      grade: 3,
      roundsPerPlayer: 2,
      turnSeconds: 20,
      seed: 'group-1',
      players: [
        { id: 'a', name: 'Đội 1', avatar: '🦁' },
        { id: 'b', name: 'Đội 2', avatar: '🐯' },
      ],
    });

    // Turn 1 (Round 1, Đội 1): correct answer -> 1x points
    const t1 = recordGroupAnswer(match, match.currentQuestion.answer, 10);
    expect(t1.isCorrect).toBe(true);
    expect(t1.pointsEarned).toBe(30); // 20 + 10
    match = t1.nextState;

    // Turn 2 (Round 1, Đội 2): wrong answer
    const t2 = recordGroupAnswer(match, match.currentQuestion.answer + 99, 10);
    expect(t2.isCorrect).toBe(false);
    expect(t2.pointsEarned).toBe(0);
    match = t2.nextState;

    // Turn 3 (Round 2 - final round, Đội 1): correct -> x2 multiplier!
    const t3 = recordGroupAnswer(match, match.currentQuestion.answer, 10);
    expect(t3.isCorrect).toBe(true);
    expect(t3.pointsEarned).toBe(80); // (20 + 10 + 10 combo) * 2
    match = t3.nextState;

    // Turn 4 (Round 2, Đội 2)
    const t4 = recordGroupAnswer(match, match.currentQuestion.answer, 5);
    match = t4.nextState;

    expect(match.finished).toBe(true);
    const ranked = rankGroupPlayers(match.players);
    expect(ranked[0]?.id).toBe('a');
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[1]?.rank).toBe(2);
  });
});
