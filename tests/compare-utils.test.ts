import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildRuleDiff,
  formatRuleDiffText,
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

test('rule diff text formatting is not truncated and includes removed/added markers', () => {
  assert.equal(formatRuleDiffText('a\nb', 'a\nc'), '- b\n+ c');
  const largeLeft = Array.from({ length: 250 }, (_, index) => `old-${index}`).join('\n');
  const largeRight = Array.from({ length: 250 }, (_, index) => `new-${index}`).join('\n');
  const diff = buildRuleDiff(largeLeft, largeRight);
  assert.equal(diff.truncated, true);
  assert.equal(diff.rows.length, 200);
  const text = formatRuleDiffText(largeLeft, largeRight);
  assert.equal(text.split('\n').length, 500);
  assert.ok(text.includes('- old-249') && text.includes('+ new-249'));
});
