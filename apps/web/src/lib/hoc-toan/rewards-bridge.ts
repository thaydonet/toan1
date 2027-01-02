import { awardGameReward } from '../games/rewards';
import {
  catalogContainsTarget,
  gradeLearningEventInCatalog,
  type LearningCatalog,
  type LearningEvent,
} from './catalog-helpers';

export const LEARNING_REWARDS_LEDGER_KEY = 'toan1:hoc-toan-rewards-ledger:v1';

interface LearningRewardsLedger {
  reads: string[];
  practiceDays: string[];
  passedChecks: string[];
  completedChapters: string[];
  activities: string[];
}

export interface LearningRewardNotification {
  stars: number;
  coins: number;
  reason: string;
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function toVietnamDateKey(isoTimestamp: string): string | null {
  const ms = Date.parse(isoTimestamp);
  if (!Number.isFinite(ms)) return null;
  const vn = new Date(ms + VN_OFFSET_MS);
  const year = vn.getUTCFullYear();
  const month = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vn.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dayDiff(dateA: string, dateB: string): number {
  const a = Date.parse(`${dateA}T00:00:00Z`);
  const b = Date.parse(`${dateB}T00:00:00Z`);
  return Math.round((b - a) / DAY_MS);
}

export function computeLocalLearningSummary(
  events: readonly LearningEvent[],
  catalog?: LearningCatalog,
): {
  stars: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
} {
  const readTargets = new Set<string>();
  const practiceTargetDays = new Set<string>();
  const passedCheckTargets = new Set<string>();
  const activeDates = new Set<string>();

  for (const ev of events) {
    const vnDate = toVietnamDateKey(ev.createdAt);
    if (vnDate) activeDates.add(vnDate);
    if (ev.kind === 'read') {
      readTargets.add(ev.target);
    } else if (ev.kind === 'practice') {
      if (vnDate) practiceTargetDays.add(`${ev.target}::${vnDate}`);
    } else if (ev.kind === 'check') {
      if (catalog && catalogContainsTarget(catalog, ev.target)) {
        try {
          if (gradeLearningEventInCatalog(catalog, ev).percentage >= 80) {
            passedCheckTargets.add(ev.target);
          }
        } catch {
          // Ignore invalid check events
        }
      } else {
        passedCheckTargets.add(ev.target);
      }
    }
  }

  const stars = readTargets.size * 1 + practiceTargetDays.size * 2 + passedCheckTargets.size * 5;
  const sortedDates = [...activeDates].sort();
  let longestRun = 0;
  let trailingRun = 0;
  for (let i = 0; i < sortedDates.length; i += 1) {
    if (i === 0 || dayDiff(sortedDates[i - 1]!, sortedDates[i]!) !== 1) {
      trailingRun = 1;
    } else {
      trailingRun += 1;
    }
    if (trailingRun > longestRun) longestRun = trailingRun;
  }

  return {
    stars,
    currentStreak: trailingRun,
    bestStreak: longestRun,
    lastActiveDate: sortedDates.length > 0 ? sortedDates[sortedDates.length - 1]! : null,
  };
}

function emptyLedger(): LearningRewardsLedger {
  return {
    reads: [],
    practiceDays: [],
    passedChecks: [],
    completedChapters: [],
    activities: [],
  };
}

function readLedger(key: string, storage?: Storage): LearningRewardsLedger {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store) return emptyLedger();
  try {
    const raw = store.getItem(key);
    if (!raw) return emptyLedger();
    const parsed = JSON.parse(raw) as Partial<LearningRewardsLedger>;
    return {
      reads: Array.isArray(parsed.reads) ? parsed.reads : [],
      practiceDays: Array.isArray(parsed.practiceDays) ? parsed.practiceDays : [],
      passedChecks: Array.isArray(parsed.passedChecks) ? parsed.passedChecks : [],
      completedChapters: Array.isArray(parsed.completedChapters) ? parsed.completedChapters : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    };
  } catch {
    return emptyLedger();
  }
}

function writeLedger(key: string, ledger: LearningRewardsLedger, storage?: Storage): void {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(ledger));
  } catch {
    // Ignore storage quota errors
  }
}

export interface AwardLearningInput {
  owner?: string;
  kind: 'read' | 'practice' | 'check' | 'activity';
  target: string;
  grade: number;
  scorePct?: number | null;
  chapterSlug?: string;
  chapterCompleted?: boolean;
  createdAt?: string;
}

export function awardLearningAction(
  input: AwardLearningInput,
  storage?: Storage,
): LearningRewardNotification | null {
  const key = input.owner
    ? `${LEARNING_REWARDS_LEDGER_KEY}:${input.owner}`
    : LEARNING_REWARDS_LEDGER_KEY;
  const ledger = readLedger(key, storage);
  const dateKey = toVietnamDateKey(input.createdAt ?? new Date().toISOString()) ?? 'today';
  let addedStars = 0;
  let addedCoins = 0;
  const reasons: string[] = [];

  if (input.kind === 'read' && !ledger.reads.includes(input.target)) {
    ledger.reads.push(input.target);
    addedStars += 1;
    addedCoins += 5;
    reasons.push('Hoàn thành đọc/khám phá bài');
  } else if (input.kind === 'practice') {
    const key = `${input.target}::${dateKey}`;
    if (!ledger.practiceDays.includes(key)) {
      ledger.practiceDays.push(key);
      addedStars += 2;
      addedCoins += 10;
      reasons.push('Hoàn thành luyện tập');
    }
  } else if (input.kind === 'check' && (input.scorePct ?? 0) >= 80) {
    if (!ledger.passedChecks.includes(input.target)) {
      ledger.passedChecks.push(input.target);
      addedStars += 5;
      addedCoins += 25;
      reasons.push('Đạt kiểm tra >= 80%');
    }
  } else if (input.kind === 'activity' && !ledger.activities.includes(input.target)) {
    ledger.activities.push(input.target);
    addedStars += 2;
    addedCoins += 10;
    reasons.push('Hoàn thành hoạt động thực hành');
  }

  if (
    input.chapterCompleted &&
    input.chapterSlug &&
    !ledger.completedChapters.includes(input.chapterSlug)
  ) {
    ledger.completedChapters.push(input.chapterSlug);
    addedStars += 15;
    addedCoins += 50;
    reasons.push('Hoàn thành trọn vẹn chủ đề');
  }

  if (addedStars === 0 && addedCoins === 0) {
    return null;
  }

  writeLedger(key, ledger, storage);
  awardGameReward(
    {
      category: 'edu',
      gameId: `hoc-toan-lop-${input.grade}`,
      points: addedStars * 10,
      coins: addedCoins,
      stars: addedStars,
    },
    storage,
  );

  return {
    stars: addedStars,
    coins: addedCoins,
    reason: reasons.join(' · '),
  };
}
