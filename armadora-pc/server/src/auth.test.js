const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  hashPassword,
  signToken,
  verifyPassword,
  verifyToken,
} = require('./auth');

test('password hashes can be verified without storing the original password', async () => {
  const hash = await hashPassword('correct-horse-battery');

  assert.notEqual(hash, 'correct-horse-battery');
  assert.equal(await verifyPassword('correct-horse-battery', hash), true);
  assert.equal(await verifyPassword('wrong-password', hash), false);
  assert.equal(await verifyPassword('password', 'not-a-valid-hash'), false);
});

test('signed tokens verify, expire, and reject tampering', () => {
  const secret = 'test-secret';
  const issuedAt = 1_800_000_000;
  const token = signToken(42, secret, issuedAt);
  const [header, payload, signature] = token.split('.');
  const changedSignature = `${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`;

  assert.equal(verifyToken(token, secret, issuedAt).sub, '42');
  assert.equal(verifyToken(token, 'another-secret', issuedAt), null);
  assert.equal(verifyToken(`${header}.${payload}.${changedSignature}`, secret, issuedAt), null);
  assert.equal(verifyToken(token, secret, issuedAt + 60 * 60 * 24 * 7), null);
  assert.equal(verifyToken('not-a-token', secret, issuedAt), null);
});
