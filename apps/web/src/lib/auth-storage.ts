import type { PublicUser } from '@toan1/shared';

export const AUTH_USER_KEY = 'toan1:auth-user';
export const AUTH_UPDATED_EVENT = 'toan1:auth-updated';

export function getStoredUser(): PublicUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PublicUser>;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.email !== 'string') {
      return null;
    }
    return parsed as PublicUser;
  } catch {
    return null;
  }
}
