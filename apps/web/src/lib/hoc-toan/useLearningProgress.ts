import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  LearningProgressSyncResponse,
  LearningStreakSummary,
  SyncedLearningEvent,
} from '@toan1/shared';
import { apiRequest } from '../api-client';
import { useAuth } from '../auth';
import {
  catalogForTarget,
  gradeLearningEvent,
  learningStorageKey,
  mergeLearningEvents,
  readLearningEvents,
  writeLearningEvents,
  type LearningEvent,
  type QuestionAnswer,
} from './service';

const DEFAULT_OWNER = 'guest';

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'error';

export function toSyncedEvent(event: LearningEvent): SyncedLearningEvent {
  const grade = catalogForTarget(event.target)?.grade ?? 1;
  let scorePct: number | null = null;
  if (event.kind !== 'read') {
    try {
      scorePct = gradeLearningEvent(event).percentage;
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

export function useLearningProgress() {
  const { user, loading: authLoading } = useAuth();
  // Start empty on initial render to match Astro SSR and hydrate in useEffect.
  const [events, setEvents] = useState<LearningEvent[]>([]);
  const eventsRef = useRef<LearningEvent[]>(events);
  eventsRef.current = events;
  const [status, setStatus] = useState('Tiến độ lưu trực tiếp trên thiết bị này.');
  const [streak, setStreak] = useState<LearningStreakSummary | null>(null);
  const [syncState, setSyncState] = useState<CloudSyncState>('idle');
  const syncedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const loaded = readLearningEvents(DEFAULT_OWNER);
    eventsRef.current = loaded;
    setEvents(loaded);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === learningStorageKey(DEFAULT_OWNER)) {
        const updated = readLearningEvents(DEFAULT_OWNER);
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
        const payloadEvents = source.slice(-500).map(toSyncedEvent);
        const res = await apiRequest<LearningProgressSyncResponse>(
          '/api/v1/learning/progress/sync',
          {
            method: 'POST',
            body: { events: payloadEvents },
          },
        );
        const remoteEvents = (res.events ?? []).map(fromSyncedEvent);
        const merged = mergeLearningEvents(
          readLearningEvents(DEFAULT_OWNER),
          eventsRef.current,
          remoteEvents,
        );
        writeLearningEvents(merged, DEFAULT_OWNER);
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
    const currentLocal = readLearningEvents(DEFAULT_OWNER);
    void syncWithCloud(currentLocal);
  }, [authLoading, user, syncWithCloud]);

  const record = useCallback(
    (event: LearningEvent) => {
      const merged = mergeLearningEvents(readLearningEvents(DEFAULT_OWNER), eventsRef.current, [
        event,
      ]);
      const saved = writeLearningEvents(merged, DEFAULT_OWNER);
      eventsRef.current = merged;
      setEvents(merged);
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

  return {
    events,
    status,
    record,
    streak,
    syncState,
    syncNow,
    isSignedIn: Boolean(user),
    user,
  };
}
