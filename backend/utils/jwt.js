const crypto = require('crypto');

const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getJwtSecret() {
  return process.env.JWT_SECRET || process.env.APP_KEY || 'wrm-default-secret';
}

function getAccessTokenTtlSeconds() {
  const parsed = Number(process.env.JWT_TTL_SECONDS);
  return Number.isFinite(parsed) && parsed > 0
    ? Math.floor(parsed)
    : DEFAULT_ACCESS_TOKEN_TTL_SECONDS;
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

/**
 * Signs an HS256 JWT access token for authenticated users/talents.
 */
function signAccessToken({ userId, userType = 'talent', claims = {}, ttlSeconds } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const ttl = Number.isFinite(Number(ttlSeconds)) && Number(ttlSeconds) > 0
    ? Math.floor(Number(ttlSeconds))
    : getAccessTokenTtlSeconds();

  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify({
    ...claims,
    sub: `${userType}:${userId}`,
    user_id: userId,
    user_type: userType,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + ttl,
  }));

  const signature = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');

  return `${header}.${payload}.${signature}`;
}

/**
 * Verifies an HS256 JWT access token and returns its decoded payload.
 */
function verifyAccessToken(token) {
  if (!token || typeof token !== 'string') {
    throw new Error('Missing access token');
  }

  const raw = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim();
  const parts = raw.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid access token format');
  }

  const [headerPart, payloadPart, signaturePart] = parts;
  const header = JSON.parse(base64UrlDecode(headerPart));
  if (header.alg !== 'HS256' || header.typ !== 'JWT') {
    throw new Error('Invalid access token header');
  }

  const expectedSig = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${headerPart}.${payloadPart}`)
    .digest('base64url');

  const sigBuf = Buffer.from(signaturePart, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new Error('Invalid access token signature');
  }

  const decoded = JSON.parse(base64UrlDecode(payloadPart));
  const now = Math.floor(Date.now() / 1000);
  if (!decoded.exp || decoded.exp <= now) {
    throw new Error('Access token expired');
  }

  return decoded;
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  getAccessTokenTtlSeconds,
};
