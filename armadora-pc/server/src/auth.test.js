const assert = require('node:assert/strict');
const { randomBytes, scrypt: scryptCallback } = require('node:crypto');
const { test } = require('node:test');
const { promisify } = require('node:util');
const {
  hashPassword,
  isLegacyPasswordHash,
  signToken,
  verifyPassword,
  verifyToken,
} = require('./auth');

const scrypt = promisify(scryptCallback);

test('password hashes can be verified without storing the original password', async () => {
  const password = 'correct-horse-battery';
  const hash = await hashPassword(password);

  assert.notEqual(hash, 'correct-horse-battery');
  assert.match(hash, /^\$2[aby]\$12\$/);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword('wrong-password', hash), false);
  assert.equal(await verifyPassword('password', 'not-a-valid-hash'), false);
});

test('legacy scrypt hashes can be verified and identified for migration', async () => {
  const password = 'legacy-password';
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  const legacyHash = `${salt.toString('hex')}:${key.toString('hex')}`;

  assert.equal(isLegacyPasswordHash(legacyHash), true);
  assert.equal(await verifyPassword(password, legacyHash), true);
  assert.equal(await verifyPassword('wrong-password', legacyHash), false);
  assert.equal(isLegacyPasswordHash('invalid-hash'), false);

  const upgradedHash = await hashPassword(password);
  assert.equal(await verifyPassword(password, upgradedHash), true);
  assert.equal(isLegacyPasswordHash(upgradedHash), false);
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
