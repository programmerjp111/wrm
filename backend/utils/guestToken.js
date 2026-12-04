const crypto = require('crypto');

const DEFAULT_TTL_SECONDS = 86400; // 24 hours

function getTokenSecret() {
  return process.env.GUEST_TOKEN_SECRET || process.env.JWT_SECRET || 'wrm-guest-token-dev-secret';
}

function getConfiguredAppKeys() {
  const keys = [
    process.env.APP_KEY,
    process.env.API_ACCESS_KEY,
    process.env.X_APP_KEY,
  ].filter((k) => typeof k === 'string' && k.trim().length > 0);

  if (keys.length > 0) return keys;
  return process.env.NODE_ENV === 'production' ? [] : ['wrm-app-key'];
}

function getTokenTtlSeconds() {
  const parsed = Number(process.env.GUEST_TOKEN_TTL_SECONDS);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : DEFAULT_TTL_SECONDS;
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

/**
 * Validates the X-App-Key header against configured application keys (APP_KEY / API_ACCESS_KEY).
 */
function validateAppKey(providedKey) {
  const expectedKeys = getConfiguredAppKeys();
  if (expectedKeys.length === 0 || typeof providedKey !== 'string' || !providedKey.trim()) {
    return false;
  }
  const providedBuf = Buffer.from(providedKey.trim(), 'utf8');
  return expectedKeys.some((expectedKey) => {
    const expectedBuf = Buffer.from(expectedKey.trim(), 'utf8');
    if (expectedBuf.length !== providedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  });
}

/**
 * Signs an HMAC-SHA256 guest token for public socket connections.
 */
function createGuestToken({ device_id, platform, device_name }) {
  const now = Math.floor(Date.now() / 1000);
  const ttl = getTokenTtlSeconds();

  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify({
    sub: `guest:${device_id}`,
    type: 'guest',
    device_id,
    platform,
    device_name,
    iat: now,
    exp: now + ttl,
  }));

  const signature = crypto
    .createHmac('sha256', getTokenSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');

  return {
    token: `${header}.${payload}.${signature}`,
    expires_in: ttl,
  };
}

/**
 * Verifies a guest token and returns its decoded payload.
 */
function verifyGuestToken(token) {
  if (!token || typeof token !== 'string') {
    throw new Error('Missing guest token');
  }

  const raw = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim();
  const parts = raw.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid guest token format');
  }

  const [header, payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new Error('Invalid guest token signature');
  }

  const decoded = JSON.parse(base64UrlDecode(payload));
  if (decoded.type !== 'guest' || !decoded.device_id) {
    throw new Error('Invalid guest token claims');
  }

  const now = Math.floor(Date.now() / 1000);
  if (!decoded.exp || decoded.exp <= now) {
    throw new Error('Guest token expired');
  }

  return decoded;
}

module.exports = {
  validateAppKey,
  createGuestToken,
  verifyGuestToken,
};
