import { useEffect, useState } from 'react';
import {
  HISTORY_UPDATED_EVENT,
  clearHistory,
  readHistory,
  type ExplorationEntry,
} from '../../lib/local-history';

export function ContinueExploring() {
  const [entries, setEntries] = useState<ExplorationEntry[]>([]);

  useEffect(() => {
    const sync = () => {
      setEntries(readHistory());
    };
    sync();

    window.addEventListener(HISTORY_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(HISTORY_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (entries.length === 0) {
    return null;
  }

  return (
    <section className="continue-strip" aria-label="Tiếp tục khám phá">
      <div className="container">
        <div className="continue-card">
          <div className="continue-card__meta">
            <span className="badge badge--success">Tiếp tục khám phá</span>
            <span style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
              Hoạt động gần đây được lưu cục bộ trên thiết bị này:
            </span>
          </div>

          <div className="continue-card__links">
            {entries.map((entry) => (
              <a key={entry.id} className="btn btn-secondary" href={entry.href}>
                {entry.title}
              </a>
            ))}
            <button type="button" className="btn btn-ghost" onClick={() => clearHistory()}>
              Xóa lịch sử
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
