const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const { Op } = require('sequelize');
const User = require('../models/User');
const AgentType = require('../models/AgentType');
const multer = require('../config/multer');
const { wrapEmailHtml } = require('../utils/wrapEmailHtml');
const { verifyAccessToken } = require('../utils/jwt');

const mailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

function randomPassword(len = 10) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!';
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

// wire associations
User.belongsTo(AgentType, { as: 'division', foreignKey: 'division_id' });
User.belongsTo(AgentType, { as: 'duty', foreignKey: 'duty_id' });

const include = [
  { model: AgentType, as: 'division', attributes: ['id', 'name'] },
  { model: AgentType, as: 'duty', attributes: ['id', 'name'] },
];

function formatRow(req, row) {
  return {
    ...row.toJSON(),
    profile_photo_url: row.profile_photo ? `${req.protocol}://${req.get('host')}/storage/${row.profile_photo}` : null,
  };
}

async function ensureUniqueEmail(email, excludeId = null) {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) return null;

  const where = { email: normalized };
  if (excludeId) where.id = { [Op.ne]: Number(excludeId) };

  const existing = await User.findOne({ where });
  return existing ? 'This email is already in use. Please try another one.' : null;
}

// GET /api/agents (only type=agent rows)
router.get('/', async (req, res) => {
  try {
    const rows = await User.findAll({
      where: { type: 'agent' },
      include,
      order: [['id', 'DESC']],
    });
    res.json(rows.map((r) => formatRow(req, r)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/check-email', async (req, res) => {
  try {
    const email = String(req.query.email || '').trim().toLowerCase();
    const excludeId = req.query.exclude_id ? Number(req.query.exclude_id) : null;

    if (!email) return res.json({ exists: false });

    const message = await ensureUniqueEmail(email, excludeId);
    res.json({ exists: !!message });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/agents
router.post('/', multer.single('profile_photo'), async (req, res) => {
  try {
    const { first_name, last_name, division_id, duty_id,
      agency_number, phone_number, email, instagram, tiktok, bio } = req.body;
    const normalizedEmail = (email || '').trim().toLowerCase();

    const emailError = await ensureUniqueEmail(normalizedEmail);
    if (emailError) {
      return res.status(409).json({ message: emailError });
    }

    const plainPassword = randomPassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    let user;
    try {
      user = await User.create({
        type: 'agent',
        first_name, last_name,
        division_id: division_id || null, duty_id: duty_id || null,
        agency_number: agency_number || null, phone_number: phone_number || null,
        email: normalizedEmail || null,
        password: hashedPassword,
        instagram: instagram || null, tiktok: tiktok || null, bio: bio || null,
        profile_photo: null,
      });
    } catch (err) {
      if (err.original?.sqlState === '45000') {
        return res.status(409).json({ message: 'This email is already in use. Please try another one.' });
      }
      throw err;
    }

    if (req.file) {
      const ext = path.extname(req.file.filename);
      const destDir = path.join(__dirname, '../storage/app/public/users', String(user.id));
      fs.mkdirSync(destDir, { recursive: true });
      const destFile = path.join(destDir, `profile${ext}`);
      fs.renameSync(req.file.path, destFile);
      await user.update({ profile_photo: `app/public/users/${user.id}/profile${ext}` });
    }

    const full = await User.findByPk(user.id, { include });

    // send welcome email if email provided
    if (email) {
      const EmailTemplate = require('../models/EmailTemplate');
      let templateBody = ``;
      let emailSubject = '';

      try {
        const tmpl = await EmailTemplate.findOne({ where: { title: 'Welcome Agent Account' } });
        if (tmpl) {
          if (tmpl.subject) {
            emailSubject = tmpl.subject
              .replace(/\[firstName\]/gi, first_name)
              .replace(/\[lastName\]/gi, last_name || '')
              .replace(/\[email\]/gi, email);
          }
          if (tmpl.body) {
            templateBody = tmpl.body
              .replace(/\[firstName\]/gi, first_name)
              .replace(/\[lastName\]/gi, last_name || '')
              .replace(/\[email\]/gi, email)
              .replace(/\[password\]/gi, plainPassword);
          }
        }
      } catch (e) {
        // ignore
      }

      const { html, attachments } = await wrapEmailHtml(templateBody);
      mailer.sendMail({
        from: `${process.env.SMTP_FROM || process.env.SMTP_USER} <${process.env.SMTP_USER}>`,
        to: email,
        subject: emailSubject,
        html,
        attachments,
      }).catch((err) => console.error('Email error:', err));
    }

    res.status(201).json(formatRow(req, full));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/agents/:id
router.put('/:id', multer.single('profile_photo'), async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'Not found' });

    const { first_name, last_name, division_id, duty_id,
      agency_number, phone_number, email, instagram, tiktok, bio } = req.body;
    const normalizedEmail = (email || '').trim().toLowerCase();

    const emailError = await ensureUniqueEmail(normalizedEmail, req.params.id);
    if (emailError) {
      return res.status(409).json({ message: emailError });
    }

    let profile_photo = user.profile_photo;

    if (req.file) {
      if (user.profile_photo) {
        const oldPath = path.join(__dirname, '../storage', user.profile_photo);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      const ext = path.extname(req.file.filename);
      profile_photo = `app/public/users/${req.params.id}/profile${ext}`;
    }

    try {
      await user.update({
        first_name, last_name, profile_photo,
        division_id: division_id || null, duty_id: duty_id || null,
        agency_number: agency_number || null, phone_number: phone_number || null,
        email: normalizedEmail || null,
        instagram: instagram || null, tiktok: tiktok || null, bio: bio || null,
      });
    } catch (err) {
      if (err.original?.sqlState === '45000') {
        return res.status(409).json({ message: 'This email is already in use. Please try another one.' });
      }
      throw err;
    }

    const full = await User.findByPk(user.id, { include });
    res.json(formatRow(req, full));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/agents/:id/password (Admin only)
router.put('/:id/password', async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ message: 'Authorization token is required.' });
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return res.status(401).json({ message: 'Invalid or expired access token.' });
    }

    const actingUser = decoded?.user_id
      ? await User.findByPk(decoded.user_id, { attributes: ['id', 'type'] })
      : null;
    if (!actingUser || actingUser.type !== 'admin') {
      return res.status(403).json({ message: 'Only admins can change an agent password.' });
    }

    const { password, confirm_password } = req.body || {};
    const newPassword = String(password || '');
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    if (confirm_password !== undefined && newPassword !== String(confirm_password)) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    const agent = await User.findOne({ where: { id: req.params.id, type: 'agent' } });
    if (!agent) {
      return res.status(404).json({ message: 'Agent not found.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await agent.update({ password: hashedPassword });
    res.json({ message: 'Agent password updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/agents/:id
router.delete('/:id', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'Not found' });

    const dir = path.join(__dirname, '../storage/app/public/users', String(user.id));
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });

    await user.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
