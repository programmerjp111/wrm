const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');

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

    res.json({
      user: {
        id: user.id,
        type: user.type,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        profile_photo_url,
      },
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

module.exports = router;
