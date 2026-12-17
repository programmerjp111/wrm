const router = require('express').Router({ mergeParams: true });
const Phase = require('../models/Phase');
const { resolveWorkflowId, resolveParamId } = require('../utils/idCrypto');

router.use(resolveParamId('workflowId', resolveWorkflowId, 'workflow reference', 'workflowId'));

// GET /api/workflows/:workflowId/phases
router.get('/', async (req, res) => {
  try {
    const rows = await Phase.findAll({
      where: { workflow_id: req.workflowId },
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/workflows/:workflowId/phases
router.post('/', async (req, res) => {
  try {
    const { name, descriptions, duration, sort_order } = req.body;
    const row = await Phase.create({ workflow_id: req.workflowId, name, descriptions, duration, sort_order: sort_order ?? 0 });
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/workflows/:workflowId/phases/:id/order
router.patch('/:id/order', async (req, res) => {
  try {
    const row = await Phase.findOne({ where: { id: req.params.id, workflow_id: req.workflowId } });
    if (!row) return res.status(404).json({ message: 'Not found' });
    await row.update({ sort_order: req.body.sort_order });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/workflows/:workflowId/phases/:id
router.put('/:id', async (req, res) => {
  try {
    const row = await Phase.findOne({ where: { id: req.params.id, workflow_id: req.workflowId } });
    if (!row) return res.status(404).json({ message: 'Not found' });
    const { name, descriptions, duration, sort_order } = req.body;
    await row.update({ name, descriptions, duration, sort_order });
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/workflows/:workflowId/phases/:id
router.delete('/:id', async (req, res) => {
  try {
    const row = await Phase.findOne({ where: { id: req.params.id, workflow_id: req.workflowId } });
    if (!row) return res.status(404).json({ message: 'Not found' });
    await row.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
