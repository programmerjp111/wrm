const router = require('express').Router({ mergeParams: true });
const Stage = require('../models/Stage');
const User = require('../models/User');

const agentInclude = { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name'] };

// GET /api/phases/:phaseId/stages
router.get('/', async (req, res) => {
  try {
    const rows = await Stage.findAll({
      where: { phase_id: req.params.phaseId, parent_id: null },
      include: [
        { model: Stage, as: 'options', order: [['id', 'ASC']] },
        agentInclude,
      ],
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/phases/:phaseId/stages
router.post('/', async (req, res) => {
  try {
    const { name, description, agent_id, duration, parent_id, options } = req.body;
    const phaseId = req.params.phaseId;

    let sort_order = 0;
    if (!parent_id) {
      const max = await Stage.max('sort_order', { where: { phase_id: phaseId, parent_id: null } });
      sort_order = (max ?? 0) + 1;
    }

    const stage = await Stage.create({
      phase_id: phaseId, parent_id: parent_id ?? null,
      name, description, agent_id: agent_id ?? null, duration, sort_order,
    });

    if (!parent_id && Array.isArray(options) && options.length) {
      await Stage.bulkCreate(
        options.map((optName) => ({ phase_id: phaseId, parent_id: stage.id, name: optName, sort_order: 0 }))
      );
    }

    const full = await Stage.findByPk(stage.id, {
      include: [{ model: Stage, as: 'options' }, agentInclude],
    });
    res.status(201).json(full);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/phases/:phaseId/stages/:id
router.put('/:id', async (req, res) => {
  try {
    const stage = await Stage.findOne({ where: { id: req.params.id, phase_id: req.params.phaseId } });
    if (!stage) return res.status(404).json({ message: 'Not found' });
    const { name, description, agent_id, duration, options, rules } = req.body;
    await stage.update({ name, description, agent_id: agent_id ?? null, duration, rules: rules?.length ? rules : null });

    if (Array.isArray(options)) {
      const existing = await Stage.findAll({ where: { parent_id: stage.id } });
      const submittedIds = options.filter((o) => o.id).map((o) => Number(o.id));

      for (const opt of existing) {
        if (!submittedIds.includes(opt.id)) await opt.destroy();
      }
      for (const opt of options) {
        if (opt.id) {
          const row = existing.find((e) => e.id === Number(opt.id));
          if (row) await row.update({ name: opt.name });
        } else {
          await Stage.create({ phase_id: stage.phase_id, parent_id: stage.id, name: opt.name, sort_order: 0 });
        }
      }
    }

    const full = await Stage.findByPk(stage.id, {
      include: [
        { model: Stage, as: 'options', order: [['id', 'ASC']] },
        agentInclude,
      ],
    });
    res.json(full);
  } catch (err) {
    console.error('PUT stage error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/phases/:phaseId/stages/:id/rules
router.patch('/:id/rules', async (req, res) => {
  try {
    const stage = await Stage.findOne({ where: { id: req.params.id, phase_id: req.params.phaseId, parent_id: null } });
    if (!stage) return res.status(404).json({ message: 'Not found' });
    await stage.update({ rules: req.body.rules?.length ? req.body.rules : null });
    res.json({ rules: stage.rules });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/phases/:phaseId/stages/:id/order
router.patch('/:id/order', async (req, res) => {
  try {
    const stage = await Stage.findOne({ where: { id: req.params.id, phase_id: req.params.phaseId, parent_id: null } });
    if (!stage) return res.status(404).json({ message: 'Not found' });
    await stage.update({ sort_order: req.body.sort_order });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/phases/:phaseId/stages/:id/move  — change phase + sort_order
router.patch('/:id/move', async (req, res) => {
  try {
    const stage = await Stage.findOne({ where: { id: req.params.id, parent_id: null } });
    if (!stage) return res.status(404).json({ message: 'Not found' });
    await stage.update({ phase_id: req.body.phase_id, sort_order: req.body.sort_order ?? stage.sort_order });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/phases/:phaseId/stages/:id
router.delete('/:id', async (req, res) => {
  try {
    const stage = await Stage.findOne({ where: { id: req.params.id, phase_id: req.params.phaseId } });
    if (!stage) return res.status(404).json({ message: 'Not found' });
    await stage.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
