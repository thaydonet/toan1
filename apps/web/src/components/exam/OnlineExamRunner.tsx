import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ExamDraft,
  PublicExamSummary,
  SubmissionAttempt,
  SubmissionResult,
} from '@toan1/shared';
import type { PrimaryPeriodicExamEntry } from '../../lib/hoc-toan/periodic-exams';
import { ApiError, apiRequest } from '../../lib/api-client';
import { useAuth } from '../../lib/auth';
import {
  BLUR_GRACE_MS,
  MAX_TAB_VIOLATIONS,
  TAB_VIOLATION_COOLDOWN_MS,
  evaluateTabViolation,
  isAntiCheatEnabled,
  isBlockedExamShortcut,
  isEditableTarget,
  shouldBlockPullToRefresh,
  type SubmitReason,
  type TabViolationNotice,
} from '../../lib/exam/antiCheat';
import { applyExamSeoToDocument, buildExamSeoMeta } from '../../lib/exam/examSeo';
import ExamWorkspace from './ExamWorkspace';

const DRAFT_DEBOUNCE_MS = 10_000;
const DRAFT_DEBOUNCE_JITTER_MS = 4_000;
const DRAFT_SYNC_INTERVAL_MS = 45_000;
const DRAFT_SYNC_INTERVAL_JITTER_MS = 20_000;
const ONLINE_RECONNECT_MIN_JITTER_MS = 500;
const ONLINE_RECONNECT_MAX_JITTER_MS = 3_500;
const AUTO_SUBMIT_MAX_JITTER_MS = 3_500;
const SUBMIT_RETRY_DELAYS_MS = [800, 1_800, 3_200] as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function isTransientSubmitError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 0 || err.status === 429 || err.status >= 500);
}

async function runWithTransientRetry<T>(
  action: () => Promise<T>,
  onRetry?: (attemptNumber: number, totalTries: number) => void,
): Promise<T> {
  const totalTries = SUBMIT_RETRY_DELAYS_MS.length + 1;
  for (let idx = 0; idx < totalTries; idx += 1) {
    try {
      return await action();
    } catch (err) {
      const baseDelay = SUBMIT_RETRY_DELAYS_MS[idx];
      if (baseDelay === undefined || !isTransientSubmitError(err)) {
        throw err;
      }
      onRetry?.(idx + 2, totalTries);
      await sleep(baseDelay + Math.floor(Math.random() * 400));
    }
  }
  throw new Error('Không thể kết nối máy chủ.');
}

function emptyDraft(): ExamDraft {
  return { answers: {}, studentName: '', studentEmail: '', studentClass: '', studentCode: '' };
}

function attemptKey(examId: string, owner: string): string {
  return `toan1:exam_attempt:${examId}:${owner}`;
}

function localDraftKey(attemptId: string): string {
  return `toan1:exam_draft:${attemptId}`;
}

export function OnlineExamRunner() {
  const { user, loading: authLoading } = useAuth();
  const owner = user?.id || 'guest';

  const [exam, setExam] = useState<PublicExamSummary | null>(null);
  const [attempt, setAttempt] = useState<SubmissionAttempt | null>(null);
  const [draft, setDraft] = useState<ExamDraft>(emptyDraft);
  const draftRef = useRef(draft);
  const revisionRef = useRef(0);
  const dirtyRef = useRef(false);

  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const flushingRef = useRef(false);
  const pendingFlushRef = useRef(false);
  const [error, setError] = useState('');
  const [saveStatus, setSaveStatus] = useState('Chưa bắt đầu');
  const [remaining, setRemaining] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [conflict, setConflict] = useState<ExamDraft | null>(null);
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const autoSubmitted = useRef(false);
  const clock = useRef({ server: 0, local: 0 });
  const [reloadNonce, setReloadNonce] = useState(0);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const tabSwitchRef = useRef(0);
  const [violationWarning, setViolationWarning] = useState<TabViolationNotice | null>(null);
  const [autoSubmitReason, setAutoSubmitReason] = useState<SubmitReason | null>(null);
  const [violationLocked, setViolationLocked] = useState(false);
  const isAwayRef = useRef(false);
  const lastViolationAtRef = useRef(0);
  const blurTimerRef = useRef<number | null>(null);
  const filePickerOpenRef = useRef(false);
  const filePickerResetTimerRef = useRef<number | null>(null);
  const filePickerReleaseTimerRef = useRef<number | null>(null);
  const localPeriodicEntryRef = useRef<PrimaryPeriodicExamEntry | null>(null);

  const clearFilePickerTimers = useCallback(() => {
    if (filePickerResetTimerRef.current !== null) {
      window.clearTimeout(filePickerResetTimerRef.current);
      filePickerResetTimerRef.current = null;
    }
    if (filePickerReleaseTimerRef.current !== null) {
      window.clearTimeout(filePickerReleaseTimerRef.current);
      filePickerReleaseTimerRef.current = null;
    }
  }, []);

  const markFilePickerActive = useCallback(() => {
    clearFilePickerTimers();
    filePickerOpenRef.current = true;
    filePickerResetTimerRef.current = window.setTimeout(() => {
      filePickerResetTimerRef.current = null;
      filePickerOpenRef.current = false;
    }, 60_000);
  }, [clearFilePickerTimers]);

  useEffect(() => () => clearFilePickerTimers(), [clearFilePickerTimers]);

  const readSlugFromUrl = () => {
    if (typeof window === 'undefined') return { slug: '', source: '' };
    const params = new URLSearchParams(window.location.search);
    return {
      slug: params.get('slug')?.trim() || params.get('de')?.trim() || '',
      source: params.get('source')?.trim() ?? '',
    };
  };

  const persistLocalDraft = (
    attemptId: string,
    nextDraft: ExamDraft,
    revision: number,
    dirty: boolean,
  ) => {
    try {
      window.localStorage.setItem(
        localDraftKey(attemptId),
        JSON.stringify({ draft: nextDraft, revision, dirty }),
      );
    } catch {
      /* ignore storage errors */
    }
  };

  const applyAttempt = useCallback(
    (next: SubmissionAttempt, fallbackDraft?: ExamDraft, isOfficial?: boolean) => {
      let recovered = next.draft || fallbackDraft || emptyDraft();
      let hasConflict: ExamDraft | null = null;

      if (next.submitted) {
        try {
          window.localStorage.removeItem(localDraftKey(next.attemptId));
        } catch {
          /* ignore */
        }
      } else {
        try {
          const rawLocal = window.localStorage.getItem(localDraftKey(next.attemptId));
          if (rawLocal) {
            const parsed = JSON.parse(rawLocal) as {
              draft?: ExamDraft;
              revision?: number;
              dirty?: boolean;
            };
            if (parsed?.draft) {
              if (parsed.revision === next.draftRevision) {
                recovered = parsed.draft;
              } else if (parsed.dirty) {
                hasConflict = parsed.draft;
              }
            }
          }
        } catch {
          /* ignore */
        }
      }

      const attemptAntiCheat = isAntiCheatEnabled({
        isOfficialExam: isOfficial ?? next.practiceMode !== true,
        practiceMode: next.practiceMode,
      });

      if (next.practiceMode) {
        recovered = {
          ...recovered,
          studentName: draftRef.current.studentName,
          studentClass: draftRef.current.studentClass,
        };
      }

      revisionRef.current = next.draftRevision;
      dirtyRef.current = false;
      draftRef.current = recovered;
      setDraft(recovered);
      setConflict(hasConflict);
      setAttempt(next);
      setResult(next.result ?? null);
      setPending(false);

      const nextTabCount = attemptAntiCheat ? (next.tabSwitchCount ?? 0) : 0;
      const shouldLockForViolation =
        attemptAntiCheat && !next.submitted && nextTabCount >= MAX_TAB_VIOLATIONS;
      tabSwitchRef.current = nextTabCount;
      setTabSwitchCount(nextTabCount);
      setViolationWarning(null);
      setAutoSubmitReason(shouldLockForViolation ? 'tab_violation' : null);
      setViolationLocked(shouldLockForViolation);
      isAwayRef.current = false;
      lastViolationAtRef.current = 0;
      clock.current = { server: next.serverTime, local: Date.now() };
      setRemaining(
        next.deadlineAt === null ? null : Math.max(0, next.deadlineAt - next.serverTime),
      );
      autoSubmitted.current = shouldLockForViolation;
      setMarked(new Set());
      setSaveStatus(next.practiceMode ? 'Chế độ thực hành (không lưu D1)' : 'Đã đồng bộ lượt thi');
    },
    [],
  );

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const { slug, source } = readSlugFromUrl();
    if (!slug) {
      setError('Thiếu mã đề thi (?slug=...). Vui lòng quay lại danh sách đề.');
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      setError('');
      localPeriodicEntryRef.current = null;
      try {
        const looksPeriodic =
          source === 'periodic' ||
          /^lop-[1-5]-(giua-hoc-ki-[12]|cuoi-hoc-ki-1|cuoi-nam)$/.test(slug);
        if (looksPeriodic) {
          const periodicMod = await import('../../lib/hoc-toan/periodic-exams');
          if (!active) return;
          const entry = periodicMod.findPeriodicExamBySlug(slug);
          if (entry) {
            localPeriodicEntryRef.current = entry;
            setExam(periodicMod.periodicExamToPublicSummary(entry));
            const initial = emptyDraft();
            setDraft(initial);
            draftRef.current = initial;
            setSaveStatus('Đề kiểm tra định kì Tiểu học (chấm điểm trực tiếp)');
            return;
          }
          if (source === 'periodic') {
            setError('Không tìm thấy đề kiểm tra định kì Tiểu học.');
            return;
          }
        }

        const res = await apiRequest<{ exam: PublicExamSummary }>(
          `/api/v1/exams/${encodeURIComponent(slug)}`,
        );
        if (!active) return;
        setExam(res.exam);

        const initial: ExamDraft = res.exam.isOfficialExam
          ? {
              answers: {},
              studentName: user?.fullName || '',
              studentEmail: user?.email || '',
              studentClass: user?.studentClass || '',
              studentCode: user?.studentCode || '',
            }
          : emptyDraft();
        setDraft(initial);
        draftRef.current = initial;

        if (res.exam.isOfficialExam) {
          const savedRaw = window.sessionStorage.getItem(attemptKey(res.exam.id, owner));
          if (savedRaw) {
            const saved = JSON.parse(savedRaw) as { attemptId?: string; attemptToken?: string };
            if (saved.attemptId && saved.attemptToken) {
              const resumeRes = await apiRequest<{ attempt: SubmissionAttempt }>(
                `/api/v1/exams/${res.exam.id}/attempts`,
                {
                  method: 'POST',
                  body: {
                    attemptId: saved.attemptId,
                    attemptToken: saved.attemptToken,
                    studentName: initial.studentName || 'Học sinh',
                    studentEmail: initial.studentEmail,
                    studentClass: initial.studentClass || '12A',
                    studentCode: initial.studentCode || '',
                    fresh: false,
                  },
                },
              );
              if (active) applyAttempt(resumeRes.attempt, initial, res.exam.isOfficialExam);
            }
          }
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không tải được đề thi.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [
    authLoading,
    owner,
    user?.email,
    user?.fullName,
    user?.studentClass,
    user?.studentCode,
    reloadNonce,
    applyAttempt,
  ]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (exam) {
      const meta = buildExamSeoMeta(exam, {
        isPeriodic: localPeriodicEntryRef.current !== null,
      });
      applyExamSeoToDocument(document, meta);
      return;
    }
    if (!loading && error) {
      applyExamSeoToDocument(document, null);
    }
  }, [exam, loading, error]);

  const flushDraft = useCallback(async () => {
    if (
      !attempt ||
      attempt.practiceMode ||
      result ||
      !dirtyRef.current ||
      busyRef.current ||
      flushingRef.current
    ) {
      return;
    }
    flushingRef.current = true;
    try {
      const res = await apiRequest<{ revision: number }>(
        `/api/v1/exam-attempts/${attempt.attemptId}/draft`,
        {
          method: 'POST',
          body: {
            attemptToken: attempt.attemptToken,
            answers: draftRef.current.answers,
            studentName: draftRef.current.studentName,
            studentEmail: draftRef.current.studentEmail,
            studentClass: draftRef.current.studentClass,
            studentCode: draftRef.current.studentCode,
            tabSwitchCount: tabSwitchRef.current,
            revision: revisionRef.current,
          },
        },
      );
      revisionRef.current = res.revision;
      dirtyRef.current = false;
      persistLocalDraft(attempt.attemptId, draftRef.current, res.revision, false);
      setSaveStatus('Đã lưu trên máy chủ D1');
    } catch (err) {
      setSaveStatus(`Chưa đồng bộ: ${err instanceof Error ? err.message : 'Lỗi mạng'}`);
    } finally {
      flushingRef.current = false;
      if (pendingFlushRef.current) {
        pendingFlushRef.current = false;
        void flushDraft();
      }
    }
  }, [attempt, result]);

  useEffect(() => {
    if (!attempt || attempt.practiceMode || result || conflict) return;
    const delayMs = DRAFT_DEBOUNCE_MS + Math.floor(Math.random() * DRAFT_DEBOUNCE_JITTER_MS);
    const debounce = window.setTimeout(() => void flushDraft(), delayMs);
    return () => {
      window.clearTimeout(debounce);
    };
  }, [attempt, draft, result, conflict, flushDraft]);

  useEffect(() => {
    if (!attempt || attempt.practiceMode || result || conflict) return;
    let reconnectTimer: number | null = null;
    const onOnline = () => {
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      const jitter =
        ONLINE_RECONNECT_MIN_JITTER_MS +
        Math.floor(
          Math.random() * (ONLINE_RECONNECT_MAX_JITTER_MS - ONLINE_RECONNECT_MIN_JITTER_MS),
        );
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        void flushDraft();
      }, jitter);
    };
    const intervalMs =
      DRAFT_SYNC_INTERVAL_MS + Math.floor(Math.random() * DRAFT_SYNC_INTERVAL_JITTER_MS);
    const interval = window.setInterval(() => void flushDraft(), intervalMs);
    window.addEventListener('online', onOnline);
    return () => {
      window.clearInterval(interval);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      window.removeEventListener('online', onOnline);
    };
  }, [attempt, result, conflict, flushDraft]);

  const antiCheatEnabled = isAntiCheatEnabled({
    isOfficialExam: exam?.isOfficialExam,
    practiceMode: attempt?.practiceMode,
  });
  const examActive = Boolean(attempt && !result);
  const officialExamActive = Boolean(examActive && antiCheatEnabled);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    if (examActive) {
      html.classList.add('exam-in-progress');
      body.classList.add('exam-in-progress');
    } else {
      html.classList.remove('exam-in-progress');
      body.classList.remove('exam-in-progress');
    }
    return () => {
      html.classList.remove('exam-in-progress');
      body.classList.remove('exam-in-progress');
    };
  }, [examActive]);

  useEffect(() => {
    let startPoint: { x: number; y: number } | null = null;

    const hasScrolledAncestor = (target: EventTarget | null): boolean => {
      let node = target instanceof Element ? target : null;
      while (node && node !== document.body && node !== document.documentElement) {
        const style = window.getComputedStyle(node);
        const overflowY = style.overflowY;
        if (
          (overflowY === 'auto' || overflowY === 'scroll') &&
          node.scrollHeight > node.clientHeight &&
          node.scrollTop > 0
        ) {
          return true;
        }
        node = node.parentElement;
      }
      return false;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        startPoint = null;
        return;
      }
      const touch = e.touches[0]!;
      startPoint = { x: touch.clientX, y: touch.clientY };
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!startPoint || e.touches.length !== 1) return;
      const touch = e.touches[0]!;
      const deltaY = touch.clientY - startPoint.y;
      const deltaX = Math.abs(touch.clientX - startPoint.x);
      const scrollTop =
        window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      if (
        e.cancelable &&
        shouldBlockPullToRefresh({
          scrollTop,
          deltaY,
          deltaX,
          hasScrolledAncestor: hasScrolledAncestor(e.target),
        })
      ) {
        e.preventDefault();
      }
    };

    const resetTouch = () => {
      startPoint = null;
    };

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', resetTouch, { passive: true });
    document.addEventListener('touchcancel', resetTouch, { passive: true });
    return () => {
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', resetTouch);
      document.removeEventListener('touchcancel', resetTouch);
    };
  }, []);

  useEffect(() => {
    if (!officialExamActive) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [officialExamActive]);

  useEffect(() => {
    if (!officialExamActive) return;

    const blockIfNotEditable = (e: Event) => {
      if (!isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlockedExamShortcut(e)) {
        e.preventDefault();
      }
    };

    document.addEventListener('copy', blockIfNotEditable);
    document.addEventListener('cut', blockIfNotEditable);
    document.addEventListener('contextmenu', blockIfNotEditable);
    document.addEventListener('dragstart', blockIfNotEditable);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('copy', blockIfNotEditable);
      document.removeEventListener('cut', blockIfNotEditable);
      document.removeEventListener('contextmenu', blockIfNotEditable);
      document.removeEventListener('dragstart', blockIfNotEditable);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [officialExamActive]);

  const submitNow = useCallback(
    async (reason: SubmitReason = 'manual') => {
      if (!attempt || result || busyRef.current || (conflict && reason !== 'tab_violation')) return;
      busyRef.current = true;
      setBusy(true);
      setError('');
      setPending(true);
      try {
        if (reason === 'tab_violation') {
          setSaveStatus('Vi phạm rời tab 3 lần — đang tự động nộp bài...');
        } else if (reason === 'timeout') {
          setSaveStatus('Hết giờ — đang đồng bộ và nộp bài...');
          const jitterMs = Math.floor(Math.random() * AUTO_SUBMIT_MAX_JITTER_MS);
          if (jitterMs > 0) {
            await sleep(jitterMs);
          }
        }

        const notifyRetry = (attemptNo: number, total: number) => {
          setSaveStatus(`Máy chủ đang bận, tự động gửi lại (${attemptNo}/${total})...`);
        };

        const doneStatus = (defaultStatus: string) =>
          reason === 'tab_violation'
            ? 'Đã tự động nộp bài do rời tab 3 lần'
            : reason === 'timeout'
              ? 'Đã tự động nộp bài khi hết giờ'
              : defaultStatus;

        if (localPeriodicEntryRef.current) {
          const periodicMod = await import('../../lib/hoc-toan/periodic-exams');
          const graded = periodicMod.gradeLocalPeriodicAttempt(
            localPeriodicEntryRef.current,
            draftRef.current.answers,
            attempt.startedAt,
          );
          setResult(graded);
          setPending(false);
          setSaveStatus(doneStatus('Đã chấm điểm đề định kì Tiểu học'));
          return;
        }

        if (attempt.practiceMode && exam) {
          const res = await runWithTransientRetry(
            () =>
              apiRequest<{ result: SubmissionResult }>(`/api/v1/exams/${exam.id}/practice-grade`, {
                method: 'POST',
                body: {
                  answers: draftRef.current.answers,
                  practiceMeta: attempt.practiceMeta ?? [],
                  startedAt: attempt.startedAt,
                  ...(attempt.attemptToken ? { practiceToken: attempt.attemptToken } : {}),
                },
              }),
            notifyRetry,
          );
          setResult(res.result);
          setPending(false);
          setSaveStatus(doneStatus('Đã chấm điểm thực hành (không lưu D1)'));
          return;
        }

        const res = await runWithTransientRetry(
          () =>
            apiRequest<{ result: SubmissionResult }>(
              `/api/v1/exam-attempts/${attempt.attemptId}/submit`,
              {
                method: 'POST',
                body: {
                  attemptToken: attempt.attemptToken,
                  answers: draftRef.current.answers,
                  studentName: draftRef.current.studentName,
                  studentEmail: draftRef.current.studentEmail,
                  studentClass: draftRef.current.studentClass,
                  studentCode: draftRef.current.studentCode,
                  tabSwitchCount: tabSwitchRef.current,
                },
              },
            ),
          notifyRetry,
        );
        setResult(res.result);
        setPending(false);
        setSaveStatus(doneStatus('Đã nộp bài thành công'));
        try {
          window.localStorage.removeItem(localDraftKey(attempt.attemptId));
        } catch {
          /* ignore */
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không nộp được bài. Bấm Gửi lại bài.');
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [attempt, exam, result, conflict],
  );

  useEffect(() => {
    if (!officialExamActive) return;

    const clearBlurTimer = () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
    };

    const recordViolation = () => {
      if (busyRef.current || autoSubmitted.current || isAwayRef.current || conflict) return;
      const now = Date.now();
      if (now - lastViolationAtRef.current < TAB_VIOLATION_COOLDOWN_MS) {
        isAwayRef.current = true;
        return;
      }

      isAwayRef.current = true;
      lastViolationAtRef.current = now;

      const { nextCount, shouldAutoSubmit, notice } = evaluateTabViolation(
        tabSwitchRef.current,
        MAX_TAB_VIOLATIONS,
      );
      tabSwitchRef.current = nextCount;
      setTabSwitchCount(nextCount);
      setViolationWarning(notice);

      dirtyRef.current = true;
      if (!shouldAutoSubmit) {
        if (flushingRef.current) {
          pendingFlushRef.current = true;
        } else {
          void flushDraft();
        }
      }

      if (shouldAutoSubmit) {
        autoSubmitted.current = true;
        setViolationLocked(true);
        setAutoSubmitReason('tab_violation');
        void submitNow('tab_violation');
      }
    };

    const scheduleFilePickerRelease = () => {
      if (!filePickerOpenRef.current) return;
      if (filePickerResetTimerRef.current !== null) {
        window.clearTimeout(filePickerResetTimerRef.current);
        filePickerResetTimerRef.current = null;
      }
      if (filePickerReleaseTimerRef.current !== null) {
        window.clearTimeout(filePickerReleaseTimerRef.current);
      }
      filePickerReleaseTimerRef.current = window.setTimeout(() => {
        filePickerReleaseTimerRef.current = null;
        filePickerOpenRef.current = false;
      }, 400);
    };

    const onVisibility = () => {
      if (document.hidden) {
        clearBlurTimer();
        if (filePickerOpenRef.current) return;
        recordViolation();
      } else {
        clearBlurTimer();
        isAwayRef.current = false;
        scheduleFilePickerRelease();
      }
    };

    const onBlur = () => {
      if (isAwayRef.current || document.hidden || filePickerOpenRef.current) return;
      clearBlurTimer();
      blurTimerRef.current = window.setTimeout(() => {
        blurTimerRef.current = null;
        if (
          !document.hasFocus() &&
          !document.hidden &&
          !isAwayRef.current &&
          !filePickerOpenRef.current
        ) {
          recordViolation();
        }
      }, BLUR_GRACE_MS);
    };

    const onFocus = () => {
      clearBlurTimer();
      isAwayRef.current = false;
      scheduleFilePickerRelease();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      clearBlurTimer();
      clearFilePickerTimers();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [officialExamActive, conflict, flushDraft, submitNow, clearFilePickerTimers]);

  useEffect(() => {
    if (
      !officialExamActive ||
      !violationLocked ||
      autoSubmitReason !== 'tab_violation' ||
      busyRef.current
    ) {
      return;
    }
    void submitNow('tab_violation');
  }, [officialExamActive, violationLocked, autoSubmitReason, submitNow]);

  useEffect(() => {
    if (!attempt || attempt.deadlineAt === null || result) return;
    const tick = () => {
      const now = clock.current.server + (Date.now() - clock.current.local) / 1000;
      const left = Math.max(0, Math.ceil(attempt.deadlineAt! - now));
      setRemaining(left);
      if (left === 0 && !autoSubmitted.current && !conflict) {
        autoSubmitted.current = true;
        setAutoSubmitReason('timeout');
        void submitNow('timeout');
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [attempt, result, conflict, submitNow]);

  const beginAttempt = async (fresh = false) => {
    if (!exam || busyRef.current) return;
    if (localPeriodicEntryRef.current) {
      busyRef.current = true;
      setBusy(true);
      setError('');
      try {
        const periodicMod = await import('../../lib/hoc-toan/periodic-exams');
        const localAttempt = periodicMod.buildLocalPeriodicAttempt(localPeriodicEntryRef.current);
        applyAttempt(localAttempt, undefined, false);
        setSaveStatus('Đề định kì Tiểu học · Chấm điểm ngay khi nộp');
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
      return;
    }
    if (exam.isOfficialExam) {
      if (
        !draftRef.current.studentName.trim() ||
        !draftRef.current.studentCode.trim() ||
        !draftRef.current.studentClass.trim()
      ) {
        setError('Vui lòng nhập đầy đủ họ tên, số báo danh (STT) và lớp trước khi bắt đầu.');
        return;
      }
    }
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const res = await runWithTransientRetry(
        () =>
          apiRequest<{ attempt: SubmissionAttempt }>(`/api/v1/exams/${exam.id}/attempts`, {
            method: 'POST',
            body: {
              password: password || undefined,
              studentName: exam.isOfficialExam ? draftRef.current.studentName.trim() : '',
              studentEmail: exam.isOfficialExam
                ? draftRef.current.studentEmail.trim() || user?.email || ''
                : '',
              studentClass: exam.isOfficialExam ? draftRef.current.studentClass.trim() : '',
              studentCode: exam.isOfficialExam ? draftRef.current.studentCode.trim() : '',
              fresh,
            },
          }),
        (attemptNo, total) => {
          setSaveStatus(`Phòng thi đang đông, tự động thử lại (${attemptNo}/${total})...`);
        },
      );
      if (!res.attempt.practiceMode) {
        window.sessionStorage.setItem(
          attemptKey(exam.id, owner),
          JSON.stringify({
            attemptId: res.attempt.attemptId,
            attemptToken: res.attempt.attemptToken,
          }),
        );
      }
      setPassword('');
      applyAttempt(res.attempt, undefined, exam.isOfficialExam);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể bắt đầu bài thi.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const updateDraft = (next: ExamDraft) => {
    draftRef.current = next;
    setDraft(next);
    if (attempt?.practiceMode || exam?.isOfficialExam === false) {
      setSaveStatus('Chế độ thực hành (không lưu D1)');
      return;
    }
    dirtyRef.current = true;
    setSaveStatus('Đã lưu trên thiết bị; đang đồng bộ...');
    if (attempt) {
      persistLocalDraft(attempt.attemptId, next, revisionRef.current, true);
    }
  };

  const handleChoose = (id: string, value: string) => {
    updateDraft({
      ...draftRef.current,
      answers: { ...draftRef.current.answers, [id]: value },
    });
  };

  const handleTransformAnswer = (id: string, updater: (current: string) => string) => {
    const prev = draftRef.current.answers[id] ?? '';
    const nextValue = updater(prev);
    if (nextValue === prev) return;
    updateDraft({
      ...draftRef.current,
      answers: { ...draftRef.current.answers, [id]: nextValue },
    });
  };

  const handleChooseBoolean = (id: string, key: string, value: string) => {
    const current = draftRef.current.answers[id] ?? '';
    const map = new Map<string, string>();
    for (const part of current.split(',').filter(Boolean)) {
      const [k, v] = part.split(':');
      if (k && v) map.set(k, v);
    }
    map.set(key, value);
    const serialized = ['a', 'b', 'c', 'd']
      .filter((k) => map.has(k))
      .map((k) => `${k}:${map.get(k)}`)
      .join(',');
    handleChoose(id, serialized);
  };

  const handleConflict = (useLocal: boolean) => {
    if (!conflict || !attempt) return;
    const chosen = useLocal ? conflict : attempt.draft || emptyDraft();
    draftRef.current = chosen;
    setDraft(chosen);
    setConflict(null);
    dirtyRef.current = useLocal;
    persistLocalDraft(attempt.attemptId, chosen, revisionRef.current, useLocal);
  };

  return (
    <ExamWorkspace
      exam={exam}
      attempt={attempt}
      draft={draft}
      result={result}
      loading={loading}
      busy={busy}
      locked={Boolean(result) || busy || Boolean(conflict) || violationLocked}
      error={error}
      password={password}
      saveStatus={saveStatus}
      remaining={remaining}
      pending={pending}
      conflict={conflict}
      marked={marked}
      tabSwitchCount={tabSwitchCount}
      maxTabViolations={MAX_TAB_VIOLATIONS}
      antiCheatEnabled={antiCheatEnabled}
      violationWarning={violationWarning}
      autoSubmitReason={autoSubmitReason}
      onDismissViolationWarning={() => setViolationWarning(null)}
      onPassword={setPassword}
      onStudent={(field, value) => updateDraft({ ...draftRef.current, [field]: value })}
      onBegin={(fresh) => void beginAttempt(fresh)}
      onSubmit={() => void submitNow(violationLocked ? 'tab_violation' : 'manual')}
      onRetry={() => setReloadNonce((n) => n + 1)}
      onConflict={handleConflict}
      onChoose={handleChoose}
      onTransformAnswer={handleTransformAnswer}
      onChooseBoolean={handleChooseBoolean}
      onFilePickerActive={markFilePickerActive}
      onMark={(id) =>
        setMarked((prev) => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        })
      }
    />
  );
}
