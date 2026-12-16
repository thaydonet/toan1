export const MAX_TAB_VIOLATIONS = 3;
export const TAB_VIOLATION_COOLDOWN_MS = 1_000;
export const BLUR_GRACE_MS = 180;

export type SubmitReason = 'manual' | 'timeout' | 'tab_violation';

export interface TabViolationNotice {
  count: number;
  maxViolations: number;
  remaining: number;
  autoSubmitted: boolean;
  severity: 'warning' | 'final-warning' | 'auto-submitted';
  title: string;
  message: string;
  actionLabel: string;
}

export interface TabViolationEvaluation {
  nextCount: number;
  shouldAutoSubmit: boolean;
  notice: TabViolationNotice;
}

export function evaluateTabViolation(
  currentCount: number,
  maxViolations = MAX_TAB_VIOLATIONS,
): TabViolationEvaluation {
  const safeMax = Math.max(1, Math.floor(maxViolations));
  const nextCount = Math.max(0, Math.floor(currentCount)) + 1;
  const remaining = Math.max(0, safeMax - nextCount);
  const shouldAutoSubmit = nextCount >= safeMax;

  if (shouldAutoSubmit) {
    return {
      nextCount,
      shouldAutoSubmit: true,
      notice: {
        count: nextCount,
        maxViolations: safeMax,
        remaining: 0,
        autoSubmitted: true,
        severity: 'auto-submitted',
        title: `Đã tự động nộp bài (vi phạm ${nextCount}/${safeMax})`,
        message: `Bạn đã rời khỏi màn hình làm bài ${nextCount} lần. Hệ thống đã khóa bài làm và tự động nộp bài của bạn.`,
        actionLabel: 'Xem kết quả bài thi',
      },
    };
  }

  if (remaining === 1) {
    return {
      nextCount,
      shouldAutoSubmit: false,
      notice: {
        count: nextCount,
        maxViolations: safeMax,
        remaining,
        autoSubmitted: false,
        severity: 'final-warning',
        title: `Cảnh báo lần cuối — Rời tab (${nextCount}/${safeMax})`,
        message:
          'Hệ thống phát hiện bạn vừa rời khỏi màn hình làm bài. Nếu rời tab thêm 1 lần nữa, bài thi sẽ tự động nộp ngay lập tức!',
        actionLabel: 'Tôi đã hiểu, quay lại làm bài',
      },
    };
  }

  return {
    nextCount,
    shouldAutoSubmit: false,
    notice: {
      count: nextCount,
      maxViolations: safeMax,
      remaining,
      autoSubmitted: false,
      severity: 'warning',
      title: `Cảnh báo rời khỏi màn hình thi (${nextCount}/${safeMax})`,
      message: `Vui lòng không chuyển tab hoặc ứng dụng để tra cứu tài liệu. Bạn còn ${remaining} lần cảnh báo trước khi hệ thống tự động nộp bài.`,
      actionLabel: 'Tôi đã hiểu, tiếp tục làm bài',
    },
  };
}

export interface PullToRefreshInput {
  scrollTop: number;
  deltaY: number;
  deltaX: number;
  hasScrolledAncestor: boolean;
}

export function shouldBlockPullToRefresh(input: PullToRefreshInput): boolean {
  return (
    input.scrollTop <= 0 &&
    input.deltaY > 0 &&
    input.deltaY > input.deltaX &&
    !input.hasScrolledAncestor
  );
}
