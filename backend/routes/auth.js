const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const User = require('../models/User');
const Talent = require('../models/Talent');
const TalentLogin = require('../models/TalentLogin');
const Device = require('../models/Device');
const { signAccessToken, verifyAccessToken } = require('../utils/jwt');
const { resolveTalentId } = require('../utils/idCrypto');
const {
  generateUniqueTalentCode,
  resolveNameParts,
  splitFullName,
  createTalentLogin,
  findTalentLoginByEmail,
  getAccessibleTalentAccounts,
  buildLoginAccountsPayload,
} = require('../utils/talentLoginService');

function generateAccessToken(userId, userType = 'talent', claims = {}) {
  return signAccessToken({ userId, userType, claims });
}

async function upsertDeviceSession({ userId, userType = 'talent', req, body = {}, accessToken }) {
  const platformRaw = String(body.platform || 'web').toLowerCase();
  const platform = ['ios', 'android', 'web', 'other'].includes(platformRaw) ? platformRaw : 'other';
  const deviceId = body.device_id ? String(body.device_id).trim() : null;
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || null;
  const now = new Date();

  const payload = {
    user_id: userId,
    user_type: userType,
    device_id: deviceId,
    device_name: body.device_name ? String(body.device_name).trim() : null,
    platform,
    os_version: body.os_version ? String(body.os_version).trim() : null,
    app_version: body.app_version ? String(body.app_version).trim() : null,
    fcm_token: body.fcm_token ? String(body.fcm_token).trim() : null,
    access_token: accessToken,
    ip_address: ip,
    is_active: true,
    last_login_at: now,
  };

  if (deviceId) {
    const existing = await Device.findOne({
      where: { user_id: userId, user_type: userType, device_id: deviceId },
    });
    if (existing) {
      await existing.update(payload);
      return existing;
    }
  }

  return Device.create(payload);
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeNullable(value) {
  if (value === undefined || value === null) return null;
  const cleaned = String(value).trim();
  return cleaned || null;
}

function resolveGuardianParts(body) {
  if (body.guardian_first_name !== undefined || body.guardian_last_name !== undefined) {
    return {
      guardian_first_name: normalizeNullable(body.guardian_first_name),
      guardian_last_name: normalizeNullable(body.guardian_last_name),
    };
  }
  if (body.guardian_name !== undefined) {
    const parts = splitFullName(body.guardian_name);
    return {
      guardian_first_name: parts.first_name || null,
      guardian_last_name: parts.last_name || null,
    };
  }
  return {};
}

function extractAccessToken(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof authHeader === 'string' && /^Bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^Bearer\s+/i, '').trim();
  }
  const bodyToken = req.body?.access_token || req.body?.token;
  if (typeof bodyToken === 'string' && bodyToken.trim()) {
    return bodyToken.trim();
  }
  return null;
}

function getLoginIdFromToken(token) {
  if (!token) return null;
  try {
    const decoded = verifyAccessToken(token);
    if (decoded?.user_type === 'talent' && decoded.login_id) {
      return Number(decoded.login_id);
    }
  } catch {
    // ignore invalid/expired token here; caller may apply its own check
  }
  return null;
}

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required.' });

    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) return res.status(401).json({ message: 'Invalid credentials.' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: 'Invalid credentials.' });

    const profile_photo_url = user.profile_photo
      ? `${req.protocol}://${req.get('host')}/storage/${user.profile_photo}`
      : null;

    const accessToken = generateAccessToken(user.id, user.type || 'agent', {
      email: user.email,
    });

    res.json({
      user: {
        id: user.id,
        type: user.type,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        profile_photo_url,
      },
      access_token: accessToken,
      token_type: 'Bearer',
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: err.message || err.original?.message || 'Database connection error' });
  }
});

// GET /api/auth/admins
router.get('/admins', async (req, res) => {
  try {
    const admins = await User.findAll({
      where: { type: 'admin' },
      attributes: ['id', 'type', 'first_name', 'last_name', 'email', 'profile_photo'],
    });
    res.json(admins.map((u) => ({
      ...u.toJSON(),
      profile_photo_url: u.profile_photo
        ? `${req.protocol}://${req.get('host')}/storage/${u.profile_photo}`
        : null,
    })));
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: err.message || err.original?.message || 'Database connection error' });
  }
});

// POST /api/auth/talent/login
router.post('/talent/login', async (req, res) => {
  try {
    const body = req.body || {};
    const { email, password } = body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = normalizeEmail(email);
    const login = await TalentLogin.findOne({ where: { email: normalizedEmail } });
    if (!login) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }
    if (!login.is_active) {
      return res.status(403).json({ message: 'Account is inactive.' });
    }
    if (!login.password) {
      return res.status(401).json({ message: 'Account not activated yet. Please complete sign-up first.' });
    }

    const valid = await bcrypt.compare(password, login.password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const { primaryTalent, optionalTalents } = await buildLoginAccountsPayload(login);

    const activeTalent = primaryTalent || optionalTalents[0] || null;
    if (!activeTalent) {
      const deletedTalent = await Talent.findOne({
        where: {
          [Op.or]: [{ login_id: login.id }, { optional_id: login.id }],
          deleted_at: { [Op.ne]: null },
        },
      });
      if (deletedTalent) {
        return res.status(403).json({
          message: 'This account has been deleted and cannot log in. Please contact support.',
        });
      }
    }

    const subjectId = activeTalent ? activeTalent.id : login.id;
    const accessToken = generateAccessToken(subjectId, 'talent', {
      email: activeTalent ? activeTalent.email : login.email,
      login_id: login.id,
      primary_talent_id: primaryTalent?.id ?? (activeTalent ? activeTalent.id : null),
    });

    await login.update({
      token: accessToken,
      device_id: body.device_id ? String(body.device_id).trim() : login.device_id,
      fcm_token: body.fcm_token ? String(body.fcm_token).trim() : login.fcm_token,
    });

    await upsertDeviceSession({
      userId: subjectId,
      userType: 'talent',
      req,
      body,
      accessToken,
    });

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const { login_details, accounts } = await buildLoginAccountsPayload(login, accessToken, baseUrl);

    res.json({
      data: {
        login_details,
        accounts,
      },
    });
  } catch (err) {
    console.error('Talent login error:', err);
    res.status(500).json({ message: err.message || 'Login failed' });
  }
});

// POST /api/auth/talent/switch-profile (or /switch-account)
// Switches the active talent profile for the logged-in talent login.
router.post(['/talent/switch-profile', '/talent/switch-account'], async (req, res) => {
  try {
    const body = req.body || {};
    const token = extractAccessToken(req);
    if (!token) {
      return res.status(400).json({ message: 'Access token is required.' });
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      return res.status(401).json({ message: err.message || 'Invalid or expired access token.' });
    }
    if (decoded.user_type !== 'talent') {
      return res.status(403).json({ message: 'Only talent accounts can switch profiles.' });
    }

    const device = await Device.findOne({
      where: { access_token: token, user_type: 'talent', is_active: true },
    });
    if (!device) {
      return res.status(401).json({ message: 'Active device session not found.' });
    }

    const currentTalentId = Number(decoded.user_id || device.user_id);
    let loginId = decoded.login_id ? Number(decoded.login_id) : null;
    if (!loginId) {
      const currentTalent = await Talent.findByPk(currentTalentId, {
        attributes: ['id', 'login_id'],
      });
      loginId = currentTalent?.login_id ? Number(currentTalent.login_id) : null;
    }
    if (!loginId) {
      return res.status(401).json({ message: 'Unable to resolve account session.' });
    }

    const login = await TalentLogin.findByPk(loginId);
    if (!login || !login.is_active) {
      return res.status(403).json({ message: 'Account is inactive.' });
    }

    const targetRaw = body.talent_id
      ?? body.account_id
      ?? body.profile_id
      ?? body.talent_ref
      ?? body.ref_id
      ?? body.id;
    if (targetRaw === undefined || targetRaw === null || String(targetRaw).trim() === '') {
      return res.status(400).json({ message: 'talent_id or talent_ref is required.' });
    }

    const targetStr = String(targetRaw).trim();
    const targetTalentId = /^\d+$/.test(targetStr)
      ? Number(targetStr)
      : resolveTalentId(targetStr);
    if (!targetTalentId) {
      return res.status(400).json({ message: 'Invalid talent reference.' });
    }

    const accessible = await getAccessibleTalentAccounts(login.id, currentTalentId);
    const target = accessible.all.find((row) => Number(row.id) === Number(targetTalentId));
    if (!target) {
      return res.status(403).json({ message: 'This profile is not linked to your account.' });
    }
    if (Number(target.id) === currentTalentId) {
      return res.status(400).json({ message: 'You are already using this profile.' });
    }

    const primaryTalentId = accessible.primary ? Number(accessible.primary.id) : Number(target.id);
    const accessToken = generateAccessToken(target.id, 'talent', {
      email: target.email,
      login_id: login.id,
      primary_talent_id: primaryTalentId,
      switched_from_talent_id: currentTalentId,
    });

    await device.update({
      user_id: target.id,
      access_token: accessToken,
      is_active: true,
      last_login_at: new Date(),
    });
    await login.update({ token: accessToken });

    const { accounts } = await getAccessibleTalentAccounts(login.id, target.id);

    res.json({
      talent: target.toJSON(),
      accounts: accounts.map((row) => row.toJSON()),
      access_token: accessToken,
      device,
      switched: true,
    });
  } catch (err) {
    console.error('Talent switch profile error:', err);
    res.status(500).json({ message: err.message || 'Failed to switch profile.' });
  }
});

// PUT /api/auth/talent/device-token (refresh FCM token)
router.put('/talent/device-token', async (req, res) => {
  try {
    const { access_token, device_id, fcm_token } = req.body || {};
    if (!fcm_token || (!access_token && !device_id)) {
      return res.status(400).json({ message: 'fcm_token and either access_token or device_id are required.' });
    }

    const where = { user_type: 'talent', is_active: true };
    if (access_token) where.access_token = access_token;
    else where.device_id = device_id;

    const device = await Device.findOne({ where });
    if (!device) return res.status(404).json({ message: 'Active device session not found.' });

    const trimmedFcm = String(fcm_token).trim();
    await device.update({ fcm_token: trimmedFcm });
    let loginId = access_token ? getLoginIdFromToken(access_token) : null;
    if (!loginId) {
      const talent = await Talent.findByPk(device.user_id, { attributes: ['id', 'login_id'] });
      loginId = talent?.login_id ? Number(talent.login_id) : null;
    }
    if (loginId) {
      await TalentLogin.update({ fcm_token: trimmedFcm }, { where: { id: loginId } });
    }
    res.json({ ok: true, device });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/talent/logout
router.post('/talent/logout', async (req, res) => {
  try {
    const { access_token, device_id } = req.body || {};
    if (!access_token && !device_id) {
      return res.status(400).json({ message: 'access_token or device_id is required.' });
    }

    const where = { user_type: 'talent', is_active: true };
    if (access_token) where.access_token = access_token;
    else where.device_id = device_id;

    const devices = await Device.findAll({ where });
    const tokens = devices.map((d) => d.access_token).filter(Boolean);

    await Device.update({ is_active: false }, { where });

    if (tokens.length > 0 && devices.length > 0) {
      const loginIds = new Set();
      for (const token of tokens) {
        const tokenLoginId = getLoginIdFromToken(token);
        if (tokenLoginId) loginIds.add(tokenLoginId);
      }
      const talentIds = [...new Set(devices.map((d) => d.user_id))];
      const talents = await Talent.findAll({
        where: { id: talentIds },
        attributes: ['id', 'login_id'],
      });
      for (const t of talents) {
        if (t.login_id) loginIds.add(Number(t.login_id));
      }
      if (loginIds.size > 0) {
        await TalentLogin.update(
          { token: null, device_id: null },
          { where: { id: [...loginIds], token: { [Op.in]: tokens } } }
        );
      }
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
