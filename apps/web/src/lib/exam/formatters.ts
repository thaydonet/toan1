import type { AdminSubmissionSummary } from '@toan1/shared';

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Formats a timestamp in Vietnam time (UTC+7) as `dd/mm/yyyy:hh:mm:ss`.
 */
export function formatVietnamDateTime(value: string | number | Date | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';

  const vn = new Date(parsed.getTime() + VIETNAM_OFFSET_MS);
  const dd = String(vn.getUTCDate()).padStart(2, '0');
  const mm = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = vn.getUTCFullYear();
  const hh = String(vn.getUTCHours()).padStart(2, '0');
  const min = String(vn.getUTCMinutes()).padStart(2, '0');
  const ss = String(vn.getUTCSeconds()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy}:${hh}:${min}:${ss}`;
}

/**
 * Formats duration in minutes and seconds (e.g. `12 phút 05 giây`).
 */
export function formatDurationMinSec(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return '0 phút 00 giây';
  }
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins} phút ${String(secs).padStart(2, '0')} giây`;
}

/**
 * Converts an ISO timestamp to `YYYY-MM-DDTHH:mm` in Vietnam UTC+7 for `<input type="datetime-local">`.
 */
export function toVietnamDateTimeLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  const vn = new Date(parsed.getTime() + VIETNAM_OFFSET_MS);
  const yyyy = vn.getUTCFullYear();
  const mm = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(vn.getUTCDate()).padStart(2, '0');
  const hh = String(vn.getUTCHours()).padStart(2, '0');
  const min = String(vn.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

/**
 * Converts a `YYYY-MM-DDTHH:mm` value (interpreted as Vietnam UTC+7) to an ISO UTC string.
 */
export function fromVietnamDateTimeLocalInput(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = new Date(`${trimmed}:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

/**
 * Exports filtered submissions to UTF-8 BOM CSV with Số báo danh (STT) in the first column.
 */
export function buildResultsCsv(rows: readonly AdminSubmissionSummary[]): string {
  const headers = [
    'Số báo danh (STT)',
    'Họ tên',
    'Lớp',
    'Email',
    'Đề thi',
    'Điểm',
    'Tổng điểm',
    'Phần trăm (%)',
    'Đúng',
    'Sai',
    'Bỏ trống',
    'Trạng thái chấm',
    'Chuyển tab',
    'Thời gian làm',
    'Nộp lúc',
  ];

  const dataRows = rows.map((s) =>
    [
      s.studentCode || '',
      s.studentName,
      s.studentClass,
      s.studentEmail,
      s.examTitle,
      s.score,
      s.totalPoints,
      s.percentage,
      s.correctCount,
      s.wrongCount,
      s.unansweredCount,
      s.gradingStatus === 'pending' ? 'Chờ chấm tự luận' : 'Đã chấm',
      s.tabSwitchCount ?? 0,
      formatDurationMinSec(s.timeSpentSeconds),
      formatVietnamDateTime(s.submittedAt ?? s.createdAt),
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...dataRows].join('\n');
}
