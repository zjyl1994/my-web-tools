import { useCallback, useReducer } from 'react';
import { createInitialHistoryState, historyReducer } from '@/utils/history-state';

/**
 * Undo/redo state with bounded snapshots and coalesced editor typing bursts.
 */
export function useBoundedHistoryState<T>(initialPresent: T) {
  const [state, dispatch] = useReducer(
    historyReducer<T>,
    initialPresent,
    (present) => createInitialHistoryState(present),
  );

  const set = useCallback((value: T, coalesce = false) => {
    dispatch({ type: 'set', value, coalesce, now: Date.now() });
  }, []);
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
