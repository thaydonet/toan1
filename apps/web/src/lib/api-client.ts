export class ApiError extends Error {
  readonly status: number;
  readonly details?: string[];
  readonly code?: string;

  constructor(message: string, status = 500, details?: string[], code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.code = code;
  }
}

export const AUTH_TOKEN_KEY = 'toan1:auth-token';

export function getApiBaseUrl(): string {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env?.PUBLIC_API_BASE_URL
      ? String(import.meta.env.PUBLIC_API_BASE_URL).trim()
      : '';
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return '';
  }
  return 'http://127.0.0.1:8787';
}

export function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    /* ignore storage errors */
  }
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    token?: string | null;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = {};

  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
  }
  const authToken = options.token !== undefined ? options.token : getStoredAuthToken();
  if (authToken) {
    headers['authorization'] = `Bearer ${authToken}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch {
    throw new ApiError(
      'Không kết nối được máy chủ API D1. Hãy kiểm tra API Worker đang chạy (pnpm dev:api).',
      0,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errObj =
      payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null;
    const message =
      (typeof errObj?.error === 'string' && errObj.error) || `Lỗi máy chủ (${response.status}).`;
    const details = Array.isArray(errObj?.details)
      ? errObj.details.filter((d): d is string => typeof d === 'string')
      : undefined;
    const code = typeof errObj?.code === 'string' ? errObj.code : undefined;
    throw new ApiError(message, response.status, details, code);
  }

  return payload as T;
}
