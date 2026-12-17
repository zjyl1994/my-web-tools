import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchTools, tools } from '../src/components/layout/tools.ts';

test('empty search returns every tool', () => {
  assert.equal(searchTools('').length, tools.length);
  assert.equal(searchTools('   ').length, tools.length);
});

test('search supports titles, pinyin initials and aliases', () => {
  assert.equal(searchTools('二维码')[0].path, '/qrcode');
  assert.equal(searchTools('sjc')[0].path, '/timestamp');
  assert.equal(searchTools('base64')[0].path, '/encoder');
  assert.equal(searchTools('diff')[0].path, '/compare');
});

test('search supports fuzzy subsequences and ranked keyword matches', () => {
  assert.equal(searchTools('timstamp')[0].path, '/timestamp');
  assert.equal(searchTools('sjc')[0].title, '时间戳转换');
  assert.equal(searchTools('jwt token')[0].path, '/jwt');
});

test('unknown queries return no matches', () => {
  assert.deepEqual(searchTools('不存在的工具xyz'), []);
});
