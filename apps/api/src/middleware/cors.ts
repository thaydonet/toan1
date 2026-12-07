export function resolveAllowedOrigin(
  requestOrigin: string | null,
  configuredOrigins = 'http://localhost:4321',
): string | null {
  if (!requestOrigin) return null;
  const allowList = configuredOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (allowList.includes('*')) {
    return '*';
  }
  return allowList.includes(requestOrigin) ? requestOrigin : null;
}

export function withSecurityHeaders(
  response: Response,
  request: Request,
  configuredOrigins?: string,
): Response {
  const headers = new Headers(response.headers);
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  headers.set('x-frame-options', 'DENY');
  headers.set('cache-control', headers.get('cache-control') ?? 'no-store');

  const allowedOrigin = resolveAllowedOrigin(request.headers.get('origin'), configuredOrigins);
  if (allowedOrigin) {
    headers.set('access-control-allow-origin', allowedOrigin);
    headers.set('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    headers.set('access-control-allow-headers', 'content-type, authorization');
    headers.set('vary', 'Origin');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function handleCorsPreflight(request: Request, configuredOrigins?: string): Response {
  const allowedOrigin = resolveAllowedOrigin(request.headers.get('origin'), configuredOrigins);

  if (!allowedOrigin) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
      status: 403,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  }

  return withSecurityHeaders(new Response(null, { status: 204 }), request, configuredOrigins);
}
