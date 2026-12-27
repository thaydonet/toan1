import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { getExperiencePath, type ExperienceManifest } from '@toan1/experience-sdk';
import { getExperienceLoader } from '../../experiences/registry';
import { getExperienceTypeLabel } from '../../lib/catalog';
import {
  DISCOVERY_PROGRESS_EVENT,
  completeDiscoveryFormat,
  isDiscoveryCompleted,
  readDiscoveryProgress,
} from '../../lib/kham-pha/passport';
import { recordActivity } from '../../lib/local-history';
import { ExperienceErrorBoundary } from './ExperienceErrorBoundary';
import { checkBrowserSupport, type BrowserSupportResult } from './support';

interface Props {
  manifest: ExperienceManifest;
}

export function ExperienceHost({ manifest }: Props) {
  const [resetKey, setResetKey] = useState(0);
  const [support, setSupport] = useState<BrowserSupportResult>({ supported: true, missing: [] });
  const [explored, setExplored] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const isDiscoveryLab =
    (manifest.type === 'explore' || manifest.type === 'studio') &&
    !manifest.id.endsWith('-fixture');

  useEffect(() => {
    setSupport(checkBrowserSupport(manifest.requirements));
    recordActivity({
      id: manifest.id,
      title: manifest.title,
      href: getExperiencePath(manifest),
    });

    if (!isDiscoveryLab) return;
    const sync = () => {
      const progress = readDiscoveryProgress();
      setExplored(isDiscoveryCompleted(progress, 'lab', manifest.id));
    };
    sync();
    window.addEventListener(DISCOVERY_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISCOVERY_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [manifest, isDiscoveryLab]);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const handleMarkExplored = () => {
    const grades = manifest.grades?.length ? manifest.grades : [1];
    for (const grade of grades) {
      completeDiscoveryFormat(grade, 'lab', manifest.id, { stars: 3, coins: 15 });
    }
    setExplored(true);
  };

  const handleShareUrl = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard?.writeText(window.location.href);
    } catch {
      // Clipboard optional in restricted contexts
    }
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2000);
  };

  const loader = getExperienceLoader(manifest.component);
  const LazyExperience = useMemo(() => (loader ? lazy(loader) : null), [loader]);

  return (
    <div className={fullscreen ? 'exp-host-card exp-host-card--fullscreen' : 'exp-host-card'}>
      <div className="exp-host-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <span className="badge badge--accent">{getExperienceTypeLabel(manifest.type)}</span>
          <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            công cụ: {manifest.engine.join(', ')}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          {isDiscoveryLab &&
            (explored ? (
              <span className="badge badge--accent">✓ Đã khám phá (+3 ⭐)</span>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: 44 }}
                onClick={handleMarkExplored}
              >
                ⭐ Đánh dấu đã khám phá
              </button>
            ))}
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 44 }}
            onClick={handleShareUrl}
          >
            {copiedUrl ? '✓ Đã sao chép link' : '🔗 Chia sẻ'}
          </button>
          <button
            type="button"
            className={fullscreen ? 'btn btn-accent' : 'btn btn-ghost'}
            style={{ minHeight: 44 }}
            onClick={() => setFullscreen((prev) => !prev)}
          >
            {fullscreen ? '✕ Thoát toàn màn hình' : '⛶ Toàn màn hình'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 44 }}
            onClick={() => setResetKey((prev) => prev + 1)}
          >
            Đặt lại trạng thái
          </button>
        </div>
      </div>

      {!support.supported ? (
        <div className="exp-state-box exp-state-box--warning" role="status">
          <h2 style={{ marginBottom: '0.5rem', fontSize: '1.15rem' }}>
            Trình duyệt chưa hỗ trợ đầy đủ đồ họa yêu cầu
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
            Trải nghiệm này cần khả năng:{' '}
            <strong className="mono">{support.missing.join(', ')}</strong>. Bạn vẫn có thể đọc phần
            hướng dẫn và mô tả thay thế bên dưới.
          </p>
        </div>
      ) : !LazyExperience ? (
        <div className="exp-state-box exp-state-box--error" role="alert">
          <h2 style={{ marginBottom: '0.5rem', fontSize: '1.15rem' }}>
            Chưa tìm thấy module trải nghiệm
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>
            Component key <code className="mono">{manifest.component}</code> chưa được đăng ký trong
            Experience Registry.
          </p>
        </div>
      ) : (
        <ExperienceErrorBoundary onReset={() => setResetKey((prev) => prev + 1)}>
          <Suspense
            fallback={
              <div className="exp-state-box" role="status" aria-live="polite">
                <strong>Đang nạp mô hình tương tác...</strong>
                <p style={{ color: 'var(--text-muted)', marginBottom: 0, marginTop: '0.4rem' }}>
                  {manifest.title} sẽ sẵn sàng trong giây lát.
                </p>
              </div>
            }
          >
            <LazyExperience key={resetKey} manifest={manifest} />
          </Suspense>
        </ExperienceErrorBoundary>
      )}
    </div>
  );
}
