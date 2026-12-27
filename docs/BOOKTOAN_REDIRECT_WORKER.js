/**
 * Cloudflare Worker 301 Permanent Redirect cho booktoan.com
 *
 * Mục đích:
 * Sau khi nội dung Toán THCS (booktoan.com/toanc2) và Toán THPT (booktoan.com/sachtoan)
 * đã được hợp nhất hoàn toàn về https://toan1.com/hoc-toan/, Worker này chuyển hướng 301
 * 1-1 từ các URL cũ trên booktoan.com sang URL chuẩn trên toan1.com để gom toàn bộ tín hiệu SEO.
 *
 * Triển khai (chỉ bật khi bạn sẵn sàng):
 * 1. Tạo Worker mới trên Cloudflare Dashboard (ví dụ: `booktoan-hoc-toan-redirect`).
 * 2. Dán nội dung file này vào Worker.
 * 3. Gắn Routes:
 *    - `booktoan.com/toanc2*`
 *    - `booktoan.com/sachtoan*`
 *    - (Không gắn route cho trang chủ `booktoan.com/` hay các chuyên mục khác nếu vẫn muốn giữ chúng.)
 */

const TARGET_ORIGIN = 'https://toan1.com';

function ensureTrailingSlash(pathname) {
  if (!pathname || pathname === '/') return '/';
  if (/\.[a-z0-9]+$/i.test(pathname)) return pathname;
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

export function resolveRedirectTarget(urlString) {
  const url = new URL(urlString);
  const path = url.pathname;

  // ── 1. /toanc2 (THCS) ───────────────────────────────────────────────────────
  if (/^\/toanc2\/?$/i.test(path)) {
    return `${TARGET_ORIGIN}/hoc-toan/?cap=thcs`;
  }
  if (/^\/toanc2\/cong-cu-toan-c2\/?$/i.test(path)) {
    return `${TARGET_ORIGIN}/hoc-toan/cong-cu-thcs/`;
  }
  if (/^\/toanc2\/trac-nghiem\/tao-de\/?$/i.test(path)) {
    return `${TARGET_ORIGIN}/hoc-toan/trac-nghiem-thcs/tao-de/`;
  }
  const toanc2Quiz = path.match(/^\/toanc2\/trac-nghiem\/lop(6|7|8|9)(?:\/(.+?))?\/?$/i);
  if (toanc2Quiz) {
    const [, grade, rest] = toanc2Quiz;
    return rest
      ? `${TARGET_ORIGIN}/hoc-toan/trac-nghiem-thcs/lop-${grade}/${rest}/`
      : `${TARGET_ORIGIN}/hoc-toan/trac-nghiem-thcs/lop-${grade}/`;
  }
  if (/^\/toanc2\/trac-nghiem\/?$/i.test(path)) {
    return `${TARGET_ORIGIN}/hoc-toan/trac-nghiem-thcs/`;
  }
  const toanc2Lesson = path.match(/^\/toanc2\/lop(6|7|8|9)(?:\/(.+?))?\/?$/i);
  if (toanc2Lesson) {
    const [, grade, rest] = toanc2Lesson;
    return rest
      ? `${TARGET_ORIGIN}/hoc-toan/lop-${grade}/${rest}/`
      : `${TARGET_ORIGIN}/hoc-toan/lop-${grade}/`;
  }
  if (/^\/toanc2\//i.test(path)) {
    return `${TARGET_ORIGIN}/hoc-toan/?cap=thcs`;
  }

  // ── 2. /sachtoan (THPT) ─────────────────────────────────────────────────────
  if (/^\/sachtoan\/?$/i.test(path)) {
    return `${TARGET_ORIGIN}/hoc-toan/?cap=thpt`;
  }
  if (/^\/sachtoan\/cong-cu-toan\/may-tinh-super\/?$/i.test(path)) {
    return `${TARGET_ORIGIN}/giai-toan/`;
  }
  if (/^\/sachtoan\/cong-cu-toan(?:\/.*)?$/i.test(path)) {
    return `${TARGET_ORIGIN}/cong-cu/`;
  }
  const sachtoanGradeIntro = path.match(/^\/sachtoan\/toan-(10|11|12)(?:\/gioi-thieu)?\/?$/i);
  if (sachtoanGradeIntro) {
    return `${TARGET_ORIGIN}/hoc-toan/lop-${sachtoanGradeIntro[1]}/`;
  }
  const sachtoanLesson = path.match(/^\/sachtoan\/toan-(10|11|12)\/(.+?)\/?$/i);
  if (sachtoanLesson) {
    const [, grade, rest] = sachtoanLesson;
    return `${TARGET_ORIGIN}/hoc-toan/lop-${grade}/${rest}/`;
  }
  const sachtoanQuiz = path.match(/^\/sachtoan\/trac-nghiem\/toan-(10|11|12)\/(.+?)\/?$/i);
  if (sachtoanQuiz) {
    const [, grade, rest] = sachtoanQuiz;
    return `${TARGET_ORIGIN}/hoc-toan/lop-${grade}/${rest}/#ngan-hang-d1`;
  }
  if (/^\/sachtoan\//i.test(path)) {
    return `${TARGET_ORIGIN}${ensureTrailingSlash('/hoc-toan')}?cap=thpt`;
  }

  return null;
}

export default {
  async fetch(request) {
    const target = resolveRedirectTarget(request.url);
    if (target) {
      return Response.redirect(target, 301);
    }
    return fetch(request);
  },
};
