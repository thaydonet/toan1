import { DAILY_CHALLENGES, formatUtcDateKey, type DailyChallengeItem } from '../../../lib/catalog';

export function getDailyQuestRounds(
  date: Date = new Date(),
  count = 3,
): { dateKey: string; rounds: readonly DailyChallengeItem[] } {
  const dateKey = formatUtcDateKey(date);
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }

  const total = DAILY_CHALLENGES.length;
  const safeCount = Math.min(count, total);
  const rounds: DailyChallengeItem[] = [];
  for (let offset = 0; offset < safeCount; offset += 1) {
    rounds.push(DAILY_CHALLENGES[(hash + offset) % total]!);
  }
  return { dateKey, rounds };
}
