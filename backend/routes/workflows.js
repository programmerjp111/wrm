const router = require('express').Router();
const Workflow = require('../models/Workflow');

// GET /api/workflows
router.get('/', async (req, res) => {
  try {
    const rows = await Workflow.findAll({ order: [['id', 'ASC']] });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/workflows/:id
router.get('/:id', async (req, res) => {
  try {
    const row = await Workflow.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/workflows
router.post('/', async (req, res) => {
  try {
    const { name, description, status } = req.body;
    const row = await Workflow.create({ name, description, status });
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/workflows/:id
router.put('/:id', async (req, res) => {
  try {
    const row = await Workflow.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    const { name, description, status } = req.body;
    await row.update({ name, description, status });
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/workflows/:id
router.delete('/:id', async (req, res) => {
  try {
    const row = await Workflow.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    await row.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
