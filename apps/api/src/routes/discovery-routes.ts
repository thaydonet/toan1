import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import type {
  DiscoveryMediaKind,
  DiscoveryMediaProvider,
  DiscoveryMediaRow,
} from '../repositories/types.js';
import { authenticateRequest, jsonResponse, type RouterContext } from './helpers.js';

const SLUG_RE = /^[a-z0-9-]{2,120}$/;
const VALID_KINDS = new Set<DiscoveryMediaKind>(['video', 'visual']);
const VALID_PROVIDERS = new Set<DiscoveryMediaProvider>([
  'youtube-nocookie',
  'r2-mp4',
  'cloudflare-stream',
  'asset-url',
]);

function isSafeOptionalUrl(value: string): boolean {
  if (!value) return true;
  if (value.startsWith('/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function toPublicMedia(row: DiscoveryMediaRow) {
  return {
    slug: row.slug,
    kind: row.kind,
    grade: row.grade,
    provider: row.provider,
    sourceId: row.source_id,
    posterUrl: row.poster_url,
    captionsUrl: row.captions_url,
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  };
}

export async function handleDiscoveryRoutes(
  request: Request,
  path: string,
  url: URL,
  deps: RouterContext,
): Promise<Response | null> {
  // Public listing of media overrides for /kham-pha/
  if (request.method === 'GET' && path === '/api/v1/discovery/media') {
    const gradeParam = url.searchParams.get('grade');
    let gradeFilter: number | undefined;
    if (gradeParam !== null && gradeParam !== '') {
      const parsed = Number(gradeParam);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 12) {
        return jsonResponse({ error: 'Tham số grade phải là số nguyên từ 1 đến 12.' }, 400);
      }
      gradeFilter = parsed;
    }

    const rows = await deps.repo.listDiscoveryMedia(gradeFilter);
    return jsonResponse({ items: rows.map(toPublicMedia) }, 200, {
      'cache-control': 'public, max-age=120',
    });
  }

  // Teacher / Admin upsert or delete override
  const adminMatch = /^\/api\/v1\/admin\/discovery\/media\/([a-z0-9-]+)$/.exec(path);
  if (adminMatch && (request.method === 'PUT' || request.method === 'DELETE')) {
    const auth = await authenticateRequest(request, deps.repo);
    if (!auth) {
      return jsonResponse({ error: 'Yêu cầu đăng nhập.' }, 401);
    }
    if (auth.user.role !== 'admin' && auth.user.role !== 'teacher') {
      return jsonResponse(
        { error: 'Chỉ giáo viên hoặc quản trị viên được phép cập nhật media.' },
        403,
      );
    }

    const slug = adminMatch[1]!;
    if (!SLUG_RE.test(slug)) {
      return jsonResponse({ error: 'Slug media không hợp lệ.' }, 400);
    }

    if (request.method === 'DELETE') {
      const deleted = await deps.repo.deleteDiscoveryMedia(slug);
      if (!deleted) {
        return jsonResponse({ error: 'Không tìm thấy bản ghi media để xóa.' }, 404);
      }
      return jsonResponse({ deleted: true, slug }, 200);
    }

    const rate = deps.rateLimiter.check(
      getClientRateKey(request, 'admin-discovery-media'),
      60,
      60_000,
    );
    if (!rate.allowed) {
      return jsonResponse({ error: 'Quá giới hạn yêu cầu. Vui lòng thử lại sau.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const body = parsedBody.data as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Dữ liệu JSON không hợp lệ.' }, 400);
    }

    const kind = body.kind as DiscoveryMediaKind;
    if (!VALID_KINDS.has(kind)) {
      return jsonResponse({ error: 'kind phải là video hoặc visual.' }, 400);
    }

    const grade = body.grade;
    if (typeof grade !== 'number' || !Number.isInteger(grade) || grade < 1 || grade > 12) {
      return jsonResponse({ error: 'grade phải là số nguyên từ 1 đến 12.' }, 400);
    }

    const provider = body.provider as DiscoveryMediaProvider;
    if (!VALID_PROVIDERS.has(provider)) {
      return jsonResponse(
        { error: 'provider phải là youtube-nocookie, r2-mp4, cloudflare-stream hoặc asset-url.' },
        400,
      );
    }

    const sourceId = typeof body.sourceId === 'string' ? body.sourceId.trim() : '';
    if (!sourceId || sourceId.length > 500) {
      return jsonResponse({ error: 'sourceId không được để trống và tối đa 500 ký tự.' }, 400);
    }

    if (
      (provider === 'asset-url' || sourceId.includes(':')) &&
      !/^(https?:\/\/|\/)/i.test(sourceId) &&
      provider === 'asset-url'
    ) {
      return jsonResponse({ error: 'asset-url yêu cầu đường dẫn http(s):// hoặc /.' }, 400);
    }
    if (/^(javascript|data|vbscript):/i.test(sourceId)) {
      return jsonResponse({ error: 'sourceId chứa giao thức không an toàn.' }, 400);
    }

    const posterUrl = typeof body.posterUrl === 'string' ? body.posterUrl.trim() : '';
    const captionsUrl = typeof body.captionsUrl === 'string' ? body.captionsUrl.trim() : '';
    if (!isSafeOptionalUrl(posterUrl) || !isSafeOptionalUrl(captionsUrl)) {
      return jsonResponse({ error: 'posterUrl hoặc captionsUrl không hợp lệ.' }, 400);
    }

    const saved = await deps.repo.upsertDiscoveryMedia({
      slug,
      kind,
      grade,
      provider,
      sourceId,
      posterUrl,
      captionsUrl,
      updatedBy: auth.user.email || auth.user.full_name,
    });

    return jsonResponse({ item: toPublicMedia(saved) }, 200);
  }

  return null;
}
