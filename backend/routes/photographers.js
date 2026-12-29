const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Photographer = require('../models/Photographer');
const PhotographerStyle = require('../models/PhotographerStyle');

// ── multer ────────────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination(req, file, cb) {
    const id = req.params.id || 'temp';
    const dir = path.join(__dirname, '../storage/app/public/photographers', String(id));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const prefix = file.fieldname === 'profile_photo' ? 'profile' : 'resource';
    cb(null, `${prefix}${ext}`);
  },
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'profile_photo' && !file.mimetype.startsWith('image/')) {
      return cb(new Error('Profile photo must be an image.'));
    }
    cb(null, true);
  },
  limits: { fileSize: 10 * 1024 * 1024 },
}).fields([{ name: 'profile_photo', maxCount: 1 }, { name: 'resource', maxCount: 1 }]);

// ── associations ──────────────────────────────────────────────────────────────
Photographer.belongsTo(PhotographerStyle, { as: 'style', foreignKey: 'photographer_style_id' });

const include = [{ model: PhotographerStyle, as: 'style', attributes: ['id', 'name'] }];

const { encodePhotographerRef, resolvePhotographerId, resolveParamId } = require('../utils/idCrypto');

router.param('id', resolveParamId('id', resolvePhotographerId, 'photographer reference'));

function withUrls(req, r) {
  const base = `${req.protocol}://${req.get('host')}/storage`;
  return {
    ...r.toJSON(),
    ref_id: encodePhotographerRef(r.id),
    profile_photo_url: r.profile_photo ? `${base}/${r.profile_photo}` : null,
    resource_url: r.resource ? `${base}/${r.resource}` : null,
  };
}

// GET /api/photographers
router.get('/', async (req, res) => {
  try {
    const rows = await Photographer.findAll({ include, order: [['id', 'DESC']] });
    res.json(rows.map((r) => withUrls(req, r)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/photographers/:id
router.get('/:id', async (req, res) => {
  try {
    const row = await Photographer.findByPk(req.params.id, { include });
    if (!row) return res.status(404).json({ message: 'Not found' });
    res.json(withUrls(req, row));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/photographers
router.post('/', (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      const { type, photographer_style_id, first_name, last_name, email,
              phone_number, website, rate, instagram, bio, payment_terms } = req.body;

      const photographer = await Photographer.create({
        type: type || 'represented',
        photographer_style_id: photographer_style_id || null,
        first_name, last_name,
        email: email || null, phone_number: phone_number || null,
        website: website || null, rate: rate || null,
        instagram: instagram || null, bio: bio || null,
        payment_terms: payment_terms || null,
        profile_photo: null, resource: null,
      });

      // move files from temp → photographers/{id}/
      const tempDir = path.join(__dirname, '../storage/app/public/photographers/temp');
      const destDir = path.join(__dirname, '../storage/app/public/photographers', String(photographer.id));
      fs.mkdirSync(destDir, { recursive: true });

      let profile_photo = null;
      let resource = null;

      if (req.files?.profile_photo?.[0]) {
        const f = req.files.profile_photo[0];
        const ext = path.extname(f.filename);
        const dest = path.join(destDir, `profile${ext}`);
        fs.renameSync(f.path, dest);
        profile_photo = `app/public/photographers/${photographer.id}/profile${ext}`;
      }
      if (req.files?.resource?.[0]) {
        const f = req.files.resource[0];
        const ext = path.extname(f.filename);
        const dest = path.join(destDir, `resource${ext}`);
        fs.renameSync(f.path, dest);
        resource = `app/public/photographers/${photographer.id}/resource${ext}`;
      }

      // clean up temp dir if empty
      if (fs.existsSync(tempDir) && fs.readdirSync(tempDir).length === 0) {
        fs.rmdirSync(tempDir);
      }

      await photographer.update({ profile_photo, resource });
      const full = await Photographer.findByPk(photographer.id, { include });
      res.status(201).json(withUrls(req, full));
    } catch (e) {
      res.status(500).json({ message: e.message });
    }
  });
});

// PUT /api/photographers/:id
router.put('/:id', (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      const photographer = await Photographer.findByPk(req.params.id);
      if (!photographer) return res.status(404).json({ message: 'Not found' });

      const { type, photographer_style_id, first_name, last_name, email,
              phone_number, website, rate, instagram, bio, payment_terms } = req.body;

      let { profile_photo, resource } = photographer;

      if (req.files?.profile_photo?.[0]) {
        if (photographer.profile_photo) {
          const old = path.join(__dirname, '../storage', photographer.profile_photo);
          if (fs.existsSync(old)) fs.unlinkSync(old);
        }
        const f = req.files.profile_photo[0];
        const ext = path.extname(f.filename);
        profile_photo = `app/public/photographers/${req.params.id}/profile${ext}`;
      }
      if (req.files?.resource?.[0]) {
        if (photographer.resource) {
          const old = path.join(__dirname, '../storage', photographer.resource);
          if (fs.existsSync(old)) fs.unlinkSync(old);
        }
        const f = req.files.resource[0];
        const ext = path.extname(f.filename);
        resource = `app/public/photographers/${req.params.id}/resource${ext}`;
      }

      await photographer.update({
        type: type || photographer.type,
        photographer_style_id: photographer_style_id || null,
        first_name, last_name,
        email: email || null, phone_number: phone_number || null,
        website: website || null, rate: rate || null,
        instagram: instagram || null, bio: bio || null,
        payment_terms: payment_terms || null,
        profile_photo, resource,
      });

      const full = await Photographer.findByPk(photographer.id, { include });
      res.json(withUrls(req, full));
    } catch (e) {
      res.status(500).json({ message: e.message });
    }
  });
});

// DELETE /api/photographers/:id
router.delete('/:id', async (req, res) => {
  try {
    const photographer = await Photographer.findByPk(req.params.id);
    if (!photographer) return res.status(404).json({ message: 'Not found' });
    const dir = path.join(__dirname, '../storage/app/public/photographers', String(photographer.id));
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
    await photographer.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
