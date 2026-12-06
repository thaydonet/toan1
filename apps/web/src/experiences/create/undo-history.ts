export interface HistoryState<T> {
  past: readonly T[];
  present: T;
  future: readonly T[];
}

export const MAX_UNDO_STEPS = 30;

export function createHistory<T>(initial: T): HistoryState<T> {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function pushHistory<T>(
  state: HistoryState<T>,
  nextPresent: T,
  maxSteps = MAX_UNDO_STEPS,
): HistoryState<T> {
  const past = [...state.past, state.present].slice(-maxSteps);
  return {
    past,
    present: nextPresent,
    future: [],
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1]!;
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const [next, ...rest] = state.future;
  return {
    past: [...state.past, state.present].slice(-MAX_UNDO_STEPS),
    present: next!,
    future: rest,
  };
}

export function resetHistory<T>(initial: T): HistoryState<T> {
  return createHistory(initial);
}
