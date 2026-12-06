import { useCallback, useEffect, useRef, useState } from 'react';
import {
  learningStorageKey,
  mergeLearningEvents,
  readLearningEvents,
  writeLearningEvents,
  type LearningEvent,
} from './service';

const DEFAULT_OWNER = 'guest';

export function useLearningProgress() {
  // Start empty on initial render to match Astro SSR and hydrate in useEffect.
  const [events, setEvents] = useState<LearningEvent[]>([]);
  const eventsRef = useRef<LearningEvent[]>(events);
  eventsRef.current = events;
  const [status, setStatus] = useState('Tiến độ lưu trực tiếp trên thiết bị này.');

  useEffect(() => {
    const loaded = readLearningEvents(DEFAULT_OWNER);
    eventsRef.current = loaded;
    setEvents(loaded);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === learningStorageKey(DEFAULT_OWNER)) {
        const updated = readLearningEvents(DEFAULT_OWNER);
        eventsRef.current = updated;
        setEvents(updated);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const record = useCallback((event: LearningEvent) => {
    const merged = mergeLearningEvents(
      readLearningEvents(DEFAULT_OWNER),
      eventsRef.current,
      [event],
    );
    const saved = writeLearningEvents(merged, DEFAULT_OWNER);
    eventsRef.current = merged;
    setEvents(merged);
    setStatus(
      saved
        ? 'Đã lưu tiến độ trên thiết bị.'
        : 'Trình duyệt không lưu được tiến độ. Giữ trang mở để xem kết quả.',
    );
  }, []);

  return { events, status, record };
}
