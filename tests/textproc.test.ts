import assert from 'node:assert/strict';
import { test } from 'node:test';
import { regex_extract_lines, regex_filter_lines, shuffle_line, uniq_line } from '../src/pages/textproc/utils.ts';

test('regex filtering works across consecutive matching lines', () => {
  const input = 'foo\nxfoo\nbar\nfoo';
  assert.equal(regex_filter_lines('foo', false)(input), 'foo\nxfoo\nfoo');
  assert.equal(regex_filter_lines('foo', true)(input), 'bar');
});

test('regex extraction keeps collecting every match on a line', () => {
  assert.equal(regex_extract_lines('\\d+')( 'a1 b22 c333\nd4'), '1\t22\t333\n4');
});

test('duplicate removal and shuffling keep every line', () => {
  assert.equal(uniq_line('a\nb\na\nc\nb'), 'a\nb\nc');
  const shuffled = shuffle_line('a\nb\nc\nd\ne').split('\n');
  assert.deepEqual([...shuffled].sort(), ['a', 'b', 'c', 'd', 'e']);
});
