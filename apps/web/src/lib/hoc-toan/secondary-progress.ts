import { AUTH_UPDATED_EVENT, getStoredUser } from '../auth-storage';
import { learningOwner } from './catalog-helpers';
export const SECONDARY_PROGRESS_STORAGE_KEY = 'toan1:hoc-toan-secondary-progress:v1';

export function bindLessonProgress(id: string) {
  const button = document.getElementById(id);
  const key = button?.getAttribute('data-key');
  if (!button || !key) return;
  const storageKey = () =>
    `${SECONDARY_PROGRESS_STORAGE_KEY}:${learningOwner(getStoredUser()?.id)}`;
  function read(bucket: string): Record<string, string> {
    try {
      const data = JSON.parse(localStorage.getItem(bucket) || '{}');
      return data && typeof data === 'object' ? data : {};
    } catch {
      return {};
    }
  }
  const refresh = () => {
    const done = Boolean(read(storageKey())[key]);
    button.classList.toggle('is-done', done);
    button.textContent = done ? '✅ Đã học xong bài này' : '✓ Đánh dấu đã học xong';
  };
  refresh();
  window.addEventListener(AUTH_UPDATED_EVENT, refresh);
  window.addEventListener('storage', refresh);
  button.addEventListener('click', () => {
    const bucket = storageKey();
    const map = read(bucket);
    if (map[key]) delete map[key];
    else map[key] = new Date().toISOString();
    try {
      localStorage.setItem(bucket, JSON.stringify(map));
    } catch {
      /* storage unavailable */
    }
    refresh();
  });
}
