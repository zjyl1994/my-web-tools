import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateNumbers, generateStrings } from '../src/pages/random/utils.ts';
import { markSixGen, superLottoGen } from '../src/pages/lottery/utils.ts';

test('random number generation is inclusive and respects count', () => {
  const values = generateNumbers(5, 5, 20).split('\n');
  assert.equal(values.length, 20);
  assert.ok(values.every((value) => value === '5'));
  const range = generateNumbers(-2, 2, 100).split('\n').map(Number);
  assert.equal(range.length, 100);
  assert.ok(range.every((value) => Number.isInteger(value) && value >= -2 && value <= 2));
});

test('random string generation uses only selected characters', () => {
  const values = generateStrings(8, 'ab', 25).split('\n');
  assert.equal(values.length, 25);
  assert.ok(values.every((value) => value.length === 8 && /^[ab]+$/.test(value)));
});

test('lottery generators produce unique sorted numbers with expected format', () => {
  const superLotto = superLottoGen();
  assert.match(superLotto, /^(?:\d{2} ){4}\d{2} \+ \d{2} \d{2}$/);
  const [front, back] = superLotto.split(' + ');
  const frontNumbers = front.split(' ').map(Number);
  const backNumbers = back.split(' ').map(Number);
  assert.equal(new Set(frontNumbers).size, 5);
  assert.equal(new Set(backNumbers).size, 2);
  assert.deepEqual([...frontNumbers].sort((a, b) => a - b), frontNumbers);
  assert.deepEqual([...backNumbers].sort((a, b) => a - b), backNumbers);
  assert.ok(frontNumbers.every((value) => value >= 1 && value <= 35));
  assert.ok(backNumbers.every((value) => value >= 1 && value <= 12));

  const markSix = markSixGen();
  assert.match(markSix, /^(?:\d{2} ){5}\d{2}$/);
  const markSixNumbers = markSix.split(' ').map(Number);
  assert.equal(new Set(markSixNumbers).size, 6);
  assert.ok(markSixNumbers.every((value) => value >= 1 && value <= 49));
});
