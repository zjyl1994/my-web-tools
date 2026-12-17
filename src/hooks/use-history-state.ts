import { useCallback, useReducer } from 'react';

const MAX_HISTORY_ENTRIES = 50;
const MAX_HISTORY_CHARS = 2_000_000;

type HistoryState<T> = {
  past: T[];
  present: T;
  future: T[];
};

type HistoryAction<T> =
  | { type: 'set'; value: T }
  | { type: 'undo' }
  | { type: 'redo' };

function trimPast<T>(past: T[]) {
  const next = past.slice(-MAX_HISTORY_ENTRIES);
  if (typeof next[0] !== 'string') {
    return next;
  }

  let totalChars = 0;
  let start = next.length;
  for (let index = next.length - 1; index >= 0; index -= 1) {
    const entry = next[index] as string;
    totalChars += entry.length;
    if (totalChars > MAX_HISTORY_CHARS && start < next.length) {
      break;
    }
    start = index;
  }
  return start > 0 ? next.slice(start) : next;
}

function historyReducer<T>(state: HistoryState<T>, action: HistoryAction<T>): HistoryState<T> {
  if (action.type === 'set') {
    if (Object.is(action.value, state.present)) {
      return state;
    }
    return {
      past: trimPast([...state.past, state.present]),
      present: action.value,
      future: [],
    };
  }

  if (action.type === 'undo') {
    if (!state.past.length) {
      return state;
    }
    const present = state.past[state.past.length - 1];
    return {
      past: state.past.slice(0, -1),
      present,
      future: [state.present, ...state.future].slice(0, MAX_HISTORY_ENTRIES),
    };
  }

  if (!state.future.length) {
    return state;
  }
  const present = state.future[0];
  return {
    past: trimPast([...state.past, state.present]),
    present,
    future: state.future.slice(1),
  };
}

/**
 * Undo/redo state with bounded snapshots so editing large documents cannot grow
 * memory without limit.
 */
export function useBoundedHistoryState<T>(initialPresent: T) {
  const [state, dispatch] = useReducer(historyReducer<T>, {
    past: [],
    present: initialPresent,
    future: [],
  });

  const set = useCallback((value: T) => dispatch({ type: 'set', value }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);

  return {
    state: state.present,
    set,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}
