import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { gradeCatalogs } from '../../lib/kham-pha/catalog';
import {
  clearDiscoveryMediaCache,
  extractYoutubeId,
  type DiscoveryMediaOverride,
  type DiscoveryMediaProvider,
} from '../../lib/kham-pha/media-overrides';

interface DraftState {
  provider: DiscoveryMediaProvider;
  sourceId: string;
  posterUrl: string;
  captionsUrl: string;
}

export function DiscoveryMediaTab() {
  const [gradeFilter, setGradeFilter] = useState<number>(1);
  const [search, setSearch] = useState('');
  const [overrides, setOverrides] = useState<Record<string, DiscoveryMediaOverride>>({});
  const [drafts, setDrafts] = useState<Record<string, DraftState>>({});
  const [loading, setLoading] = useState(true);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadOverrides = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ items: DiscoveryMediaOverride[] }>('/api/v1/discovery/media');
      const map: Record<string, DiscoveryMediaOverride> = {};
      for (const item of res.items ?? []) {
        map[item.slug] = item;
      }
      setOverrides(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách media từ D1.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverrides();
  }, [loadOverrides]);

  const videos = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = gradeCatalogs.filter((c) => c.grade === gradeFilter).flatMap((c) => c.videos);
    if (!q) return list;
    return list.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.slug.toLowerCase().includes(q) ||
        v.chapterTitle.toLowerCase().includes(q),
    );
  }, [gradeFilter, search]);

  const getDraft = (
    slug: string,
    fallbackProvider: DiscoveryMediaProvider,
    fallbackSource: string,
    fallbackPoster: string,
  ): DraftState => {
    if (drafts[slug]) return drafts[slug]!;
    const ov = overrides[slug];
    if (ov) {
      return {
        provider: ov.provider,
        sourceId: ov.sourceId,
        posterUrl: ov.posterUrl,
        captionsUrl: ov.captionsUrl,
      };
    }
    return {
      provider: fallbackProvider,
      sourceId: fallbackSource,
      posterUrl: fallbackPoster,
      captionsUrl: '',
    };
  };

  const setDraftField = (slug: string, base: DraftState, patch: Partial<DraftState>) => {
    setDrafts((prev) => ({
      ...prev,
      [slug]: { ...base, ...patch },
    }));
  };

  const handleSave = async (slug: string, grade: number, draft: DraftState) => {
    setBusySlug(slug);
    setError('');
    setNotice('');
    try {
      const normalizedSourceId =
        draft.provider === 'youtube-nocookie'
          ? extractYoutubeId(draft.sourceId)
          : draft.sourceId.trim();

      const res = await apiRequest<{ item: DiscoveryMediaOverride }>(
        `/api/v1/admin/discovery/media/${encodeURIComponent(slug)}`,
        {
          method: 'PUT',
          body: {
            kind: 'video',
            grade,
            provider: draft.provider,
            sourceId: normalizedSourceId,
            posterUrl: draft.posterUrl.trim(),
            captionsUrl: draft.captionsUrl.trim(),
          },
        },
      );
      clearDiscoveryMediaCache();
      setOverrides((prev) => ({ ...prev, [slug]: res.item }));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[slug];
        return next;
      });
      setNotice(`Đã lưu media cho "${slug}" lên D1.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lưu media thất bại.');
    } finally {
      setBusySlug(null);
    }
  };

  const handleDelete = async (slug: string) => {
    setBusySlug(slug);
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/v1/admin/discovery/media/${encodeURIComponent(slug)}`, {
        method: 'DELETE',
      });
      clearDiscoveryMediaCache();
      setOverrides((prev) => {
        const next = { ...prev };
        delete next[slug];
        return next;
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[slug];
        return next;
      });
      setNotice(`Đã gỡ override của "${slug}" (quay về bài giảng trực quan mặc định).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xóa override thất bại.');
    } finally {
      setBusySlug(null);
    }
  };

  const overrideCount = Object.keys(overrides).length;

  return (
    <section className="admin-card" style={{ display: 'grid', gap: '1rem' }}>
      <div className="admin-q-head">
        <div>
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
            🎬 Quản trị Media Khám phá (D1 Override)
          </h2>
          <p style={{ margin: '0.25rem 0 0', color: '#4f685d', fontSize: '0.88rem' }}>
            Gắn link YouTube (tự tách ID cho <code>youtube-nocookie.com</code>), file MP4 trên R2,
            hoặc ảnh bìa poster mà không cần sửa JSON. Đang ghi đè: <strong>{overrideCount}</strong>{' '}
            video.
          </p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => void loadOverrides()}
          disabled={loading}
        >
          <RefreshCw size={14} /> Làm mới
        </button>
      </div>

      {error && <div className="admin-alert is-error">{error}</div>}
      {notice && <div className="admin-alert is-success">{notice}</div>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
        {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
          <button
            key={g}
            type="button"
            className={`admin-btn ${gradeFilter === g ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => setGradeFilter(g)}
          >
            Lớp {g}
          </button>
        ))}
        <input
          type="search"
          placeholder="Tìm tên video hoặc slug..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            minWidth: 220,
            flex: 1,
            padding: '0.45rem 0.7rem',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
          }}
        />
      </div>

      {loading ? (
        <p style={{ margin: 0, color: '#4f685d' }}>Đang tải dữ liệu media từ D1...</p>
      ) : (
        <div style={{ display: 'grid', gap: '0.9rem' }}>
          {videos.map((vid) => {
            const existing = overrides[vid.slug];
            const draft = getDraft(vid.slug, vid.provider, vid.sourceId, vid.posterUrl);
            const isBusy = busySlug === vid.slug;

            return (
              <div
                key={vid.slug}
                style={{
                  padding: '0.95rem',
                  borderRadius: '0.85rem',
                  border: `1.5px solid ${existing ? '#10b981' : '#d5e9de'}`,
                  background: existing ? '#f0fdf4' : '#ffffff',
                  display: 'grid',
                  gap: '0.65rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                  }}
                >
                  <div>
                    <strong>{vid.title}</strong>{' '}
                    <span className="admin-badge">{vid.chapterTitle}</span>
                    {existing && (
                      <span className="admin-badge" style={{ marginLeft: 6 }}>
                        ✓ Đang dùng D1
                      </span>
                    )}
                    <div style={{ fontSize: '0.78rem', color: '#5c756a', marginTop: 2 }}>
                      Slug: <code>{vid.slug}</code> ·{' '}
                      <a href={`/kham-pha/video/${vid.slug}/`} target="_blank" rel="noreferrer">
                        Mở trang video ↗
                      </a>
                    </div>
                  </div>
                </div>

                <div className="admin-form-grid">
                  <label className="admin-field">
                    Nguồn phát (Provider)
                    <select
                      value={draft.provider}
                      onChange={(e) =>
                        setDraftField(vid.slug, draft, {
                          provider: e.target.value as DiscoveryMediaProvider,
                        })
                      }
                    >
                      <option value="youtube-nocookie">YouTube (youtube-nocookie)</option>
                      <option value="r2-mp4">Cloudflare R2 (MP4)</option>
                      <option value="cloudflare-stream">Cloudflare Stream</option>
                    </select>
                  </label>

                  <label className="admin-field">
                    {draft.provider === 'youtube-nocookie'
                      ? 'URL hoặc Video ID YouTube'
                      : 'Đường dẫn R2 / Stream ID'}
                    <input
                      value={draft.sourceId}
                      placeholder={
                        draft.provider === 'youtube-nocookie'
                          ? 'https://youtu.be/... hoặc ID 11 ký tự'
                          : 'videos/lop-1/ten-video.mp4'
                      }
                      onChange={(e) => setDraftField(vid.slug, draft, { sourceId: e.target.value })}
                    />
                  </label>

                  <label className="admin-field">
                    Poster URL (tùy chọn)
                    <input
                      value={draft.posterUrl}
                      placeholder="https://media.toan1.com/posters/..."
                      onChange={(e) =>
                        setDraftField(vid.slug, draft, { posterUrl: e.target.value })
                      }
                    />
                  </label>

                  <label className="admin-field">
                    Phụ đề .vtt URL (tùy chọn)
                    <input
                      value={draft.captionsUrl}
                      placeholder="https://media.toan1.com/captions/..."
                      onChange={(e) =>
                        setDraftField(vid.slug, draft, { captionsUrl: e.target.value })
                      }
                    />
                  </label>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    disabled={isBusy || !draft.sourceId.trim()}
                    onClick={() => void handleSave(vid.slug, vid.grade, draft)}
                  >
                    <Save size={14} /> {isBusy ? 'Đang lưu...' : 'Lưu lên D1'}
                  </button>
                  {existing && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      disabled={isBusy}
                      onClick={() => void handleDelete(vid.slug)}
                    >
                      <Trash2 size={14} /> Gỡ override
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {videos.length === 0 && (
            <p style={{ margin: 0, color: '#4f685d' }}>Không có video khớp bộ lọc.</p>
          )}
        </div>
      )}
    </section>
  );
}
