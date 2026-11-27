const {
  createHash,
  createHmac,
  randomBytes,
  scrypt: scryptCallback,
  timingSafeEqual,
} = require('node:crypto');
const bcrypt = require('bcryptjs');
const { promisify } = require('node:util');

const scrypt = promisify(scryptCallback);
const PASSWORD_KEY_LENGTH = 64;
const BCRYPT_ROUNDS = 12;
const TOKEN_LIFETIME_SECONDS = 60 * 60 * 24 * 7;

function preparePassword(password) {
  return createHash('sha256').update(password, 'utf8').digest('hex');
}

async function hashPassword(password) {
  return bcrypt.hash(preparePassword(password), BCRYPT_ROUNDS);
}

async function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }

  if (/^\$2[aby]\$\d\d\$/.test(storedHash)) {
    return bcrypt.compare(preparePassword(password), storedHash);
  }

  const [saltHex, keyHex, ...extra] = storedHash.split(':');
  if (
    extra.length
    || !/^[a-f0-9]{32}$/i.test(saltHex || '')
    || !/^[a-f0-9]{128}$/i.test(keyHex || '')
  ) {
    return false;
  }

  const salt = Buffer.from(saltHex, 'hex');
  const expectedKey = Buffer.from(keyHex, 'hex');
  const actualKey = await scrypt(password, salt, PASSWORD_KEY_LENGTH);
  return timingSafeEqual(actualKey, expectedKey);
}

function isLegacyPasswordHash(storedHash) {
  if (typeof storedHash !== 'string') return false;
  const [saltHex, keyHex, ...extra] = storedHash.split(':');
  return !extra.length
    && /^[a-f0-9]{32}$/i.test(saltHex || '')
    && /^[a-f0-9]{128}$/i.test(keyHex || '');
}

function signToken(userId, secret, now = Math.floor(Date.now() / 1000)) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode({
    sub: String(userId),
    iat: now,
    exp: now + TOKEN_LIFETIME_SECONDS,
  });
  const unsignedToken = `${header}.${payload}`;
  const signature = createHmac('sha256', secret).update(unsignedToken).digest('base64url');
  return `${unsignedToken}.${signature}`;
}

function verifyToken(token, secret, now = Math.floor(Date.now() / 1000)) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerPart, payloadPart, signaturePart] = parts;
    const unsignedToken = `${headerPart}.${payloadPart}`;
    const expectedSignature = createHmac('sha256', secret)
      .update(unsignedToken)
      .digest();
    const actualSignature = Buffer.from(signaturePart, 'base64url');

    if (
      actualSignature.length !== expectedSignature.length
      || !timingSafeEqual(actualSignature, expectedSignature)
    ) {
      return null;
    }

    const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
    if (
      header.alg !== 'HS256'
      || header.typ !== 'JWT'
      || typeof payload.sub !== 'string'
      || !Number.isInteger(payload.exp)
      || payload.exp <= now
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

module.exports = {
  hashPassword,
  isLegacyPasswordHash,
  signToken,
  verifyPassword,
  verifyToken,
};
