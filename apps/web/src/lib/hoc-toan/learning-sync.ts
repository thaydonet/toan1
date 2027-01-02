import type { LearningSyncPage, SyncedLearningEvent } from '@toan1/shared';
import type { LearningEvent } from './catalog-helpers';

interface Checkpoint {
  cursor: string | null;
  known: string[];
}

export function readCheckpoint(key: string): Checkpoint {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) ?? 'null');
    if (
      typeof saved?.cursor === 'string' &&
      Array.isArray(saved.known) &&
      saved.known.every((id: unknown) => typeof id === 'string')
    )
      return saved;
  } catch {
    /* Replaying the log is safe when a checkpoint is missing. */
  }
  return { cursor: null, known: [] };
}

export async function syncPages(options: {
  local: readonly LearningEvent[];
  checkpoint: Checkpoint;
  encode: (event: LearningEvent) => SyncedLearningEvent;
  request: (cursor: string | null, events: SyncedLearningEvent[]) => Promise<LearningSyncPage>;
  save: (page: LearningSyncPage, checkpoint: Checkpoint) => void;
  stale: () => boolean;
}) {
  const { local, checkpoint, encode, request, save, stale } = options;
  const ids = new Set(local.map((e) => e.id));
  // A cleared or partially restored local log must be downloaded again.
  const intact = checkpoint.known.every((id) => ids.has(id));
  let cursor = intact ? checkpoint.cursor : null;
  const known = new Set(intact ? checkpoint.known : []);
  const pending = local.filter((e) => !known.has(e.id));
  const encoder = new TextEncoder();
  let offset = 0;
  let more = true;
  while (more || offset < pending.length) {
    if (stale()) return;
    const batch: SyncedLearningEvent[] = [];
    let size = 0;
    while (offset < pending.length && batch.length < 100) {
      const event = encode(pending[offset]!);
      const bytes = encoder.encode(JSON.stringify(event)).length + 1;
      if (batch.length && size + bytes > 1900000) break;
      batch.push(event);
      size += bytes;
      offset++;
    }
    const page = await request(cursor, batch);
    if (stale()) return;
    if (page.hasMore && (!page.cursor || page.cursor === cursor))
      throw new Error('Invalid learning cursor');
    cursor = page.cursor ?? null;
    more = page.hasMore;
    for (const event of [...batch, ...page.events]) known.add(event.id);
    save(page, { cursor, known: [...known] });
  }
}
