const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const AgentType = require('../models/AgentType');
const multer = require('../config/multer');

// wire associations
User.belongsTo(AgentType, { as: 'division', foreignKey: 'division_id' });
User.belongsTo(AgentType, { as: 'duty', foreignKey: 'duty_id' });

const include = [
  { model: AgentType, as: 'division', attributes: ['id', 'name'] },
  { model: AgentType, as: 'duty',     attributes: ['id', 'name'] },
];

function formatRow(req, row) {
  return {
    ...row.toJSON(),
    profile_photo_url: row.profile_photo ? `${req.protocol}://${req.get('host')}/storage/${row.profile_photo}` : null,
  };
}

// GET /api/agents  (only type=agent rows)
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

// POST /api/agents
router.post('/', multer.single('profile_photo'), async (req, res) => {
  try {
    const { first_name, last_name, division_id, duty_id,
            agency_number, phone_number, instagram, tiktok, bio } = req.body;

    const user = await User.create({
      type: 'agent',
      first_name, last_name,
      division_id: division_id || null, duty_id: duty_id || null,
      agency_number: agency_number || null, phone_number: phone_number || null,
      instagram: instagram || null, tiktok: tiktok || null, bio: bio || null,
      profile_photo: null,
    });

    if (req.file) {
      const ext = path.extname(req.file.filename);
      const destDir = path.join(__dirname, '../storage/app/public/users', String(user.id));
      fs.mkdirSync(destDir, { recursive: true });
      const destFile = path.join(destDir, `profile${ext}`);
      fs.renameSync(req.file.path, destFile);
      await user.update({ profile_photo: `app/public/users/${user.id}/profile${ext}` });
    }

    const full = await User.findByPk(user.id, { include });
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
            agency_number, phone_number, instagram, tiktok, bio } = req.body;

    let profile_photo = user.profile_photo;

    if (req.file) {
      if (user.profile_photo) {
        const oldPath = path.join(__dirname, '../storage', user.profile_photo);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      const ext = path.extname(req.file.filename);
      profile_photo = `app/public/users/${req.params.id}/profile${ext}`;
    }

    await user.update({
      first_name, last_name, profile_photo,
      division_id: division_id || null, duty_id: duty_id || null,
      agency_number: agency_number || null, phone_number: phone_number || null,
      instagram: instagram || null, tiktok: tiktok || null, bio: bio || null,
    });

    const full = await User.findByPk(user.id, { include });
    res.json(formatRow(req, full));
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
