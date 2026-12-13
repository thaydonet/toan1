import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  LearningProgressSyncResponse,
  LearningStreakSummary,
  SyncedLearningEvent,
} from '@toan1/shared';
import { apiRequest } from '../api-client';
import { useAuth } from '../auth';
import {
  catalogContainsTarget,
  findLessonInCatalog,
  gradeLearningEventInCatalog,
  learningStorageKey,
  mergeLearningEventsSafe,
  summarizeLearningInCatalog,
  type LearningCatalog,
  type LearningEvent,
  type QuestionAnswer,
} from './catalog-helpers';
import {
  awardLearningAction,
  computeLocalLearningSummary,
  type LearningRewardNotification,
} from './rewards-bridge';

const DEFAULT_OWNER = 'guest';

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'error';

function resolveGradeFromTarget(target: string, catalog?: LearningCatalog): number {
  if (catalog && catalogContainsTarget(catalog, target)) return catalog.grade;
  const match = /^lop-(\d+)-/.exec(target) ?? /^chuong-lop-(\d+)-/.exec(target);
  if (match?.[1]) {
    const parsed = Number.parseInt(match[1], 10);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 12) return parsed;
  }
  return catalog?.grade ?? 1;
}

function readRawEvents(owner = DEFAULT_OWNER): LearningEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(learningStorageKey(owner));
    const parsed: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    return mergeLearningEventsSafe([parsed as LearningEvent[]]);
  } catch {
    return [];
  }
}

function writeRawEvents(events: readonly LearningEvent[], owner = DEFAULT_OWNER): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(learningStorageKey(owner), JSON.stringify(events));
    return true;
  } catch {
    return false;
  }
}

function validateAgainstCatalog(event: LearningEvent, catalog?: LearningCatalog): boolean {
  if (!catalog || !catalogContainsTarget(catalog, event.target)) {
    // Preserve events belonging to other grades instead of dropping them!
    return true;
  }
  if (event.kind === 'read') {
    return Boolean(findLessonInCatalog(catalog, event.target));
  }
  try {
    gradeLearningEventInCatalog(catalog, event);
    return true;
  } catch {
    return false;
  }
}

export function toSyncedEvent(event: LearningEvent, catalog?: LearningCatalog): SyncedLearningEvent {
  const grade = resolveGradeFromTarget(event.target, catalog);
  let scorePct: number | null = null;
  if (event.kind !== 'read' && catalog && catalogContainsTarget(catalog, event.target)) {
    try {
      scorePct = gradeLearningEventInCatalog(catalog, event).percentage;
    } catch {
      scorePct = null;
    }
  }
  return {
    id: event.id,
    grade,
    target: event.target,
    kind: event.kind,
    scorePct,
    createdAt: event.createdAt,
    ...(event.questionIds ? { questionIds: event.questionIds } : {}),
    ...(event.answers ? { answers: event.answers as Record<string, unknown> } : {}),
  };
}

export function fromSyncedEvent(remote: SyncedLearningEvent): LearningEvent {
  return {
    id: remote.id,
    target: remote.target,
    kind: remote.kind,
    createdAt: remote.createdAt,
    ...(remote.questionIds ? { questionIds: remote.questionIds } : {}),
    ...(remote.answers
      ? { answers: remote.answers as Record<string, QuestionAnswer> }
      : {}),
  };
}

export function useLearningProgress(catalog?: LearningCatalog) {
  const { user, loading: authLoading } = useAuth();
  // Start empty on initial render to match Astro SSR and hydrate in useEffect.
  const [events, setEvents] = useState<LearningEvent[]>([]);
  const eventsRef = useRef<LearningEvent[]>(events);
  eventsRef.current = events;
  const catalogRef = useRef<LearningCatalog | undefined>(catalog);
  catalogRef.current = catalog;
  const [status, setStatus] = useState('Tiến độ lưu trực tiếp trên thiết bị này.');
  const [streak, setStreak] = useState<LearningStreakSummary | null>(null);
  const [syncState, setSyncState] = useState<CloudSyncState>('idle');
  const [lastReward, setLastReward] = useState<LearningRewardNotification | null>(null);
  const syncedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const loaded = mergeLearningEventsSafe([readRawEvents(DEFAULT_OWNER)], (ev) =>
      validateAgainstCatalog(ev, catalogRef.current),
    );
    eventsRef.current = loaded;
    setEvents(loaded);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === learningStorageKey(DEFAULT_OWNER)) {
        const updated = mergeLearningEventsSafe([readRawEvents(DEFAULT_OWNER)], (ev) =>
          validateAgainstCatalog(ev, catalogRef.current),
        );
        eventsRef.current = updated;
        setEvents(updated);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const syncWithCloud = useCallback(
    async (localSubset?: LearningEvent[]) => {
      if (!user) return;
      setSyncState('syncing');
      try {
        const source = localSubset ?? eventsRef.current;
        const payloadEvents = source
          .slice(-500)
          .map((ev) => toSyncedEvent(ev, catalogRef.current));
        const res = await apiRequest<LearningProgressSyncResponse>(
          '/api/v1/learning/progress/sync',
          {
            method: 'POST',
            body: { events: payloadEvents },
          },
        );
        const remoteEvents = (res.events ?? []).map(fromSyncedEvent);
        const merged = mergeLearningEventsSafe(
          [readRawEvents(DEFAULT_OWNER), eventsRef.current, remoteEvents],
          (ev) => validateAgainstCatalog(ev, catalogRef.current),
        );
        writeRawEvents(merged, DEFAULT_OWNER);
        eventsRef.current = merged;
        setEvents(merged);
        setStreak(res.streak);
        setSyncState('synced');
        setStatus('Đã đồng bộ tiến độ lên đám mây D1.');
      } catch {
        setSyncState('error');
        setStatus('Đã lưu trên thiết bị (chưa đồng bộ được đám mây D1).');
      }
    },
    [user],
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      syncedUserIdRef.current = null;
      setStreak(null);
      setSyncState('idle');
      return;
    }
    if (syncedUserIdRef.current === user.id) return;
    syncedUserIdRef.current = user.id;
    const currentLocal = readRawEvents(DEFAULT_OWNER);
    void syncWithCloud(currentLocal);
  }, [authLoading, user, syncWithCloud]);

  const record = useCallback(
    (event: LearningEvent) => {
      const activeCatalog = catalogRef.current;
      const merged = mergeLearningEventsSafe(
        [readRawEvents(DEFAULT_OWNER), eventsRef.current, [event]],
        (ev) => validateAgainstCatalog(ev, activeCatalog),
      );
      const saved = writeRawEvents(merged, DEFAULT_OWNER);
      eventsRef.current = merged;
      setEvents(merged);

      let scorePct: number | null = null;
      if (event.kind !== 'read' && activeCatalog && catalogContainsTarget(activeCatalog, event.target)) {
        try {
          scorePct = gradeLearningEventInCatalog(activeCatalog, event).percentage;
        } catch {
          scorePct = null;
        }
      }

      let chapterSlug: string | undefined;
      let chapterCompleted = false;
      if (activeCatalog) {
        const chapter = activeCatalog.chapters.find(
          (ch) =>
            `chuong-${ch.slug}` === event.target ||
            ch.lessons.some((l) => l.slug === event.target),
        );
        if (chapter) {
          chapterSlug = chapter.slug;
          chapterCompleted = chapter.lessons.every(
            (l) => summarizeLearningInCatalog(activeCatalog, merged, l.slug).completed,
          );
        }
      }

      const reward = awardLearningAction({
        kind: event.kind,
        target: event.target,
        grade: resolveGradeFromTarget(event.target, activeCatalog),
        scorePct,
        chapterSlug,
        chapterCompleted,
        createdAt: event.createdAt,
      });
      if (reward) {
        setLastReward(reward);
      }

      setStatus(
        saved
          ? 'Đã lưu tiến độ trên thiết bị.'
          : 'Trình duyệt không lưu được tiến độ. Giữ trang mở để xem kết quả.',
      );
      if (user) {
        void syncWithCloud([event]);
      }
    },
    [user, syncWithCloud],
  );

  const syncNow = useCallback(() => {
    void syncWithCloud(eventsRef.current);
  }, [syncWithCloud]);

  const localSummary = useMemo(
    () => computeLocalLearningSummary(events, catalog),
    [events, catalog],
  );

  return {
    events,
    status,
    record,
    streak,
    localSummary,
    lastReward,
    clearRewardNotification: useCallback(() => setLastReward(null), []),
    syncState,
    syncNow,
    isSignedIn: Boolean(user),
    user,
  };
}
