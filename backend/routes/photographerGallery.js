const router = require('express').Router({ mergeParams: true });
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const PhotographerGallery = require('../models/PhotographerGallery');
const { resolvePhotographerId, resolveParamId } = require('../utils/idCrypto');

router.use(resolveParamId('photographerId', resolvePhotographerId, 'photographer reference', 'photographerId'));

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const dir = path.join(__dirname, '../storage/app/public/photographer-gallery', String(req.photographerId));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `img-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Only image files allowed.'));
    cb(null, true);
  },
  limits: { fileSize: 20 * 1024 * 1024 },
});

function imgUrl(req, row) {
  const base = `${req.protocol}://${req.get('host')}/storage`;
  return { ...row.toJSON(), image_url: `${base}/${row.image}` };
}

// GET /api/photographers/:photographerId/gallery
router.get('/', async (req, res) => {
  try {
    const rows = await PhotographerGallery.findAll({
      where: { photographer_id: req.photographerId },
      order: [['id', 'ASC']],
    });
    res.json(rows.map((r) => imgUrl(req, r)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/photographers/:photographerId/gallery (multiple images)
router.post('/', (req, res) => {
  upload.array('images', 50)(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      if (!req.files?.length) return res.status(400).json({ message: 'No images uploaded.' });
      const rows = await PhotographerGallery.bulkCreate(
        req.files.map((f) => ({
          photographer_id: req.photographerId,
          image: `app/public/photographer-gallery/${req.photographerId}/${f.filename}`,
          size: String(f.size),
          mime_type: f.mimetype,
        }))
      );
      const full = await PhotographerGallery.findAll({ where: { id: rows.map((r) => r.id) } });
      res.status(201).json(full.map((r) => imgUrl(req, r)));
    } catch (e) {
      res.status(500).json({ message: e.message });
    }
  });
});

// PUT /api/photographers/:photographerId/gallery/:id (replace image)
router.put('/:id', (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    try {
      const row = await PhotographerGallery.findOne({
        where: { id: req.params.id, photographer_id: req.photographerId },
      });
      if (!row) return res.status(404).json({ message: 'Not found' });
      if (!req.file) return res.status(400).json({ message: 'No image provided.' });

      // delete old file
      const old = path.join(__dirname, '../storage', row.image);
      if (fs.existsSync(old)) fs.unlinkSync(old);

      const image = `app/public/photographer-gallery/${req.photographerId}/${req.file.filename}`;
      await row.update({ image, size: String(req.file.size), mime_type: req.file.mimetype });
      res.json(imgUrl(req, row));
    } catch (e) {
      res.status(500).json({ message: e.message });
    }
  });
});

// DELETE /api/photographers/:photographerId/gallery/:id
router.delete('/:id', async (req, res) => {
  try {
    const row = await PhotographerGallery.findOne({
      where: { id: req.params.id, photographer_id: req.photographerId },
    });
    if (!row) return res.status(404).json({ message: 'Not found' });
    const filePath = path.join(__dirname, '../storage', row.image);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await row.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
