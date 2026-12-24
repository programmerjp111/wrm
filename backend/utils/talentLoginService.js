const crypto = require('crypto');
const TalentLogin = require('../models/TalentLogin');
const Talent = require('../models/Talent');

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

function generateTalentCode(length = 7) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

async function generateUniqueTalentCode(transaction = null) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = generateTalentCode(7);
    const existing = await Talent.findOne({
      where: { talent_code: code },
      attributes: ['id'],
      transaction,
    });
    if (!existing) return code;
  }
  const fallback = crypto.randomBytes(8).toString('base64url').replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
  return `T${fallback}`;
}

function splitFullName(value) {
  const parts = String(value || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { first_name: '', last_name: '' };
  return { first_name: parts[0], last_name: parts.slice(1).join(' ') };
}

function resolveNameParts(input = {}) {
  const rawFirst = input.first_name !== undefined ? input.first_name : input.firstName;
  const rawLast = input.last_name !== undefined ? input.last_name : input.lastName;
  const rawFull = input.full_name !== undefined
    ? input.full_name
    : (input.fullName !== undefined ? input.fullName : input.name);

  let first_name = String(rawFirst ?? '').trim();
  let last_name = String(rawLast ?? '').trim();

  // Fallback to splitting a combined name when first_name is blank/missing.
  if (!first_name && rawFull) {
    const parts = splitFullName(rawFull);
    first_name = parts.first_name;
    if (!last_name) last_name = parts.last_name;
  }

  return { first_name, last_name };
}

function getTalentFullName(talent, fallback = 'Talent') {
  if (!talent) return fallback;
  const name = [talent.first_name, talent.last_name].filter(Boolean).join(' ').trim();
  return name || fallback;
}

/**
 * Returns every talent profile accessible from a login:
 *  - primary profile linked via tbl_talents.login_id
 *  - linked profiles via tbl_talents.optional_id = login.id
 */
async function getAccessibleTalentAccounts(loginId, activeTalentId = null) {
  const [primary, linked] = await Promise.all([
    Talent.findOne({ where: { login_id: loginId }, order: [['id', 'ASC']] }),
    Talent.findAll({ where: { optional_id: loginId }, order: [['id', 'ASC']] }),
  ]);

  const seen = new Set();
  const all = [];
  for (const row of [primary, ...linked]) {
    if (!row) continue;
    const id = Number(row.id);
    if (seen.has(id)) continue;
    seen.add(id);
    all.push(row);
  }

  return {
    primary,
    all,
    accounts: all.filter((row) => Number(row.id) !== Number(activeTalentId)),
  };
}

/**
 * Resolve a login row by email, optionally rejecting the currently edited login.
 */
async function findTalentLoginByEmail(email, { excludeLoginId = null, transaction = null } = {}) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return null;
  const login = await TalentLogin.findOne({
    where: { email: normalized },
    attributes: ['id', 'email'],
    transaction,
  });
  if (!login) return null;
  if (excludeLoginId && Number(login.id) === Number(excludeLoginId)) {
    return { ...login.toJSON(), is_self: true };
  }
  return login;
}

/**
 * Create a tbl_talent_logins row for a talent profile.
 */
async function createTalentLogin(
  { email, passwordHash, isActive = true, isPasswordUpdated = false, transaction = null } = {}
) {
  return TalentLogin.create(
    {
      email,
      password: passwordHash,
      is_active: isActive,
      is_password_updated: isPasswordUpdated,
    },
    { transaction }
  );
}

/**
 * Keep the linked tbl_talent_logins row in sync with a talent profile.
 * If the talent has no login_id yet and a password hash is supplied, one is created and linked.
 */
async function syncTalentLogin(talent, options = {}) {
  if (!talent) return null;

  const {
    transaction = null,
    passwordHash,
    passwordChanged = false,
    email,
  } = options;

  const resolvedEmail = email !== undefined ? email : talent.email;
  let login = null;

  if (talent.login_id) {
    login = await TalentLogin.findByPk(talent.login_id, { transaction });
  }

  if (!login) {
    if (!passwordHash) return null;
    login = await createTalentLogin({
      email: resolvedEmail,
      passwordHash,
      isActive: true,
      isPasswordUpdated: passwordChanged,
      transaction,
    });
    await talent.update({ login_id: login.id }, { transaction });
    return login;
  }

  const payload = {};
  if (resolvedEmail !== undefined && resolvedEmail !== null && resolvedEmail !== login.email) {
    payload.email = resolvedEmail;
  }
  if (passwordHash) payload.password = passwordHash;
  if (passwordChanged) payload.is_password_updated = true;

  if (Object.keys(payload).length > 0) {
    await login.update(payload, { transaction });
  }
  return login;
}

module.exports = {
  generateTalentCode,
  generateUniqueTalentCode,
  splitFullName,
  resolveNameParts,
  getTalentFullName,
  getAccessibleTalentAccounts,
  findTalentLoginByEmail,
  createTalentLogin,
  syncTalentLogin,
};
