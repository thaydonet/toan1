import { describe, expect, it } from 'vitest';
import {
  MAX_TAB_VIOLATIONS,
  evaluateTabViolation,
  shouldBlockPullToRefresh,
} from './antiCheat';

describe('evaluateTabViolation', () => {
  it('returns warning on first violation', () => {
    const res = evaluateTabViolation(0);
    expect(res.nextCount).toBe(1);
    expect(res.shouldAutoSubmit).toBe(false);
    expect(res.notice.severity).toBe('warning');
    expect(res.notice.remaining).toBe(2);
    expect(res.notice.maxViolations).toBe(MAX_TAB_VIOLATIONS);
    expect(res.notice.title).toContain('1/3');
  });

  it('returns final warning on second violation', () => {
    const res = evaluateTabViolation(1);
    expect(res.nextCount).toBe(2);
    expect(res.shouldAutoSubmit).toBe(false);
    expect(res.notice.severity).toBe('final-warning');
    expect(res.notice.remaining).toBe(1);
    expect(res.notice.title).toContain('2/3');
  });

  it('triggers auto-submit on third violation', () => {
    const res = evaluateTabViolation(2);
    expect(res.nextCount).toBe(3);
    expect(res.shouldAutoSubmit).toBe(true);
    expect(res.notice.autoSubmitted).toBe(true);
    expect(res.notice.severity).toBe('auto-submitted');
    expect(res.notice.remaining).toBe(0);
    expect(res.notice.title).toContain('3/3');
  });

  it('keeps remaining at 0 and auto-submit true when count exceeds max', () => {
    const res = evaluateTabViolation(3);
    expect(res.nextCount).toBe(4);
    expect(res.shouldAutoSubmit).toBe(true);
    expect(res.notice.remaining).toBe(0);
    expect(res.notice.severity).toBe('auto-submitted');
  });
});

describe('shouldBlockPullToRefresh', () => {
  it('blocks downward pull when at page top without scrolled ancestor', () => {
    expect(
      shouldBlockPullToRefresh({
        scrollTop: 0,
        deltaY: 18,
        deltaX: 4,
        hasScrolledAncestor: false,
      }),
    ).toBe(true);
  });

  it('does not block when page is scrolled down', () => {
    expect(
      shouldBlockPullToRefresh({
        scrollTop: 24,
        deltaY: 18,
        deltaX: 4,
        hasScrolledAncestor: false,
      }),
    ).toBe(false);
  });

  it('does not block upward scroll or horizontal swipe', () => {
    expect(
      shouldBlockPullToRefresh({
        scrollTop: 0,
        deltaY: -12,
        deltaX: 2,
        hasScrolledAncestor: false,
      }),
    ).toBe(false);
    expect(
      shouldBlockPullToRefresh({
        scrollTop: 0,
        deltaY: 10,
        deltaX: 20,
        hasScrolledAncestor: false,
      }),
    ).toBe(false);
  });

  it('does not block when scrolling inside a scrolled child container', () => {
    expect(
      shouldBlockPullToRefresh({
        scrollTop: 0,
        deltaY: 18,
        deltaX: 4,
        hasScrolledAncestor: true,
      }),
    ).toBe(false);
  });
});
