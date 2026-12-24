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

    const talent = await Talent.findOne({ where: { login_id: login.id } });
    if (!talent) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const { primary, accounts } = await getAccessibleTalentAccounts(login.id, talent.id);

    const accessToken = generateAccessToken(talent.id, 'talent', {
      email: talent.email,
      login_id: login.id,
      primary_talent_id: primary?.id ?? talent.id,
    });

    await login.update({
      token: accessToken,
      device_id: body.device_id ? String(body.device_id).trim() : login.device_id,
      fcm_token: body.fcm_token ? String(body.fcm_token).trim() : login.fcm_token,
    });

    const device = await upsertDeviceSession({
      userId: talent.id,
      userType: 'talent',
      req,
      body,
      accessToken,
    });

    res.json({
      talent: talent.toJSON(),
      accounts: accounts.map((row) => row.toJSON()),
      access_token: accessToken,
      device,
    });
  } catch (err) {
    console.error('Talent login error:', err);
    res.status(500).json({ message: err.message || 'Login failed' });
  }
});

// POST /api/auth/talent/register (activate invited profile or create new talent account)
router.post('/talent/register', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const body = req.body || {};
    const { password } = body;
    const normalizedEmail = normalizeEmail(body.email);
    if (!normalizedEmail || !password) {
      await t.rollback();
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const nameParts = resolveNameParts(body);
    const guardianParts = resolveGuardianParts(body);
    const phone = normalizeNullable(body.phone_number ?? body.phone);
    const rawCcEmail = body.cc_email !== undefined ? body.cc_email : body.guardian_email;
    const ccEmail = normalizeNullable(rawCcEmail);

    let talent = await Talent.findOne({ where: { email: normalizedEmail }, transaction: t });
    let login = await TalentLogin.findOne({ where: { email: normalizedEmail }, transaction: t });
    if (!login && talent?.login_id) {
      login = await TalentLogin.findByPk(talent.login_id, { transaction: t });
    }

    if (login && login.password) {
      await t.rollback();
      return res.status(409).json({ message: 'An account with this email is already registered.' });
    }

    if (!talent) {
      if (!nameParts.first_name) {
        await t.rollback();
        return res.status(400).json({ message: 'First name is required.' });
      }

      // If a CC/guardian email matches an existing talent login, link its login id as optional_id.
      let linkedOptionalId = null;
      if (ccEmail && ccEmail !== normalizedEmail) {
        const ccLogin = await findTalentLoginByEmail(ccEmail, { transaction: t });
        if (ccLogin) linkedOptionalId = Number(ccLogin.id);
      }

      const talentCode = await generateUniqueTalentCode(t);
      login = await createTalentLogin({
        email: normalizedEmail,
        passwordHash,
        isActive: true,
        isPasswordUpdated: true,
        transaction: t,
      });

      talent = await Talent.create(
        {
          talent_code: talentCode,
          login_id: login.id,
          optional_id: linkedOptionalId,
          email: normalizedEmail,
          cc_email: ccEmail,
          first_name: nameParts.first_name,
          last_name: nameParts.last_name,
          phone_number: phone,
          guardian_first_name: guardianParts.guardian_first_name ?? null,
          guardian_last_name: guardianParts.guardian_last_name ?? null,
          guardian_phone: normalizeNullable(body.guardian_phone),
          instagram: normalizeNullable(body.instagram),
          tiktok: normalizeNullable(body.tiktok),
          type: body.type || 'Model',
          division: normalizeNullable(body.division),
          location: body.location || 'In town',
        },
        { transaction: t }
      );
    } else {
      if (login) {
        await login.update(
          {
            email: normalizedEmail,
            password: passwordHash,
            is_active: true,
            is_password_updated: true,
          },
          { transaction: t }
        );
      } else {
        login = await createTalentLogin({
          email: normalizedEmail,
          passwordHash,
          isActive: true,
          isPasswordUpdated: true,
          transaction: t,
        });
      }

      const talentUpdates = { login_id: login.id };
      if (nameParts.first_name) talentUpdates.first_name = nameParts.first_name;
      if (nameParts.last_name) talentUpdates.last_name = nameParts.last_name;
      if (phone) talentUpdates.phone_number = phone;
      if (ccEmail) {
        talentUpdates.cc_email = ccEmail;
        if (ccEmail !== normalizedEmail) {
          const ccLogin = await findTalentLoginByEmail(ccEmail, {
            excludeLoginId: login.id,
            transaction: t,
          });
          if (ccLogin && !ccLogin.is_self) talentUpdates.optional_id = Number(ccLogin.id);
        }
      }
      if (body.guardian_phone) talentUpdates.guardian_phone = normalizeNullable(body.guardian_phone);
      if (guardianParts.guardian_first_name !== undefined) {
        talentUpdates.guardian_first_name = guardianParts.guardian_first_name;
      }
      if (guardianParts.guardian_last_name !== undefined) {
        talentUpdates.guardian_last_name = guardianParts.guardian_last_name;
      }
      if (body.instagram !== undefined) talentUpdates.instagram = normalizeNullable(body.instagram);
      if (body.tiktok !== undefined) talentUpdates.tiktok = normalizeNullable(body.tiktok);
      await talent.update(talentUpdates, { transaction: t });
    }

    await t.commit();

    const accessToken = generateAccessToken(talent.id, 'talent', {
      email: talent.email,
      login_id: talent.login_id,
      primary_talent_id: talent.id,
    });
    if (login) {
      await login.update({
        token: accessToken,
        device_id: body.device_id ? String(body.device_id).trim() : login.device_id,
        fcm_token: body.fcm_token ? String(body.fcm_token).trim() : login.fcm_token,
      });
    }

    const device = await upsertDeviceSession({
      userId: talent.id,
      userType: 'talent',
      req,
      body,
      accessToken,
    });

    res.status(201).json({
      talent: talent.toJSON(),
      access_token: accessToken,
      device,
    });
  } catch (err) {
    await t.rollback();
    if (err?.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    console.error('Talent register error:', err);
    res.status(500).json({ message: err.message || 'Registration failed' });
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
