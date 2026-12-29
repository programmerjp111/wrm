const crypto = require('crypto');

function getKey(prefix = 'talent-ref') {
  const secret = process.env.JWT_SECRET || process.env.APP_KEY || 'wrm-default-secret';
  return crypto.createHash('sha256').update(`${prefix}:${secret}`).digest();
}

function encodeEntityRef(prefix, id) {
  const num = Number(id);
  if (!num || Number.isNaN(num)) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(prefix), iv);
  const encrypted = Buffer.concat([cipher.update(String(num), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64url');
}

function decodeEntityRef(prefix, ref) {
  if (!ref || typeof ref !== 'string') return null;
  try {
    const buf = Buffer.from(ref.trim(), 'base64url');
    if (buf.length < 29) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const encrypted = buf.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(prefix), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    const id = Number(decrypted);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

function resolveEntityId(prefix, raw) {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (/^\d+$/.test(str)) {
    const id = Number(str);
    return Number.isInteger(id) && id > 0 ? id : null;
  }
  return decodeEntityRef(prefix, str);
}

function resolveParamId(paramName, resolver, label = 'reference', reqProp = null) {
  return (req, res, next) => {
    const raw = req.params[paramName];
    if (raw === undefined) return next();
    const id = resolver(raw);
    if (!id) return res.status(400).json({ message: `Invalid ${label}.` });
    req.params[paramName] = String(id);
    if (reqProp) req[reqProp] = id;
    return next();
  };
}

const encodeTalentRef = (id) => encodeEntityRef('talent-ref', id);
const decodeTalentRef = (ref) => decodeEntityRef('talent-ref', ref);
const resolveTalentId = (raw) => resolveEntityId('talent-ref', raw);

const encodeWorkflowRef = (id) => encodeEntityRef('workflow-ref', id);
const decodeWorkflowRef = (ref) => decodeEntityRef('workflow-ref', ref);
const resolveWorkflowId = (raw) => resolveEntityId('workflow-ref', raw);

const encodePhotographerRef = (id) => encodeEntityRef('photographer-ref', id);
const decodePhotographerRef = (ref) => decodeEntityRef('photographer-ref', ref);
const resolvePhotographerId = (raw) => resolveEntityId('photographer-ref', raw);

module.exports = {
  encodeTalentRef,
  decodeTalentRef,
  resolveTalentId,
  encodeWorkflowRef,
  decodeWorkflowRef,
  resolveWorkflowId,
  encodePhotographerRef,
  decodePhotographerRef,
  resolvePhotographerId,
  resolveParamId,
};
