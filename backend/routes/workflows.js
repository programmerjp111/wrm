const router = require('express').Router();
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Workflow = require('../models/Workflow');
const Phase = require('../models/Phase');
const Stage = require('../models/Stage');
const Step = require('../models/Step');
const Document = require('../models/Document');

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

// POST /api/workflows/:id/publish
router.post('/:id/publish', async (req, res) => {
  try {
    const row = await Workflow.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Not found' });
    await row.update({ status: 'published' });
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/workflows/:id/duplicate
router.post('/:id/duplicate', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const source = await Workflow.findByPk(req.params.id, { transaction: t });
    if (!source) {
      await t.rollback();
      return res.status(404).json({ message: 'Not found' });
    }

    const newWorkflow = await Workflow.create(
      {
        name: `${source.name} (Copy)`,
        description: source.description,
        status: 'default',
      },
      { transaction: t }
    );

    const phases = await Phase.findAll({
      where: { workflow_id: source.id },
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
      transaction: t,
    });

    const stageIdMap = new Map();
    const allOldStageIds = [];

    for (const phase of phases) {
      const newPhase = await Phase.create(
        {
          workflow_id: newWorkflow.id,
          name: phase.name,
          descriptions: phase.descriptions,
          duration: phase.duration,
          sort_order: phase.sort_order,
        },
        { transaction: t }
      );

      const parentStages = await Stage.findAll({
        where: { phase_id: phase.id, parent_id: null },
        order: [['sort_order', 'ASC'], ['id', 'ASC']],
        transaction: t,
      });

      for (const st of parentStages) {
        allOldStageIds.push(st.id);
        const newStage = await Stage.create(
          {
            phase_id: newPhase.id,
            parent_id: null,
            name: st.name,
            description: st.description,
            agent_id: st.agent_id,
            duration: st.duration,
            rules: st.rules,
            sort_order: st.sort_order,
          },
          { transaction: t }
        );
        stageIdMap.set(st.id, newStage.id);

        const childOptions = await Stage.findAll({
          where: { phase_id: phase.id, parent_id: st.id },
          order: [['sort_order', 'ASC'], ['id', 'ASC']],
          transaction: t,
        });

        for (const opt of childOptions) {
          allOldStageIds.push(opt.id);
          const newOpt = await Stage.create(
            {
              phase_id: newPhase.id,
              parent_id: newStage.id,
              name: opt.name,
              description: opt.description,
              agent_id: opt.agent_id,
              duration: opt.duration,
              rules: opt.rules,
              sort_order: opt.sort_order,
            },
            { transaction: t }
          );
          stageIdMap.set(opt.id, newOpt.id);
        }
      }
    }

    if (allOldStageIds.length > 0) {
      const steps = await Step.findAll({
        where: {
          [Op.or]: [
            { stage_id: allOldStageIds },
            { option_id: allOldStageIds },
          ],
        },
        order: [['sort_order', 'ASC'], ['id', 'ASC']],
        transaction: t,
      });

      for (const step of steps) {
        const mappedStageId = stageIdMap.get(step.stage_id);
        if (!mappedStageId) continue;
        const mappedOptionId = step.option_id ? (stageIdMap.get(step.option_id) || null) : null;
        await Step.create(
          {
            stage_id: mappedStageId,
            option_id: mappedOptionId,
            group_name: step.group_name,
            type: step.type,
            actor: step.actor,
            title: step.title,
            content: step.content,
            outcomes: step.outcomes,
            conditions: step.conditions,
            settings: step.settings,
            sort_order: step.sort_order,
          },
          { transaction: t }
        );
      }

      const docs = await Document.findAll({
        where: { option_id: allOldStageIds.map(String) },
        order: [['parent_id', 'ASC'], ['id', 'ASC']],
        transaction: t,
      });

      const docIdMap = new Map();
      const topDocs = docs.filter((d) => !d.parent_id);
      const childDocs = docs.filter((d) => Boolean(d.parent_id));

      for (const doc of topDocs) {
        const mappedOptId = stageIdMap.get(Number(doc.option_id));
        if (!mappedOptId) continue;
        const createdDoc = await Document.create(
          {
            parent_id: null,
            name: doc.name,
            type: doc.type,
            file_path: doc.file_path,
            size: doc.size,
            mime_type: doc.mime_type,
            created_by: doc.created_by,
            option_id: String(mappedOptId),
          },
          { transaction: t }
        );
        docIdMap.set(doc.id, createdDoc.id);
      }

      for (const doc of childDocs) {
        const mappedOptId = stageIdMap.get(Number(doc.option_id));
        if (!mappedOptId) continue;
        await Document.create(
          {
            parent_id: docIdMap.get(doc.parent_id) || null,
            name: doc.name,
            type: doc.type,
            file_path: doc.file_path,
            size: doc.size,
            mime_type: doc.mime_type,
            created_by: doc.created_by,
            option_id: String(mappedOptId),
          },
          { transaction: t }
        );
      }
    }

    await t.commit();
    res.status(201).json(newWorkflow);
  } catch (err) {
    await t.rollback();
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
