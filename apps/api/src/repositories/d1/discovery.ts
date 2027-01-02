import type { DiscoveryMediaRow, DiscoveryMediaUpsert, Toan1Repository } from '../types.js';

export function createDiscoveryRepository(
  db: D1Database,
): Pick<Toan1Repository, 'listDiscoveryMedia' | 'upsertDiscoveryMedia' | 'deleteDiscoveryMedia'> {
  return {
    async listDiscoveryMedia(grade?: number): Promise<DiscoveryMediaRow[]> {
      try {
        if (grade !== undefined) {
          const res = await db
            .prepare(
              `SELECT slug, kind, grade, provider, source_id, poster_url, captions_url, updated_by, updated_at
               FROM discovery_media
               WHERE grade = ?
               ORDER BY slug ASC`,
            )
            .bind(grade)
            .all<DiscoveryMediaRow>();
          return res.results ?? [];
        }
        const res = await db
          .prepare(
            `SELECT slug, kind, grade, provider, source_id, poster_url, captions_url, updated_by, updated_at
             FROM discovery_media
             ORDER BY grade ASC, slug ASC`,
          )
          .all<DiscoveryMediaRow>();
        return res.results ?? [];
      } catch (err) {
        if (String(err).includes('no such table')) return [];
        throw err;
      }
    },

    async upsertDiscoveryMedia(item: DiscoveryMediaUpsert): Promise<DiscoveryMediaRow> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO discovery_media (slug, kind, grade, provider, source_id, poster_url, captions_url, updated_by, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(slug) DO UPDATE SET
             kind = excluded.kind,
             grade = excluded.grade,
             provider = excluded.provider,
             source_id = excluded.source_id,
             poster_url = excluded.poster_url,
             captions_url = excluded.captions_url,
             updated_by = excluded.updated_by,
             updated_at = excluded.updated_at`,
        )
        .bind(
          item.slug,
          item.kind,
          item.grade,
          item.provider,
          item.sourceId,
          item.posterUrl,
          item.captionsUrl,
          item.updatedBy,
          now,
        )
        .run();
      return {
        slug: item.slug,
        kind: item.kind,
        grade: item.grade,
        provider: item.provider,
        source_id: item.sourceId,
        poster_url: item.posterUrl,
        captions_url: item.captionsUrl,
        updated_by: item.updatedBy,
        updated_at: now,
      };
    },

    async deleteDiscoveryMedia(slug: string): Promise<boolean> {
      const res = await db.prepare(`DELETE FROM discovery_media WHERE slug = ?`).bind(slug).run();
      return (res.meta?.changes ?? 0) > 0;
    },
  };
}
