const router = require('express').Router();
const PhotographerStyle = require('../models/PhotographerStyle');

// GET /api/photographer-styles
router.get('/', async (req, res) => {
  try {
    const rows = await PhotographerStyle.findAll({ order: [['id', 'ASC']] });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/photographer-styles
router.post('/', async (req, res) => {
  try {
    const { name, description } = req.body;
    const row = await PhotographerStyle.create({ name, description });
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/photographer-styles/:id
router.put('/:id', async (req, res) => {
  try {
    const row = await PhotographerStyle.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    const { name, description } = req.body;
    await row.update({ name, description });
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/photographer-styles/:id
router.delete('/:id', async (req, res) => {
  try {
    const row = await PhotographerStyle.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    await row.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
