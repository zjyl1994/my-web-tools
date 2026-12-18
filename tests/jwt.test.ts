import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyzeJwtFields, buildJwtPayload } from '../src/pages/jwt/utils.ts';

test('jwt fields ignore empty rows, reserved claims and duplicates', () => {
  const fields = [
    { key: '', value: 'ignored' },
    { key: ' role ', value: 'admin' },
    { key: 'exp', value: '999' },
    { key: 'iat', value: '1' },
    { key: 'role', value: 'user' },
    { key: 'name', value: 'Alice' },
  ];
  const analysis = analyzeJwtFields(fields);
  assert.equal(analysis.hasErrors, true);
  assert.equal(analysis.errors[0], '');
  assert.match(analysis.errors[2], /exp/);
  assert.match(analysis.errors[3], /iat/);
  assert.match(analysis.errors[4], /role/);
  assert.match(analysis.errors[1], /role/);
  assert.deepEqual(analysis.validFields, [{ key: 'name', value: 'Alice' }]);
});

test('jwt payload contains generated claims and only valid custom fields', () => {
  const expiresAt = new Date(1_700_000_000_000);
  const payload = buildJwtPayload([
    { key: 'sub', value: '123' },
    { key: 'exp', value: '1' },
    { key: 'sub', value: '456' },
  ], expiresAt, 1_699_000_000);
  assert.deepEqual(payload, {
    iat: 1_699_000_000,
    nbf: 1_699_000_000,
    exp: 1_700_000_000,
  });
  const clean = buildJwtPayload([{ key: 'sub', value: '123' }], expiresAt, 1_699_000_000);
  assert.equal(clean.sub, '123');
  assert.equal(clean.exp, 1_700_000_000);
});
