const MAX_HISTORY_ENTRIES = 50;
const MAX_HISTORY_CHARS = 2_000_000;
const HISTORY_COALESCE_MS = 600;

type HistoryState<T> = {
  past: T[];
  present: T;
  future: T[];
  lastCoalescedAt: number;
};

type HistoryAction<T> =
  | { type: 'set'; value: T; coalesce?: boolean; now?: number }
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

export function createInitialHistoryState<T>(present: T): HistoryState<T> {
  return { past: [], present, future: [], lastCoalescedAt: 0 };
}

export function historyReducer<T>(state: HistoryState<T>, action: HistoryAction<T>): HistoryState<T> {
  if (action.type === 'set') {
    if (Object.is(action.value, state.present)) {
      return state;
    }
    const now = action.now ?? 0;
    const canCoalesce = Boolean(action.coalesce)
      && typeof action.value === 'string'
      && typeof state.present === 'string'
      && state.future.length === 0
      && state.past.length > 0
      && state.lastCoalescedAt > 0
      && now >= state.lastCoalescedAt
      && now - state.lastCoalescedAt <= HISTORY_COALESCE_MS;

    if (canCoalesce) {
      return { ...state, present: action.value, lastCoalescedAt: now };
    }

    return {
      past: trimPast([...state.past, state.present]),
      present: action.value,
      future: [],
      lastCoalescedAt: action.coalesce ? now : 0,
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
      lastCoalescedAt: 0,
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
    lastCoalescedAt: 0,
  };
}
