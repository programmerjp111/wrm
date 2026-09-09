const router = require('express').Router({ mergeParams: true });
const { Op } = require('sequelize');
const Stage = require('../models/Stage');
const User = require('../models/User');
const Step = require('../models/Step');

const agentInclude = { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name'] };

// GET /api/phases/:phaseId/stages
router.get('/', async (req, res) => {
  try {
    const stages = await Stage.findAll({
      where: { phase_id: req.params.phaseId, parent_id: null },
      include: [
        { model: Stage, as: 'options', order: [['id', 'ASC']] },
        agentInclude,
      ],
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });

    const allStageIds = [];
    stages.forEach((s) => {
      allStageIds.push(s.id);
      (s.options || []).forEach((opt) => allStageIds.push(opt.id));
    });

    const steps = allStageIds.length
      ? await Step.findAll({
          where: {
            [Op.or]: [
              { stage_id: allStageIds },
              { option_id: allStageIds },
            ],
          },
          order: [['sort_order', 'ASC'], ['id', 'ASC']],
        })
      : [];

    const result = stages.map((st) => {
      const json = st.toJSON();
      const stageSteps = steps.filter((step) => Number(step.stage_id) === Number(st.id) && !step.option_id);
      json.steps = stageSteps;

      if (Array.isArray(json.options)) {
        json.options = json.options.map((opt) => {
          const optSteps = steps.filter((step) => Number(step.option_id) === Number(opt.id) || (Number(step.stage_id) === Number(opt.id) && !step.option_id));
          return {
            ...opt,
            steps: optSteps,
          };
        });
      }
      return json;
    });

    res.json(result);
  } catch (err) {
    console.error('GET stages error:', err.message);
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

// PUT /api/phases/:phaseId/stages/:stageId/groups/rename
router.put('/:stageId/groups/rename', async (req, res) => {
  try {
    const { old_name, new_name, option_id } = req.body;
    const stageId = req.params.stageId;

    const childOptions = await Stage.findAll({ where: { parent_id: stageId }, attributes: ['id'] });
    const allTargetIds = [Number(stageId), ...childOptions.map((o) => Number(o.id))];
    if (option_id) {
      allTargetIds.push(Number(option_id));
    }

    const whereClause = {
      [Op.or]: [
        { stage_id: allTargetIds },
        { option_id: allTargetIds },
      ],
    };

    if (old_name !== undefined && old_name !== null) {
      whereClause.group_name = old_name;
    } else {
      whereClause.group_name = null;
    }

    const [updatedCount] = await Step.update(
      { group_name: new_name },
      { where: whereClause }
    );
    console.log(`[Group Rename] Stage: ${stageId}, Old: "${old_name}", New: "${new_name}", Updated: ${updatedCount} rows`);
    res.json({ success: true, updatedCount });
  } catch (err) {
    console.error('Error renaming group:', err);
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

// PATCH /api/phases/:phaseId/stages/:id/move — change phase + sort_order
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

// Step CRUD endpoints
// POST /api/phases/:phaseId/stages/:stageId/steps
router.post('/:stageId/steps', async (req, res) => {
  try {
    const { option_id, group_name, kind, type, actor, title, note, content, outcomes, conditions, settings, sort_order } = req.body;
    const step = await Step.create({
      stage_id: req.params.stageId,
      option_id: option_id || null,
      group_name: group_name || null,
      type: kind || type || 'view_content',
      actor: actor || 'talent',
      title: title || 'New Step',
      content: note || content || null,
      outcomes: outcomes || null,
      conditions: conditions || null,
      settings: settings || null,
      sort_order: sort_order || 0,
    });
    res.status(201).json(step);
  } catch (err) {
    console.error('Error creating step:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/phases/:phaseId/stages/:stageId/steps/:stepId
router.put('/:stageId/steps/:stepId', async (req, res) => {
  try {
    const step = await Step.findOne({ where: { id: req.params.stepId } });
    if (!step) return res.status(404).json({ message: 'Step not found' });
    const { option_id, group_name, kind, type, actor, title, note, content, outcomes, conditions, settings, sort_order } = req.body;
    await step.update({
      option_id: option_id !== undefined ? option_id : step.option_id,
      group_name: group_name !== undefined ? group_name : step.group_name,
      type: kind || type || step.type,
      actor: actor || step.actor,
      title: title || step.title,
      content: note !== undefined ? note : (content !== undefined ? content : step.content),
      outcomes: outcomes !== undefined ? outcomes : step.outcomes,
      conditions: conditions !== undefined ? conditions : step.conditions,
      settings: settings !== undefined ? settings : step.settings,
      sort_order: sort_order !== undefined ? sort_order : step.sort_order,
    });
    res.json(step);
  } catch (err) {
    console.error('Error updating step:', err);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/phases/:phaseId/stages/:stageId/steps/:stepId
router.delete('/:stageId/steps/:stepId', async (req, res) => {
  try {
    const step = await Step.findOne({ where: { id: req.params.stepId } });
    if (!step) return res.status(404).json({ message: 'Step not found' });
    await step.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});



module.exports = router;
