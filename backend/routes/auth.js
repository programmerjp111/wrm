const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Talent = require('../models/Talent');
const Device = require('../models/Device');
const { signAccessToken } = require('../utils/jwt');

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

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required.' });

    const normalizedEmail = String(email).trim().toLowerCase();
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
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const talent = await Talent.findOne({ where: { email: normalizedEmail } });
    if (!talent) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }
    if (!talent.password) {
      return res.status(401).json({ message: 'Account not activated yet. Please complete sign-up first.' });
    }

    const valid = await bcrypt.compare(password, talent.password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    if (talent.status === 'invited') {
      await talent.update({ status: 'active' });
    }

    const accessToken = generateAccessToken(talent.id, 'talent', {
      email: talent.email,
    });
    const device = await upsertDeviceSession({
      userId: talent.id,
      userType: 'talent',
      req,
      body: req.body,
      accessToken,
    });

    const talentJson = talent.toJSON();
    delete talentJson.password;

    res.json({
      talent: talentJson,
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
  try {
    const { full_name, email, password, phone, dob } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const passwordHash = await bcrypt.hash(String(password), 10);

    let talent = await Talent.findOne({ where: { email: normalizedEmail } });
    if (talent) {
      if (talent.password) {
        return res.status(409).json({ message: 'An account with this email is already registered.' });
      }
      await talent.update({
        password: passwordHash,
        full_name: full_name ? String(full_name).trim() : talent.full_name,
        phone: phone || talent.phone,
        dob: dob || talent.dob,
        status: talent.status === 'invited' ? 'active' : talent.status,
      });
    } else {
      if (!full_name || !String(full_name).trim()) {
        return res.status(400).json({ message: 'Full name is required.' });
      }
      talent = await Talent.create({
        full_name: String(full_name).trim(),
        email: normalizedEmail,
        password: passwordHash,
        phone: phone || null,
        dob: dob || null,
        status: 'active',
      });
    }

    const accessToken = generateAccessToken(talent.id, 'talent', {
      email: talent.email,
    });
    const device = await upsertDeviceSession({
      userId: talent.id,
      userType: 'talent',
      req,
      body: req.body,
      accessToken,
    });

    const talentJson = talent.toJSON();
    delete talentJson.password;

    res.status(201).json({
      talent: talentJson,
      access_token: accessToken,
      device,
    });
  } catch (err) {
    console.error('Talent register error:', err);
    res.status(500).json({ message: err.message || 'Registration failed' });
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

    await device.update({ fcm_token: String(fcm_token).trim() });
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

    await Device.update({ is_active: false }, { where });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
