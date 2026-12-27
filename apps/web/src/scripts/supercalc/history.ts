import { apiRequest, getStoredAuthToken } from '../../lib/api-client';
import { getStoredUser } from '../../lib/auth';

export interface SavedSolveItem {
  id: string;
  query: string;
  interpretedAs: string;
  resultValue: string;
  resultLatex: string;
  topic: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'toan1_supercalc_saved_history_v1';
const MAX_ITEMS = 100;

function genId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function loadLocal(): SavedSolveItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is SavedSolveItem =>
          Boolean(x) &&
          typeof x === 'object' &&
          typeof x.id === 'string' &&
          typeof x.query === 'string',
      )
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

function saveLocal(items: SavedSolveItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // Bỏ qua lỗi hết dung lượng localStorage
  }
}

export function isSignedInForHistorySync(): boolean {
  return Boolean(getStoredAuthToken() && getStoredUser());
}

export interface HistoryManager {
  list: (favoritesOnly?: boolean) => SavedSolveItem[];
  recordSolve: (input: {
    query: string;
    interpretedAs?: string;
    resultValue: string;
    resultLatex?: string;
    topic: string;
  }) => SavedSolveItem;
  toggleFavorite: (id: string) => Promise<boolean>;
  remove: (id: string) => Promise<void>;
  syncWithServer: () => Promise<SavedSolveItem[]>;
  isSyncedUser: () => boolean;
}

export function createHistoryManager(): HistoryManager {
  let items: SavedSolveItem[] = loadLocal();

  function sortAndTrim() {
    items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (items.length > MAX_ITEMS) items = items.slice(0, MAX_ITEMS);
    saveLocal(items);
  }

  function list(favoritesOnly = false): SavedSolveItem[] {
    return favoritesOnly ? items.filter((it) => it.isFavorite) : [...items];
  }

  function recordSolve(input: {
    query: string;
    interpretedAs?: string;
    resultValue: string;
    resultLatex?: string;
    topic: string;
  }): SavedSolveItem {
    const query = input.query.trim().slice(0, 500);
    const now = new Date().toISOString();
    const existing = items.find((it) => it.query === query);
    let saved: SavedSolveItem;
    if (existing) {
      saved = {
        ...existing,
        interpretedAs: input.interpretedAs ?? existing.interpretedAs,
        resultValue: input.resultValue.slice(0, 1000),
        resultLatex: (input.resultLatex ?? '').slice(0, 2000),
        topic: input.topic || existing.topic,
        updatedAt: now,
      };
      items = [saved, ...items.filter((it) => it.id !== existing.id)];
    } else {
      saved = {
        id: genId(),
        query,
        interpretedAs: input.interpretedAs ?? '',
        resultValue: input.resultValue.slice(0, 1000),
        resultLatex: (input.resultLatex ?? '').slice(0, 2000),
        topic: input.topic || 'general',
        isFavorite: false,
        createdAt: now,
        updatedAt: now,
      };
      items = [saved, ...items];
    }
    sortAndTrim();

    if (isSignedInForHistorySync()) {
      void apiRequest<{ item: SavedSolveItem }>('/api/v1/giai-toan/history', {
        method: 'POST',
        body: saved,
      }).catch(() => {
        // Không cản trải nghiệm offline khi mất kết nối
      });
    }
    return saved;
  }

  async function toggleFavorite(id: string): Promise<boolean> {
    const target = items.find((it) => it.id === id);
    if (!target) return false;
    const nextFav = !target.isFavorite;
    const now = new Date().toISOString();
    items = items.map((it) => (it.id === id ? { ...it, isFavorite: nextFav, updatedAt: now } : it));
    sortAndTrim();

    if (isSignedInForHistorySync()) {
      try {
        await apiRequest<{ item: SavedSolveItem }>(
          `/api/v1/giai-toan/history/${encodeURIComponent(id)}`,
          {
            method: 'PATCH',
            body: { isFavorite: nextFav },
          },
        );
      } catch {
        // Giữ trạng thái cục bộ để lần sync sau cập nhật lại
      }
    }
    return nextFav;
  }

  async function remove(id: string): Promise<void> {
    items = items.filter((it) => it.id !== id);
    saveLocal(items);
    if (isSignedInForHistorySync()) {
      try {
        await apiRequest<{ deleted: boolean }>(
          `/api/v1/giai-toan/history/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
        );
      } catch {
        // Bỏ qua lỗi mạng
      }
    }
  }

  async function syncWithServer(): Promise<SavedSolveItem[]> {
    if (!isSignedInForHistorySync()) return list();
    try {
      const res = await apiRequest<{ items: SavedSolveItem[]; synced: number }>(
        '/api/v1/giai-toan/history/sync',
        {
          method: 'POST',
          body: { items: items.slice(0, MAX_ITEMS) },
        },
      );
      if (Array.isArray(res.items)) {
        items = res.items.slice(0, MAX_ITEMS);
        sortAndTrim();
      }
    } catch {
      // Giữ lịch sử cục bộ khi server tạm thời không phản hồi
    }
    return list();
  }

  return {
    list,
    recordSolve,
    toggleFavorite,
    remove,
    syncWithServer,
    isSyncedUser: isSignedInForHistorySync,
  };
}
