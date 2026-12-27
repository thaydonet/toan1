import { useEffect, useRef, useState } from 'react';
import type { LearningProgressSyncResponse, SyncedLearningEvent } from '@toan1/shared';
import { apiRequest } from '../api-client';
import { useAuth } from '../auth';
import {
  DISCOVERY_PROGRESS_EVENT,
  readDiscoveryProgress,
  replaceDiscoveryProgress,
  type DiscoveryProgress,
} from './passport';
import type { DiscoveryFormat } from './schema';

export const DISCOVERY_TARGET_PREFIX = 'kham-pha:';
const ALL_FORMATS: readonly DiscoveryFormat[] = ['visual', 'video', 'lab', 'game'];
const VALID_FORMATS = new Set<string>(ALL_FORMATS);

function sanitizeIdPart(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9._:-]/g, '-').slice(0, 80);
}

function inferGradeForItem(progress: DiscoveryProgress, rawId: string): number {
  const match = /^g(\d+)-/.exec(rawId);
  if (match?.[1]) {
    const parsed = Number.parseInt(match[1], 10);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 12) return parsed;
  }
  for (const [gradeKey, formats] of Object.entries(progress.gradeFormats)) {
    if (formats.length > 0) {
      const g = Number.parseInt(gradeKey, 10);
      if (Number.isInteger(g) && g >= 1 && g <= 12) return g;
    }
  }
  return 1;
}

function parseCompletedEntry(entry: string): { format: DiscoveryFormat; itemId: string } | null {
  for (const fmt of ALL_FORMATS) {
    const prefix = `${fmt}:`;
    if (entry.startsWith(prefix)) {
      return { format: fmt, itemId: entry.slice(prefix.length) };
    }
  }
  if (entry.startsWith('selfquiz:')) {
    return { format: 'visual', itemId: entry };
  }
  return null;
}

export function discoveryProgressToSyncedEvents(
  progress: DiscoveryProgress,
): SyncedLearningEvent[] {
  const nowIso = new Date().toISOString();
  const events: SyncedLearningEvent[] = [];
  const seenIds = new Set<string>();

  for (const entry of progress.completed) {
    const parsed = parseCompletedEntry(entry);
    if (!parsed) continue;
    const grade = inferGradeForItem(progress, parsed.itemId);
    const cleanId = sanitizeIdPart(parsed.itemId);
    const id = `kp:g${grade}:${parsed.format}:${cleanId}`.slice(0, 128);
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    events.push({
      id,
      grade,
      target: `${DISCOVERY_TARGET_PREFIX}${parsed.format}:${cleanId}`.slice(0, 160),
      kind: 'practice',
      scorePct: 100,
      createdAt: nowIso,
    });
  }

  for (const [gradeKey, formats] of Object.entries(progress.gradeFormats)) {
    const grade = Number.parseInt(gradeKey, 10);
    if (!Number.isInteger(grade) || grade < 1 || grade > 12) continue;
    for (const fmt of formats) {
      if (!VALID_FORMATS.has(fmt)) continue;
      const id = `kp:g${grade}:fmt:${fmt}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      events.push({
        id,
        grade,
        target: `${DISCOVERY_TARGET_PREFIX}${fmt}:grade-${grade}`,
        kind: 'practice',
        scorePct: 100,
        createdAt: nowIso,
      });
    }
  }

  return events.slice(-400);
}

export function mergeRemoteDiscoveryEvents(
  local: DiscoveryProgress,
  remoteEvents: readonly SyncedLearningEvent[],
): DiscoveryProgress {
  const completedSet = new Set(local.completed);
  const gradeFormats: Record<string, DiscoveryFormat[]> = {};
  for (const [k, v] of Object.entries(local.gradeFormats)) {
    gradeFormats[k] = [...v];
  }
  const badgeSet = new Set(local.badges);

  for (const ev of remoteEvents) {
    if (!ev.target.startsWith(DISCOVERY_TARGET_PREFIX)) continue;
    const rest = ev.target.slice(DISCOVERY_TARGET_PREFIX.length);
    const sepIdx = rest.indexOf(':');
    if (sepIdx <= 0) continue;
    const fmt = rest.slice(0, sepIdx);
    const itemId = rest.slice(sepIdx + 1);
    if (!VALID_FORMATS.has(fmt) || !itemId) continue;

    const format = fmt as DiscoveryFormat;
    if (!itemId.startsWith('grade-')) {
      completedSet.add(itemId.startsWith('selfquiz:') ? itemId : `${format}:${itemId}`);
    }

    if (Number.isInteger(ev.grade) && ev.grade >= 1 && ev.grade <= 12) {
      const gradeKey = String(ev.grade);
      const list = gradeFormats[gradeKey] ?? [];
      if (!list.includes(format)) {
        list.push(format);
        gradeFormats[gradeKey] = list;
      }
      if (ALL_FORMATS.every((f) => list.includes(f))) {
        badgeSet.add(`kham-pha-lop-${ev.grade}`);
      }
    }
  }

  return {
    completed: [...completedSet],
    visualHotspots: { ...local.visualHotspots },
    gradeFormats,
    badges: [...badgeSet],
  };
}

function progressSignature(p: DiscoveryProgress): string {
  return JSON.stringify({
    c: [...p.completed].sort(),
    g: Object.keys(p.gradeFormats)
      .sort()
      .map((k) => [k, [...(p.gradeFormats[k] ?? [])].sort()]),
    b: [...p.badges].sort(),
  });
}

export async function syncDiscoveryPassportWithCloud(
  storage?: Storage,
): Promise<{ synced: boolean; changed: boolean; progress: DiscoveryProgress }> {
  const local = readDiscoveryProgress(storage);
  try {
    const payloadEvents = discoveryProgressToSyncedEvents(local);
    const res = await apiRequest<LearningProgressSyncResponse>('/api/v1/learning/progress/sync', {
      method: 'POST',
      body: { events: payloadEvents },
    });
    const merged = mergeRemoteDiscoveryEvents(local, res.events ?? []);
    const changed = progressSignature(merged) !== progressSignature(local);
    if (changed) {
      replaceDiscoveryProgress(merged, storage);
    }
    return { synced: true, changed, progress: merged };
  } catch {
    return { synced: false, changed: false, progress: local };
  }
}

export function useDiscoveryCloudSync(): { cloudSynced: boolean; syncing: boolean } {
  const { user, loading: authLoading } = useAuth();
  const [cloudSynced, setCloudSynced] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const suppressNextSyncRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (authLoading || !user) {
      setCloudSynced(false);
      return undefined;
    }

    let cancelled = false;
    const runSync = async () => {
      if (cancelled) return;
      setSyncing(true);
      suppressNextSyncRef.current = true;
      const result = await syncDiscoveryPassportWithCloud();
      window.setTimeout(() => {
        suppressNextSyncRef.current = false;
      }, 50);
      if (!cancelled) {
        setCloudSynced(result.synced);
        setSyncing(false);
      }
    };

    void runSync();

    const onLocalChange = () => {
      if (suppressNextSyncRef.current) return;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        void runSync();
      }, 1500);
    };

    window.addEventListener(DISCOVERY_PROGRESS_EVENT, onLocalChange);
    return () => {
      cancelled = true;
      window.removeEventListener(DISCOVERY_PROGRESS_EVENT, onLocalChange);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [authLoading, user]);

  return { cloudSynced, syncing };
}
