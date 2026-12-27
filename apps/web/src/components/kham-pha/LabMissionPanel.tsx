import { useEffect, useRef, useState } from 'react';
import type { ExperienceManifest } from '@toan1/experience-sdk';
import {
  DISCOVERY_PROGRESS_EVENT,
  completeDiscoveryFormat,
  isDiscoveryCompleted,
  readDiscoveryProgress,
} from '../../lib/kham-pha/passport';

export interface LabMission {
  id: string;
  title: string;
  hint: string;
  completed: boolean;
}

export function LabMissionPanel({
  manifest,
  missions,
}: {
  manifest: ExperienceManifest;
  missions: readonly LabMission[];
}) {
  const [achievedIds, setAchievedIds] = useState<string[]>([]);
  const [passportDone, setPassportDone] = useState(false);
  const awardedRef = useRef(false);

  // Sync passport completion state with localStorage
  useEffect(() => {
    const sync = () => {
      const done = isDiscoveryCompleted(readDiscoveryProgress(), 'lab', manifest.id);
      setPassportDone(done);
      if (done) awardedRef.current = true;
    };
    sync();
    window.addEventListener(DISCOVERY_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISCOVERY_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [manifest.id]);

  // Permanently latch any mission once achieved during this session
  useEffect(() => {
    const newlyCompleted = missions
      .filter((m) => m.completed && !achievedIds.includes(m.id))
      .map((m) => m.id);
    if (newlyCompleted.length > 0) {
      setAchievedIds((prev) => [...new Set([...prev, ...newlyCompleted])]);
    }
  }, [missions, achievedIds]);

  const doneCount = missions.filter((m) => achievedIds.includes(m.id) || m.completed).length;
  const allDone = missions.length > 0 && doneCount === missions.length;

  // Auto-award Discovery Passport once all missions are completed
  useEffect(() => {
    if (!allDone || passportDone || awardedRef.current) return;
    awardedRef.current = true;
    const grades = manifest.grades?.length ? manifest.grades : [1];
    for (const grade of grades) {
      completeDiscoveryFormat(grade, 'lab', manifest.id, { stars: 3, coins: 15 });
    }
    setPassportDone(true);
  }, [allDone, passportDone, manifest.grades, manifest.id]);

  const firstPending = missions.find((m) => !achievedIds.includes(m.id) && !m.completed);

  return (
    <section className="kp-mission-panel" aria-label="Nhiệm vụ khám phá">
      <div className="kp-mission-panel__header">
        <strong>
          🎯 Nhiệm vụ Khám phá ({doneCount}/{missions.length})
        </strong>
        {passportDone || allDone ? (
          <span className="badge badge--accent">🏅 Đã mở khóa +3 ⭐ · +15 xu</span>
        ) : (
          <span className="badge badge--success">Hoàn thành đủ để tự nhận +3 ⭐</span>
        )}
      </div>

      <ul className="kp-mission-list">
        {missions.map((mission) => {
          const isDone = achievedIds.includes(mission.id) || mission.completed;
          return (
            <li
              key={mission.id}
              className={`kp-mission-item ${isDone ? 'kp-mission-item--done' : ''}`}
            >
              <span className="kp-mission-icon" aria-hidden="true">
                {isDone ? '✅' : '○'}
              </span>
              <span className="kp-mission-title">{mission.title}</span>
            </li>
          );
        })}
      </ul>

      {firstPending && (
        <p className="kp-mission-hint">
          💡 <strong>Gợi ý tiếp theo:</strong> {firstPending.hint}
        </p>
      )}
    </section>
  );
}
