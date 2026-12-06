import { describe, expect, it } from 'vitest';
import {
  createHistory,
  pushHistory,
  redoHistory,
  resetHistory,
  undoHistory,
} from './undo-history.js';

describe('undo-history', () => {
  it('supports push, undo, redo, branch clearing, and bounded history', () => {
    let h = createHistory(1);
    h = pushHistory(h, 2);
    h = pushHistory(h, 3);

    expect(h.present).toBe(3);
    expect(h.past).toEqual([1, 2]);

    h = undoHistory(h);
    expect(h.present).toBe(2);
    expect(h.future).toEqual([3]);

    h = redoHistory(h);
    expect(h.present).toBe(3);

    h = undoHistory(h);
    h = pushHistory(h, 99);
    expect(h.present).toBe(99);
    expect(h.future).toEqual([]);

    for (let i = 0; i < 40; i += 1) {
      h = pushHistory(h, i, 10);
    }
    expect(h.past).toHaveLength(10);

    const reset = resetHistory(1);
    expect(reset.past).toEqual([]);
    expect(reset.future).toEqual([]);
    expect(reset.present).toBe(1);
  });
});
