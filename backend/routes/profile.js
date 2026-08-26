const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const multer = require('../config/multer');

const ADMIN_ID = 1;

function formatRow(req, row) {
  return {
    ...row.toJSON(),
    profile_photo_url: row.profile_photo
      ? `${req.protocol}://${req.get('host')}/storage/${row.profile_photo}`
      : null,
  };
}

// GET /api/profile
router.get('/', async (req, res) => {
  try {
    const user = await User.findByPk(ADMIN_ID);
    if (!user) return res.status(404).json({ message: 'Not found' });
    res.json(formatRow(req, user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/profile
router.put('/', multer.single('profile_photo'), async (req, res) => {
  try {
    const user = await User.findByPk(ADMIN_ID);
    if (!user) return res.status(404).json({ message: 'Not found' });

    const { first_name, last_name, email, phone_number, instagram, tiktok, bio } = req.body;

    let profile_photo = user.profile_photo;

    if (req.body.remove_photo === 'true') {
      if (user.profile_photo) {
        const oldPath = path.join(__dirname, '../storage', user.profile_photo);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      profile_photo = null;
    } else if (req.file) {
      if (user.profile_photo) {
        const oldPath = path.join(__dirname, '../storage', user.profile_photo);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      const ext = path.extname(req.file.filename);
      const destDir = path.join(__dirname, '../storage/app/public/users', String(ADMIN_ID));
      fs.mkdirSync(destDir, { recursive: true });
      const destFile = path.join(destDir, `profile${ext}`);
      fs.renameSync(req.file.path, destFile);
      profile_photo = `app/public/users/${ADMIN_ID}/profile${ext}`;
    }

    await user.update({
      first_name, last_name, profile_photo,
      email: email || null,
      phone_number: phone_number || null,
      instagram: instagram || null,
      tiktok: tiktok || null,
      bio: bio || null,
    });

    res.json(formatRow(req, user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
