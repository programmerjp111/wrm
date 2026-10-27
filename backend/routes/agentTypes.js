const router = require('express').Router();
const AgentType = require('../models/AgentType');

// GET /api/agent-types?type=divisions|duties
router.get('/', async (req, res) => {
  try {
    const where = req.query.type ? { type: req.query.type } : {};
    const rows = await AgentType.findAll({ where, order: [['id', 'ASC']] });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/agent-types
router.post('/', async (req, res) => {
  try {
    const { type, name, description } = req.body;
    const row = await AgentType.create({ type, name, description });
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/agent-types/:id
router.put('/:id', async (req, res) => {
  try {
    const row = await AgentType.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    const { name, description } = req.body;
    await row.update({ name, description });
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/agent-types/:id
router.delete('/:id', async (req, res) => {
  try {
    const row = await AgentType.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    await row.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
