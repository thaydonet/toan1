import { useId, useMemo, useState } from 'react';
import { SEARCH_TOPIC_CHIPS, normalizeVietnamese, searchCatalog } from '../../lib/catalog';

export function UniverseSearch() {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const matches = useMemo(() => searchCatalog(query), [query]);

  return (
    <div className="search-panel">
      <div className="search-box">
        <label className="sr-only" htmlFor={inputId}>
          Tìm chủ đề, công cụ hoặc câu hỏi Toán học
        </label>
        <input
          id={inputId}
          className="search-input"
          type="search"
          placeholder="Tìm theo chủ đề, ví dụ: đạo hàm, vector, xác suất, fibonacci..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query.trim() !== '' && (
          <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>
            Xóa từ khóa
          </button>
        )}
      </div>

      <div className="topic-chips" role="group" aria-label="Gợi ý chủ đề nhanh">
        {SEARCH_TOPIC_CHIPS.map((chip) => {
          const active = normalizeVietnamese(query) === normalizeVietnamese(chip);
          return (
            <button
              key={chip}
              type="button"
              className="chip-btn"
              aria-pressed={active}
              onClick={() => setQuery(active ? '' : chip)}
            >
              {chip}
            </button>
          );
        })}
      </div>

      <p className="section-subtitle" style={{ marginBottom: '0.85rem' }} aria-live="polite">
        {query.trim() === ''
          ? `Hiển thị ${matches.length} gợi ý nổi bật trong vũ trụ TOAN1.`
          : `Tìm thấy ${matches.length} kết quả cho “${query.trim()}”.`}
      </p>

      {matches.length === 0 ? (
        <div className="challenge-feedback">
          Chưa có kết quả khớp với “{query.trim()}”. Hãy thử từ khóa như <strong>đạo hàm</strong>,{' '}
          <strong>vector</strong>, <strong>xác suất</strong> hoặc mở trực tiếp một trong 5 portal.
        </div>
      ) : (
        <div className="search-results">
          {matches.slice(0, 6).map((item) => (
            <a key={item.id} className="search-result-item" href={item.href}>
              <div className="search-result-item__meta">
                <span>{item.badge}</span>
                <span>Mở →</span>
              </div>
              <strong>{item.title}</strong>
              <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                {item.subtitle}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
