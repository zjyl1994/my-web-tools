import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildRuleDiff,
  normalizeParsedJson,
  normalizeTextForCompare,
  parseJsonInput,
} from '../src/pages/compare/utils.ts';

test('text normalization can ignore blank lines and sort lines', () => {
  assert.equal(normalizeTextForCompare('b\n\n a \na\r\n', true, true), ' a \na\nb');
  assert.equal(normalizeTextForCompare('b\n\na', false, false), 'b\n\na');
});

test('json parsing and normalization sort keys and optionally array items', () => {
  const parsed = parseJsonInput('{"b":[2,1],"a":1}');
  assert.equal(parsed.kind, 'valid');
  if (parsed.kind !== 'valid') return;
  assert.equal(normalizeParsedJson(parsed.value, '', false), '{\n    "a": 1,\n    "b": [\n        2,\n        1\n    ]\n}');
  assert.equal(normalizeParsedJson(parsed.value, '', true), '{\n    "a": 1,\n    "b": [\n        1,\n        2\n    ]\n}');
  assert.equal(parseJsonInput('{bad').kind, 'invalid');
  assert.equal(parseJsonInput('  ').kind, 'empty');
});

test('rule diff reports changed line counts and preview rows', () => {
  const diff = buildRuleDiff('a\nb\nc', 'a\nx\nc');
  assert.equal(diff.count, 1);
  assert.equal(diff.truncated, false);
  assert.deepEqual(diff.rows, [
    { type: 'removed', text: 'b' },
    { type: 'added', text: 'x' },
  ]);
  const same = buildRuleDiff('a\nb', 'a\nb');
  assert.equal(same.rows.length, 0);
  assert.equal(buildRuleDiff('a\n\nb', 'a\nb').count, 1);
});
