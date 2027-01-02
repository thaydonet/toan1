import { readCheckpoint, syncPages } from './learning-sync';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LearningSyncPage, LearningStreakSummary, SyncedLearningEvent } from '@toan1/shared';
import { apiRequest, getStoredAuthToken } from '../api-client';
import { useAuth, getStoredUser } from '../auth';
import {
  catalogContainsTarget,
  findLessonInCatalog,
  gradeLearningEventInCatalog,
  learningStorageKey,
  learningOwner,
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

function readRawEvents(owner: string): LearningEvent[] {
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

function writeRawEvents(events: readonly LearningEvent[], owner: string): boolean {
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

export function toSyncedEvent(
  event: LearningEvent,
  catalog?: LearningCatalog,
): SyncedLearningEvent {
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
    ...(remote.answers ? { answers: remote.answers as Record<string, QuestionAnswer> } : {}),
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
  const userId = user?.id;
  const owner = learningOwner(userId);
  const [loadedOwner, setLoadedOwner] = useState<string | null>(null);
  const generation = useRef(0);
  const ready = loadedOwner === owner;

  useEffect(() => {
    setLoadedOwner(owner);
    setStreak(null);
    setLastReward(null);
    setSyncState('idle');
    setStatus('Tiến độ lưu trực tiếp trên thiết bị này.');
    const loaded = mergeLearningEventsSafe([readRawEvents(owner)], (ev) =>
      validateAgainstCatalog(ev, catalogRef.current),
    );
    eventsRef.current = loaded;
    setEvents(loaded);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === learningStorageKey(owner)) {
        const updated = mergeLearningEventsSafe([readRawEvents(owner)], (ev) =>
          validateAgainstCatalog(ev, catalogRef.current),
        );
        eventsRef.current = updated;
        setEvents(updated);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      generation.current++;
      window.removeEventListener('storage', handleStorage);
    };
  }, [owner]);

  const queue = useRef(Promise.resolve());
  const syncWithCloud = useCallback(() => {
    const token = getStoredAuthToken();
    if (!userId || !token || getStoredUser()?.id !== userId) return;
    const current = generation.current;
    const stale = () =>
      current !== generation.current ||
      token !== getStoredAuthToken() ||
      getStoredUser()?.id !== userId;
    const key = learningStorageKey(owner) + ':checkpoint';
    queue.current = queue.current.then(async () => {
      if (stale()) return;
      setSyncState('syncing');
      try {
        await syncPages({
          local: mergeLearningEventsSafe([readRawEvents(owner), eventsRef.current]),
          checkpoint: readCheckpoint(key),
          encode: (event) => toSyncedEvent(event, catalogRef.current),
          request: (cursor, events) =>
            apiRequest<LearningSyncPage>('/api/v1/learning/progress/sync', {
              method: 'POST',
              token,
              body: { ownerId: userId, events, cursor },
            }),
          stale,
          save: (page, checkpoint) => {
            const merged = mergeLearningEventsSafe(
              [readRawEvents(owner), eventsRef.current, page.events.map(fromSyncedEvent)],
              (event) => validateAgainstCatalog(event, catalogRef.current),
            );
            eventsRef.current = merged;
            setEvents(merged);
            setStreak(page.streak);
            if (!writeRawEvents(merged, owner)) throw new Error('Storage unavailable');
            const keptIds = new Set(merged.map((event) => event.id));
            window.localStorage.setItem(
              key,
              JSON.stringify({
                ...checkpoint,
                known: checkpoint.known.filter((id) => keptIds.has(id)),
              }),
            );
          },
        });
        if (stale()) return;
        setSyncState('synced');
        setStatus('Đã đồng bộ tiến độ lên đám mây D1.');
      } catch {
        if (stale()) return;
        setSyncState('error');
        setStatus('Đồng bộ chưa hoàn tất. Vui lòng thử lại.');
      }
    });
  }, [userId, owner]);

  useEffect(() => {
    if (authLoading || !userId || !ready) return;
    syncWithCloud();
    window.addEventListener('online', syncWithCloud);
    return () => window.removeEventListener('online', syncWithCloud);
  }, [authLoading, userId, ready, syncWithCloud]);

  const record = useCallback(
    (event: LearningEvent) => {
      if (!ready || learningOwner(getStoredUser()?.id) !== owner) return;
      const activeCatalog = catalogRef.current;
      const merged = mergeLearningEventsSafe(
        [readRawEvents(owner), eventsRef.current, [event]],
        (ev) => validateAgainstCatalog(ev, activeCatalog),
      );
      const saved = writeRawEvents(merged, owner);
      eventsRef.current = merged;
      setEvents(merged);

      let scorePct: number | null = null;
      if (
        event.kind !== 'read' &&
        activeCatalog &&
        catalogContainsTarget(activeCatalog, event.target)
      ) {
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
            `chuong-${ch.slug}` === event.target || ch.lessons.some((l) => l.slug === event.target),
        );
        if (chapter) {
          chapterSlug = chapter.slug;
          chapterCompleted = chapter.lessons.every(
            (l) => summarizeLearningInCatalog(activeCatalog, merged, l.slug).completed,
          );
        }
      }

      const reward = awardLearningAction({
        owner,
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
        syncWithCloud();
      }
    },
    [user, syncWithCloud, owner, ready],
  );

  const syncNow = useCallback(() => {
    if (ready) syncWithCloud();
  }, [syncWithCloud, ready]);

  const localSummary = useMemo(
    () => computeLocalLearningSummary(ready ? events : [], catalog),
    [events, catalog, ready],
  );

  return {
    owner,
    events: ready ? events : [],
    status,
    record,
    streak: ready ? streak : null,
    localSummary,
    lastReward: ready ? lastReward : null,
    clearRewardNotification: useCallback(() => setLastReward(null), []),
    syncState,
    syncNow,
    isSignedIn: ready && Boolean(user),
    user,
  };
}
