import { describe, expect, it } from 'vitest';
import {
  MAX_TAB_VIOLATIONS,
  evaluateTabViolation,
  isAntiCheatEnabled,
  isBlockedExamShortcut,
  isEditableTarget,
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

describe('isAntiCheatEnabled', () => {
  it('enables anti-cheat strictly for non-practice official exams', () => {
    expect(isAntiCheatEnabled({ isOfficialExam: true })).toBe(true);
    expect(isAntiCheatEnabled({ isOfficialExam: true, practiceMode: false })).toBe(true);
    expect(isAntiCheatEnabled({ isOfficialExam: false })).toBe(false);
    expect(isAntiCheatEnabled({ isOfficialExam: false, practiceMode: false })).toBe(false);
    expect(isAntiCheatEnabled({ isOfficialExam: true, practiceMode: true })).toBe(false);
    expect(isAntiCheatEnabled({ isOfficialExam: undefined })).toBe(false);
    expect(isAntiCheatEnabled({})).toBe(false);
  });
});

describe('isEditableTarget and isBlockedExamShortcut', () => {
  const inputTarget = { tagName: 'INPUT' } as unknown as EventTarget;
  const textareaTarget = { tagName: 'TEXTAREA' } as unknown as EventTarget;
  const editableDiv = { tagName: 'DIV', isContentEditable: true } as unknown as EventTarget;
  const plainDiv = { tagName: 'DIV', isContentEditable: false } as unknown as EventTarget;

  it('detects editable targets accurately', () => {
    expect(isEditableTarget(inputTarget)).toBe(true);
    expect(isEditableTarget(textareaTarget)).toBe(true);
    expect(isEditableTarget(editableDiv)).toBe(true);
    expect(isEditableTarget(plainDiv)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });

  it('blocks DevTools, source, print, save, and non-editable copy/cut/select-all shortcuts', () => {
    expect(isBlockedExamShortcut({ key: 'F12' })).toBe(true);
    expect(isBlockedExamShortcut({ key: 'I', ctrlKey: true, shiftKey: true })).toBe(true);
    expect(isBlockedExamShortcut({ key: 'j', metaKey: true, shiftKey: true })).toBe(true);
    expect(isBlockedExamShortcut({ key: 'C', ctrlKey: true, shiftKey: true })).toBe(true);
    expect(isBlockedExamShortcut({ key: 'u', ctrlKey: true })).toBe(true);
    expect(isBlockedExamShortcut({ key: 'p', ctrlKey: true })).toBe(true);
    expect(isBlockedExamShortcut({ key: 's', metaKey: true })).toBe(true);

    expect(isBlockedExamShortcut({ key: 'c', ctrlKey: true, target: plainDiv })).toBe(true);
    expect(isBlockedExamShortcut({ key: 'x', ctrlKey: true, target: plainDiv })).toBe(true);
    expect(isBlockedExamShortcut({ key: 'a', metaKey: true, target: plainDiv })).toBe(true);

    expect(isBlockedExamShortcut({ key: 'c', ctrlKey: true, target: inputTarget })).toBe(false);
    expect(isBlockedExamShortcut({ key: 'x', ctrlKey: true, target: textareaTarget })).toBe(false);
    expect(isBlockedExamShortcut({ key: 'a', metaKey: true, target: editableDiv })).toBe(false);
    expect(isBlockedExamShortcut({ key: 'c', target: plainDiv })).toBe(false);
  });
});
