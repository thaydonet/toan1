import { useCallback, useEffect, useState } from 'react';
import type { PublicUser } from '@toan1/shared';
import { apiRequest, ApiError, getStoredAuthToken, setStoredAuthToken } from './api-client';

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

export function setStoredAuthSession(token: string | null, user: PublicUser | null): void {
  setStoredAuthToken(token);
  if (typeof window !== 'undefined') {
    try {
      if (user) {
        window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(AUTH_USER_KEY);
      }
      window.dispatchEvent(new CustomEvent(AUTH_UPDATED_EVENT));
    } catch {
      /* ignore storage errors */
    }
  }
}

export async function fetchCurrentUser(): Promise<PublicUser | null> {
  const token = getStoredAuthToken();
  if (!token) {
    setStoredAuthSession(null, null);
    return null;
  }

  try {
    const res = await apiRequest<{ user: PublicUser }>('/api/v1/auth/me', { token });
    setStoredAuthSession(token, res.user);
    return res.user;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      setStoredAuthSession(null, null);
      return null;
    }
    return getStoredUser();
  }
}

export async function loginWithPassword(
  email: string,
  password: string,
): Promise<{ token: string; user: PublicUser }> {
  const res = await apiRequest<{ token: string; user: PublicUser }>('/api/v1/auth/login', {
    method: 'POST',
    body: { email, password },
    token: null,
  });
  setStoredAuthSession(res.token, res.user);
  return res;
}

export async function registerAccount(input: {
  email: string;
  password: string;
  fullName: string;
  studentClass: string;
  studentCode?: string;
  role: 'student' | 'teacher';
}): Promise<{
  token?: string;
  user: PublicUser;
  requiresVerification?: boolean;
  message?: string;
}> {
  const res = await apiRequest<{
    token?: string;
    user: PublicUser;
    requiresVerification?: boolean;
    message?: string;
  }>('/api/v1/auth/register', {
    method: 'POST',
    body: input,
    token: null,
  });
  if (res.token) {
    setStoredAuthSession(res.token, res.user);
  }
  return res;
}

export async function verifyEmailToken(
  token: string,
): Promise<{ verified: boolean; token: string; user: PublicUser; message?: string }> {
  const res = await apiRequest<{
    verified: boolean;
    token: string;
    user: PublicUser;
    message?: string;
  }>('/api/v1/auth/verify-email', {
    method: 'POST',
    body: { token },
    token: null,
  });
  if (res.token) {
    setStoredAuthSession(res.token, res.user);
  }
  return res;
}

export async function resendVerificationEmail(
  email: string,
): Promise<{ sent: boolean; message: string }> {
  return apiRequest<{ sent: boolean; message: string }>('/api/v1/auth/resend-verification', {
    method: 'POST',
    body: { email },
    token: null,
  });
}

export async function requestPasswordReset(
  email: string,
): Promise<{ sent: boolean; message: string }> {
  return apiRequest<{ sent: boolean; message: string }>('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: { email },
    token: null,
  });
}

export async function confirmPasswordReset(
  token: string,
  newPassword: string,
): Promise<{ reset: boolean; message: string }> {
  return apiRequest<{ reset: boolean; message: string }>('/api/v1/auth/reset-password', {
    method: 'POST',
    body: { token, newPassword },
    token: null,
  });
}

export async function logoutAccount(): Promise<void> {
  const token = getStoredAuthToken();
  try {
    if (token) {
      await apiRequest('/api/v1/auth/logout', { method: 'POST', token });
    }
  } catch {
    /* always clear local session on logout */
  } finally {
    setStoredAuthSession(null, null);
  }
}

export async function updateMyProfile(patch: {
  fullName?: string;
  studentClass?: string;
  studentCode?: string;
  currentPassword?: string;
  newPassword?: string;
}): Promise<PublicUser> {
  const res = await apiRequest<{ user: PublicUser }>('/api/v1/auth/me', {
    method: 'PATCH',
    body: patch,
  });
  const token = getStoredAuthToken();
  setStoredAuthSession(token, res.user);
  return res.user;
}

export function useAuth() {
  const [user, setUser] = useState<PublicUser | null>(() => getStoredUser());
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredAuthToken()));

  const refresh = useCallback(async () => {
    const token = getStoredAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const current = await fetchCurrentUser();
    setUser(current);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();

    const onSync = () => {
      setUser(getStoredUser());
    };
    window.addEventListener(AUTH_UPDATED_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(AUTH_UPDATED_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, [refresh]);

  return {
    user,
    loading,
    refresh,
    logout: logoutAccount,
  };
}
