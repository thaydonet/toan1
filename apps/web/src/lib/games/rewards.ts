import { addKidsStars } from '../math-arena.js';

export const GAMES_REWARDS_KEY = 'toan1:games-rewards:v1';
export const GAMES_REWARDS_EVENT = 'toan1:games-rewards-updated';

export type BoosterId =
  | 'extraTime'
  | 'fiftyFifty'
  | 'doubleScore'
  | 'sudokuHint'
  | 'skipQuestion'
  | 'owlHint';

export interface GameRank {
  id: string;
  label: string;
  minPoints: number;
  icon: string;
}

export interface GameBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface ShopItem {
  id: string;
  kind: 'booster' | 'cosmetic';
  title: string;
  description: string;
  icon: string;
  costCoins: number;
  boosterId?: BoosterId;
  boosterAmount?: number;
  frameId?: string;
}

export interface GamesRewardState {
  points: number;
  coins: number;
  stars: number;
  entertainmentWins: number;
  entertainmentPlayed: number;
  eduPlayed: number;
  groupPlayed: number;
  bestEduCombo: number;
  unlockedBadges: string[];
  ownedCosmetics: string[];
  equippedFrame: string;
  boosters: Record<BoosterId, number>;
  dailyDateKey: string;
  dailyEntertainmentPlayed: number;
  dailyEduPlayed: number;
  dailyChestClaimed: boolean;
}

export interface RewardAwardInput {
  category: 'entertainment' | 'edu';
  gameId: string;
  points: number;
  coins: number;
  stars: number;
  won?: boolean;
  isGroup?: boolean;
  combo?: number;
  badgeTriggers?: readonly string[];
}

export interface RewardAwardResult {
  state: GamesRewardState;
  addedPoints: number;
  addedCoins: number;
  addedStars: number;
  newlyUnlockedBadges: GameBadge[];
  rankUp: GameRank | null;
}

export const GAME_RANKS: readonly GameRank[] = [
  { id: 'tan-binh', label: 'Tân binh', minPoints: 0, icon: '🌱' },
  { id: 'kham-pha', label: 'Nhà khám phá', minPoints: 150, icon: '🧭' },
  { id: 'chien-tuong', label: 'Chiến tướng', minPoints: 450, icon: '⚔️' },
  { id: 'cao-thu', label: 'Cao thủ', minPoints: 1000, icon: '🏅' },
  { id: 'dai-kien-tuong', label: 'Đại kiện tướng', minPoints: 2000, icon: '👑' },
  { id: 'huyen-thoai', label: 'Huyền thoại Toán', minPoints: 4000, icon: '💎' },
];

export const GAME_BADGES: readonly GameBadge[] = [
  {
    id: 'first-play',
    title: 'Bước khởi đầu',
    description: 'Hoàn thành ván chơi đầu tiên tại /games/.',
    icon: '🎮',
  },
  {
    id: 'board-master',
    title: 'Kỳ thủ Bàn cờ',
    description: 'Thắng ít nhất 1 ván Cờ Caro, Cờ Vua hoặc Cờ Tướng.',
    icon: '♟️',
  },
  {
    id: 'sudoku-solver',
    title: 'Bậc thầy Sudoku',
    description: 'Giải hoàn chỉnh 1 bảng Sudoku 9×9.',
    icon: '🔢',
  },
  {
    id: 'edu-explorer',
    title: 'Học sinh Chăm chỉ',
    description: 'Hoàn thành 3 lượt Trò chơi Học tập.',
    icon: '📚',
  },
  {
    id: 'team-captain',
    title: 'Đội trưởng Đấu nhóm',
    description: 'Tham gia 1 trận Đấu nhóm (2–6 người/đội).',
    icon: '👥',
  },
  {
    id: 'combo-fire',
    title: 'Chuỗi rực lửa',
    description: 'Đạt chuỗi 5 câu trả lời đúng liên tiếp.',
    icon: '🔥',
  },
  {
    id: 'point-collector',
    title: 'Thợ săn Điểm',
    description: 'Tích lũy từ 500 điểm trở lên.',
    icon: '🏅',
  },
  {
    id: 'daily-duo',
    title: 'Cân bằng Giải trí & Học',
    description: 'Nhận Rương thưởng mỗi ngày.',
    icon: '🎁',
  },
  {
    id: 'millionaire-master',
    title: 'Triệu phú Toán học',
    description: 'Vượt mốc 15/15 câu Ai là Triệu phú Toán.',
    icon: '💎',
  },
  {
    id: 'golden-bell',
    title: 'Rung Chuông Vàng',
    description: 'Vượt qua 20 câu chế độ Rung Chuông Vàng.',
    icon: '🔔',
  },
  {
    id: 'speed-king',
    title: 'Vua Tốc Độ',
    description: 'Đạt từ 15 câu đúng trở lên trong Tăng tốc 60 giây.',
    icon: '⚡',
  },
  {
    id: 'olympia-laurel',
    title: 'Vòng Nguyệt Quế',
    description: 'Đạt từ 180 điểm trở lên ở Đường lên Đỉnh Toán Học.',
    icon: '🏔️',
  },
  {
    id: 'classroom-champion',
    title: 'Quán quân Lớp học',
    description: 'Hoàn thành một trận Đấu nhóm 2–6 đội.',
    icon: '🎙️',
  },
  ...Array.from({ length: 12 }, (_, index) => {
    const grade = index + 1;
    return {
      id: `kham-pha-lop-${grade}`,
      title: `Nhà Thám Hiểm Lớp ${grade}`,
      description: `Khám phá đủ 4 định dạng (Hình, Video, Lab, Game) của Toán Lớp ${grade}.`,
      icon: '🧭',
    };
  }),
];

export const REWARD_SHOP_ITEMS: readonly ShopItem[] = [
  {
    id: 'booster-extra-time',
    kind: 'booster',
    title: 'Thẻ +15 giây',
    description: 'Cộng thêm 15 giây trong chế độ Đua tốc độ 60s.',
    icon: '⏱️',
    costCoins: 25,
    boosterId: 'extraTime',
    boosterAmount: 1,
  },
  {
    id: 'booster-fifty-fifty',
    kind: 'booster',
    title: 'Thẻ 50/50',
    description: 'Loại bỏ 2 đáp án sai trong Trò chơi Học tập.',
    icon: '✂️',
    costCoins: 20,
    boosterId: 'fiftyFifty',
    boosterAmount: 1,
  },
  {
    id: 'booster-double-score',
    kind: 'booster',
    title: 'Thẻ x2 Điểm',
    description: 'Nhân đôi điểm ở lượt trả lời tiếp theo.',
    icon: '⚡',
    costCoins: 35,
    boosterId: 'doubleScore',
    boosterAmount: 1,
  },
  {
    id: 'booster-sudoku-hint',
    kind: 'booster',
    title: 'Gợi ý Sudoku',
    description: 'Tự động điền đúng 1 ô trống trong Sudoku.',
    icon: '💡',
    costCoins: 20,
    boosterId: 'sudokuHint',
    boosterAmount: 1,
  },
  {
    id: 'booster-skip-question',
    kind: 'booster',
    title: 'Đổi câu hỏi',
    description: 'Đổi sang một câu hỏi khác cùng mức độ trong Game Show.',
    icon: '🔄',
    costCoins: 25,
    boosterId: 'skipQuestion',
    boosterAmount: 1,
  },
  {
    id: 'booster-owl-hint',
    kind: 'booster',
    title: 'Gợi ý Cú Toán 1',
    description: 'Nhận gợi ý công thức hoặc bước đầu tiên từ Cú Toán 1.',
    icon: '🦉',
    costCoins: 20,
    boosterId: 'owlHint',
    boosterAmount: 1,
  },
  {
    id: 'frame-emerald',
    kind: 'cosmetic',
    title: 'Khung Ngọc Lục Bảo',
    description: 'Huy hiệu khung xanh ngọc nổi bật trên thanh thưởng.',
    icon: '❇️',
    costCoins: 60,
    frameId: 'emerald',
  },
  {
    id: 'frame-gold',
    kind: 'cosmetic',
    title: 'Khung Vương Miện Vàng',
    description: 'Khung vàng rực rỡ dành cho cao thủ TOAN1.',
    icon: '👑',
    costCoins: 120,
    frameId: 'gold',
  },
];

function getTodayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function createDefaultRewardsState(now: Date = new Date()): GamesRewardState {
  return {
    points: 0,
    coins: 40,
    stars: 0,
    entertainmentWins: 0,
    entertainmentPlayed: 0,
    eduPlayed: 0,
    groupPlayed: 0,
    bestEduCombo: 0,
    unlockedBadges: [],
    ownedCosmetics: ['default'],
    equippedFrame: 'default',
    boosters: {
      extraTime: 1,
      fiftyFifty: 1,
      doubleScore: 1,
      sudokuHint: 2,
      skipQuestion: 1,
      owlHint: 1,
    },
    dailyDateKey: getTodayKey(now),
    dailyEntertainmentPlayed: 0,
    dailyEduPlayed: 0,
    dailyChestClaimed: false,
  };
}

function getSafeStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function dispatchRewardsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(GAMES_REWARDS_EVENT));
  }
}

function normalizeDailyCounters(state: GamesRewardState, now: Date): GamesRewardState {
  const today = getTodayKey(now);
  if (state.dailyDateKey === today) return state;
  return {
    ...state,
    dailyDateKey: today,
    dailyEntertainmentPlayed: 0,
    dailyEduPlayed: 0,
    dailyChestClaimed: false,
  };
}

export function readGamesRewards(storage?: Storage, now: Date = new Date()): GamesRewardState {
  const fallback = createDefaultRewardsState(now);
  const store = getSafeStorage(storage);
  if (!store) return fallback;

  try {
    const raw = store.getItem(GAMES_REWARDS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GamesRewardState>;
    const merged: GamesRewardState = {
      ...fallback,
      ...parsed,
      points: Number(parsed.points) || 0,
      coins: Number(parsed.coins) >= 0 ? Number(parsed.coins) : fallback.coins,
      stars: Number(parsed.stars) || 0,
      entertainmentWins: Number(parsed.entertainmentWins) || 0,
      entertainmentPlayed: Number(parsed.entertainmentPlayed) || 0,
      eduPlayed: Number(parsed.eduPlayed) || 0,
      groupPlayed: Number(parsed.groupPlayed) || 0,
      bestEduCombo: Number(parsed.bestEduCombo) || 0,
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      ownedCosmetics: Array.isArray(parsed.ownedCosmetics) ? parsed.ownedCosmetics : ['default'],
      equippedFrame: typeof parsed.equippedFrame === 'string' ? parsed.equippedFrame : 'default',
      boosters: {
        ...fallback.boosters,
        ...(parsed.boosters ?? {}),
      },
    };
    return normalizeDailyCounters(merged, now);
  } catch {
    return fallback;
  }
}

export function saveGamesRewards(state: GamesRewardState, storage?: Storage): void {
  const store = getSafeStorage(storage);
  if (!store) return;
  try {
    store.setItem(GAMES_REWARDS_KEY, JSON.stringify(state));
    dispatchRewardsUpdated();
  } catch {
    // Ignore storage quota errors
  }
}

export function getRankForPoints(points: number): GameRank {
  let active = GAME_RANKS[0]!;
  for (const rank of GAME_RANKS) {
    if (points >= rank.minPoints) {
      active = rank;
    }
  }
  return active;
}

export function getNextRank(points: number): GameRank | null {
  for (const rank of GAME_RANKS) {
    if (points < rank.minPoints) {
      return rank;
    }
  }
  return null;
}

const VALID_BADGE_IDS = new Set(GAME_BADGES.map((b) => b.id));

function evaluateUnlockedBadges(state: GamesRewardState, lastInput?: RewardAwardInput): string[] {
  const unlocked = new Set(state.unlockedBadges);
  if (state.entertainmentPlayed + state.eduPlayed >= 1) unlocked.add('first-play');
  if (
    state.entertainmentWins >= 1 &&
    lastInput &&
    ['caro', 'chess', 'xiangqi'].includes(lastInput.gameId) &&
    lastInput.won
  ) {
    unlocked.add('board-master');
  }
  if (lastInput?.gameId === 'sudoku' && lastInput.won) {
    unlocked.add('sudoku-solver');
  }
  if (state.eduPlayed >= 3) unlocked.add('edu-explorer');
  if (state.groupPlayed >= 1) unlocked.add('team-captain');
  if (state.groupPlayed >= 1 && lastInput?.gameId === 'classroom-show') {
    unlocked.add('classroom-champion');
  }
  if (state.bestEduCombo >= 5) unlocked.add('combo-fire');
  if (state.points >= 500) unlocked.add('point-collector');
  if (state.dailyChestClaimed) unlocked.add('daily-duo');
  if (lastInput?.badgeTriggers) {
    for (const badgeId of lastInput.badgeTriggers) {
      if (VALID_BADGE_IDS.has(badgeId)) {
        unlocked.add(badgeId);
      }
    }
  }
  return [...unlocked];
}

export function awardGameReward(
  input: RewardAwardInput,
  storage?: Storage,
  now: Date = new Date(),
): RewardAwardResult {
  const prev = readGamesRewards(storage, now);
  const prevRank = getRankForPoints(prev.points);

  const addedPoints = Math.max(0, Math.round(input.points));
  const addedCoins = Math.max(0, Math.round(input.coins));
  const addedStars = Math.max(0, Math.round(input.stars));

  const updated: GamesRewardState = {
    ...prev,
    points: prev.points + addedPoints,
    coins: prev.coins + addedCoins,
    stars: prev.stars + addedStars,
    entertainmentPlayed: prev.entertainmentPlayed + (input.category === 'entertainment' ? 1 : 0),
    entertainmentWins:
      prev.entertainmentWins + (input.category === 'entertainment' && input.won ? 1 : 0),
    eduPlayed: prev.eduPlayed + (input.category === 'edu' ? 1 : 0),
    groupPlayed: prev.groupPlayed + (input.isGroup ? 1 : 0),
    bestEduCombo: Math.max(prev.bestEduCombo, input.combo ?? 0),
    dailyEntertainmentPlayed:
      prev.dailyEntertainmentPlayed + (input.category === 'entertainment' ? 1 : 0),
    dailyEduPlayed: prev.dailyEduPlayed + (input.category === 'edu' ? 1 : 0),
  };

  const nextBadges = evaluateUnlockedBadges(updated, input);
  const newlyUnlockedIds = nextBadges.filter((id) => !prev.unlockedBadges.includes(id));
  updated.unlockedBadges = nextBadges;

  saveGamesRewards(updated, storage);
  if (addedStars > 0 && typeof window !== 'undefined' && !storage) {
    addKidsStars(addedStars, input.combo);
  }

  const nextRank = getRankForPoints(updated.points);
  const rankUp = nextRank.id !== prevRank.id ? nextRank : null;
  const newlyUnlockedBadges = GAME_BADGES.filter((b) => newlyUnlockedIds.includes(b.id));

  return {
    state: updated,
    addedPoints,
    addedCoins,
    addedStars,
    newlyUnlockedBadges,
    rankUp,
  };
}

export function isDailyChestReady(state: GamesRewardState): boolean {
  return (
    !state.dailyChestClaimed && state.dailyEntertainmentPlayed >= 1 && state.dailyEduPlayed >= 1
  );
}

export function claimDailyChest(
  storage?: Storage,
  now: Date = new Date(),
): {
  ok: boolean;
  state: GamesRewardState;
  rewardCoins: number;
  rewardPoints: number;
  rewardStars: number;
} {
  const prev = readGamesRewards(storage, now);
  if (!isDailyChestReady(prev)) {
    return { ok: false, state: prev, rewardCoins: 0, rewardPoints: 0, rewardStars: 0 };
  }
  const rewardCoins = 50;
  const rewardPoints = 80;
  const rewardStars = 5;
  const updated: GamesRewardState = {
    ...prev,
    coins: prev.coins + rewardCoins,
    points: prev.points + rewardPoints,
    stars: prev.stars + rewardStars,
    dailyChestClaimed: true,
  };
  updated.unlockedBadges = evaluateUnlockedBadges(updated);
  saveGamesRewards(updated, storage);
  if (typeof window !== 'undefined' && !storage) {
    addKidsStars(rewardStars);
  }
  return { ok: true, state: updated, rewardCoins, rewardPoints, rewardStars };
}

export function purchaseShopItem(
  itemId: string,
  storage?: Storage,
  now: Date = new Date(),
): { ok: boolean; reason?: string; state: GamesRewardState } {
  const prev = readGamesRewards(storage, now);
  const item = REWARD_SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) {
    return { ok: false, reason: 'Vật phẩm không tồn tại.', state: prev };
  }
  if (item.kind === 'cosmetic' && item.frameId && prev.ownedCosmetics.includes(item.frameId)) {
    return { ok: false, reason: 'Bạn đã sở hữu khung này.', state: prev };
  }
  if (prev.coins < item.costCoins) {
    return { ok: false, reason: 'Chưa đủ xu để đổi vật phẩm này.', state: prev };
  }

  const next: GamesRewardState = {
    ...prev,
    coins: prev.coins - item.costCoins,
    boosters: { ...prev.boosters },
    ownedCosmetics: [...prev.ownedCosmetics],
  };

  if (item.kind === 'booster' && item.boosterId) {
    next.boosters[item.boosterId] =
      (next.boosters[item.boosterId] ?? 0) + (item.boosterAmount ?? 1);
  } else if (item.kind === 'cosmetic' && item.frameId) {
    next.ownedCosmetics.push(item.frameId);
    next.equippedFrame = item.frameId;
  }

  saveGamesRewards(next, storage);
  return { ok: true, state: next };
}

export function equipCosmeticFrame(
  frameId: string,
  storage?: Storage,
  now: Date = new Date(),
): GamesRewardState {
  const prev = readGamesRewards(storage, now);
  if (!prev.ownedCosmetics.includes(frameId)) return prev;
  const next: GamesRewardState = { ...prev, equippedFrame: frameId };
  saveGamesRewards(next, storage);
  return next;
}

export function consumeBooster(
  booster: BoosterId,
  storage?: Storage,
  now: Date = new Date(),
): { ok: boolean; state: GamesRewardState } {
  const prev = readGamesRewards(storage, now);
  const currentCount = prev.boosters[booster] ?? 0;
  if (currentCount <= 0) {
    return { ok: false, state: prev };
  }
  const next: GamesRewardState = {
    ...prev,
    boosters: {
      ...prev.boosters,
      [booster]: currentCount - 1,
    },
  };
  saveGamesRewards(next, storage);
  return { ok: true, state: next };
}
