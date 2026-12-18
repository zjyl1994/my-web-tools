import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialHistoryState, historyReducer } from '../src/utils/history-state.ts';

test('typing bursts coalesce into one undo step', () => {
  let state = createInitialHistoryState('a');
  state = historyReducer(state, { type: 'set', value: 'ab', coalesce: true, now: 1000 });
  assert.deepEqual(state.past, ['a']);
  state = historyReducer(state, { type: 'set', value: 'abc', coalesce: true, now: 1300 });
  assert.deepEqual(state.past, ['a']);
  assert.equal(state.present, 'abc');

  state = historyReducer(state, { type: 'set', value: 'abcd', coalesce: true, now: 2000 });
  assert.deepEqual(state.past, ['a', 'abc']);
  assert.equal(state.present, 'abcd');

  state = historyReducer(state, { type: 'undo' });
  assert.equal(state.present, 'abc');
  state = historyReducer(state, { type: 'undo' });
  assert.equal(state.present, 'a');
  state = historyReducer(state, { type: 'redo' });
  assert.equal(state.present, 'abc');
});

test('non-editor actions and new branches create separate history steps', () => {
  let state = createInitialHistoryState('start');
  state = historyReducer(state, { type: 'set', value: 'action', coalesce: false, now: 1000 });
  state = historyReducer(state, { type: 'set', value: 'action+typed', coalesce: true, now: 1100 });
  assert.deepEqual(state.past, ['start', 'action']);
  state = historyReducer(state, { type: 'undo' });
  assert.equal(state.present, 'action');
  state = historyReducer(state, { type: 'set', value: 'branched', coalesce: true, now: 1200 });
  assert.equal(state.future.length, 0);
  assert.equal(state.present, 'branched');
  state = historyReducer(state, { type: 'undo' });
  assert.equal(state.present, 'action');
});
