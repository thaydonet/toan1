import { ChevronLeft, ChevronRight } from 'lucide-react';

export const ADMIN_PAGE_SIZE = 50;

export function paginateItems<T>(
  items: readonly T[],
  page: number,
  pageSize = ADMIN_PAGE_SIZE,
): {
  items: T[];
  page: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
} {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, items.length);
  return {
    items: items.slice(startIndex, endIndex),
    page: safePage,
    totalPages,
    startIndex,
    endIndex,
  };
}

interface AdminPaginationProps {
  page: number;
  totalItems: number;
  pageSize?: number;
  itemLabel: string;
  onPageChange: (nextPage: number) => void;
}

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push('ellipsis');
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function AdminPagination({
  page,
  totalItems,
  pageSize = ADMIN_PAGE_SIZE,
  itemLabel,
  onPageChange,
}: AdminPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);
  const pageNumbers = buildPageNumbers(safePage, totalPages);

  return (
    <nav className="admin-pagination" aria-label={`Phân trang danh sách ${itemLabel}`}>
      <span className="admin-pagination__info">
        Hiển thị{' '}
        <strong>
          {start}–{end}
        </strong>{' '}
        / <strong>{totalItems}</strong> {itemLabel} (Trang {safePage}/{totalPages})
      </span>

      <div className="admin-pagination__controls">
        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-pagination__btn"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          <ChevronLeft size={14} /> Trước
        </button>

        {pageNumbers.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span key={`ellipsis-${idx}`} className="admin-pagination__ellipsis" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              aria-current={entry === safePage ? 'page' : undefined}
              className={`admin-btn admin-pagination__num ${
                entry === safePage ? 'admin-btn-primary' : 'admin-btn-secondary'
              }`}
              onClick={() => onPageChange(entry)}
            >
              {entry}
            </button>
          ),
        )}

        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-pagination__btn"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          Sau <ChevronRight size={14} />
        </button>
      </div>
    </nav>
  );
}
