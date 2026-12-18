import assert from 'node:assert/strict';
import { test } from 'node:test';
import { single_quote, smart_process } from '../src/pages/json/utils.ts';

test('single quote conversion escapes embedded double quotes and preserves escapes', () => {
  const input = String.raw`{'name': 'say "hi"', 'path': 'C:\\tmp', 'quote': 'it\'s'}`;
  const parsed = JSON.parse(single_quote(input)) as Record<string, string>;
  assert.equal(parsed.name, 'say "hi"');
  assert.equal(parsed.path, String.raw`C:\tmp`);
  assert.equal(parsed.quote, "it's");
});

test('single quote conversion leaves existing double quoted strings intact', () => {
  const input = String.raw`{"name": "say \"hi\"", "other": 'value'}`;
  const parsed = JSON.parse(single_quote(input)) as Record<string, string>;
  assert.equal(parsed.name, 'say "hi"');
  assert.equal(parsed.other, 'value');
});

test('smart processing repairs single quoted payloads with embedded double quotes', () => {
  const input = String.raw`INFO {'text': 'say "hi"'}`;
  assert.deepEqual(JSON.parse(smart_process(input)), { text: 'say "hi"' });
});
