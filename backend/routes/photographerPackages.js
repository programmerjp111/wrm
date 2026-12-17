const router = require('express').Router({ mergeParams: true });
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const PhotographerPackage = require('../models/PhotographerPackage');
const { resolvePhotographerId, resolveParamId } = require('../utils/idCrypto');

router.use(resolveParamId('photographerId', resolvePhotographerId, 'photographer reference', 'photographerId'));

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const dir = path.join(__dirname, '../storage/app/public/photographer-packages', String(req.photographerId || 'temp'));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `pkg-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Only image files allowed.'));
    cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
}).single('photo');

function withUrl(req, r) {
  const base = `${req.protocol}://${req.get('host')}/storage`;
  return {
    ...r.toJSON(),
    photo_url: r.photo ? `${base}/${r.photo}` : null,
  };
}

// GET /api/photographers/:photographerId/packages
router.get('/', async (req, res) => {
  try {
    const rows = await PhotographerPackage.findAll({
      where: { photographer_id: req.photographerId },
      order: [['id', 'ASC']],
    });
    res.json(rows.map((r) => withUrl(req, r)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/photographers/:photographerId/packages
router.post('/', (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      const { title, description, shoot_duration, price } = req.body;
      let photo = null;
      if (req.file) {
        photo = `app/public/photographer-packages/${req.photographerId}/${req.file.filename}`;
      }
      const pkg = await PhotographerPackage.create({
        photographer_id: req.photographerId,
        title, description: description || null,
        shoot_duration: shoot_duration || null,
        price: price || null,
        photo,
      });
      res.status(201).json(withUrl(req, pkg));
    } catch (e) {
      res.status(500).json({ message: e.message });
    }
  });
});

// PUT /api/photographers/:photographerId/packages/:id
router.put('/:id', (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      const pkg = await PhotographerPackage.findOne({
        where: { id: req.params.id, photographer_id: req.photographerId },
      });
      if (!pkg) return res.status(404).json({ message: 'Not found' });

      const { title, description, shoot_duration, price } = req.body;
      let { photo } = pkg;

      if (req.file) {
        if (pkg.photo) {
          const old = path.join(__dirname, '../storage', pkg.photo);
          if (fs.existsSync(old)) fs.unlinkSync(old);
        }
        photo = `app/public/photographer-packages/${req.photographerId}/${req.file.filename}`;
      }

      await pkg.update({ title, description: description || null, shoot_duration: shoot_duration || null, price: price || null, photo });
      res.json(withUrl(req, pkg));
    } catch (e) {
      res.status(500).json({ message: e.message });
    }
  });
});

// DELETE /api/photographers/:photographerId/packages/:id
router.delete('/:id', async (req, res) => {
  try {
    const pkg = await PhotographerPackage.findOne({
      where: { id: req.params.id, photographer_id: req.photographerId },
    });
    if (!pkg) return res.status(404).json({ message: 'Not found' });
    if (pkg.photo) {
      const filePath = path.join(__dirname, '../storage', pkg.photo);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await pkg.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
