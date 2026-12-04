const router = require('express').Router();
const { Op } = require('sequelize');
const Talent = require('../models/Talent');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const Phase = require('../models/Phase');
const Stage = require('../models/Stage');

const talentInclude = [
  { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: Workflow, as: 'workflow', attributes: ['id', 'name', 'status'] },
  { model: Phase, as: 'current_phase', attributes: ['id', 'name', 'sort_order'] },
  { model: Stage, as: 'current_stage', attributes: ['id', 'name', 'sort_order'] },
];

// GET /api/talents
router.get('/', async (req, res) => {
  try {
    const where = {};
    if (req.query.type && req.query.type !== 'All types') {
      where.type = req.query.type;
    }
    if (req.query.status) {
      where.status = req.query.status;
    }

    const rows = await Talent.findAll({
      where,
      include: talentInclude,
      order: [['id', 'DESC']],
    });
    res.json(rows);
  } catch (err) {
    console.error('GET /api/talents error:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/talents/:id
router.get('/:id', async (req, res) => {
  try {
    const row = await Talent.findByPk(req.params.id, { include: talentInclude });
    if (!row) return res.status(404).json({ message: 'Talent not found' });
    res.json(row);
  } catch (err) {
    console.error('GET /api/talents/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/talents
router.post('/', async (req, res) => {
  try {
    const {
      full_name,
      preferred_name,
      email,
      phone,
      dob,
      address,
      instagram,
      tiktok,
      guardian_name,
      guardian_email,
      guardian_phone,
      emergency_contact_name,
      emergency_contact_phone,
      type,
      division,
      location,
      agent_id,
      workflow_id,
      current_phase_id,
      current_stage_id,
      optional_stages,
      assigned_options,
      signed_at,
      status,
      height,
      bust,
      waist,
      hips,
      shoe,
      dress,
      hair,
      eyes,
    } = req.body;

    const cleanName = String(full_name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanName) {
      return res.status(400).json({ message: 'Full name is required.' });
    }
    if (!cleanEmail) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const existing = await Talent.findOne({ where: { email: cleanEmail } });
    if (existing) {
      return res.status(409).json({ message: 'A talent profile with this email already exists.' });
    }

    // Default current_phase_id and current_stage_id to the first phase/stage of the workflow if omitted
    let resolvedPhaseId = current_phase_id ? Number(current_phase_id) : null;
    let resolvedStageId = current_stage_id ? Number(current_stage_id) : null;
    const resolvedWorkflowId = workflow_id ? Number(workflow_id) : null;

    if (resolvedWorkflowId && !resolvedPhaseId) {
      const firstPhase = await Phase.findOne({
        where: { workflow_id: resolvedWorkflowId },
        order: [['sort_order', 'ASC'], ['id', 'ASC']],
      });
      if (firstPhase) {
        resolvedPhaseId = firstPhase.id;
        if (!resolvedStageId) {
          const firstStage = await Stage.findOne({
            where: { phase_id: firstPhase.id, parent_id: null },
            order: [['sort_order', 'ASC'], ['id', 'ASC']],
          });
          if (firstStage) resolvedStageId = firstStage.id;
        }
      }
    }

    const created = await Talent.create({
      full_name: cleanName,
      preferred_name: preferred_name ? String(preferred_name).trim() : null,
      email: cleanEmail,
      phone: phone || null,
      dob: dob || null,
      address: address || null,
      instagram: instagram || null,
      tiktok: tiktok || null,
      guardian_name: guardian_name || null,
      guardian_email: guardian_email || null,
      guardian_phone: guardian_phone || null,
      emergency_contact_name: emergency_contact_name || null,
      emergency_contact_phone: emergency_contact_phone || null,
      type: type || 'Model',
      division: division || null,
      location: location || 'In town',
      agent_id: agent_id ? Number(agent_id) : null,
      workflow_id: resolvedWorkflowId,
      current_phase_id: resolvedPhaseId,
      current_stage_id: resolvedStageId,
      optional_stages: Array.isArray(optional_stages) ? optional_stages : null,
      assigned_options: assigned_options || null,
      signed_at: signed_at || null,
      status: status || 'invited',
      height: height || null,
      bust: bust || null,
      waist: waist || null,
      hips: hips || null,
      shoe: shoe || null,
      dress: dress || null,
      hair: hair || null,
      eyes: eyes || null,
    });

    const full = await Talent.findByPk(created.id, { include: talentInclude });
    res.status(201).json(full);
  } catch (err) {
    console.error('POST /api/talents error:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/talents/:id
router.put('/:id', async (req, res) => {
  try {
    const row = await Talent.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Talent not found' });

    if (req.body.email) {
      const cleanEmail = String(req.body.email).trim().toLowerCase();
      const dup = await Talent.findOne({
        where: { email: cleanEmail, id: { [Op.ne]: row.id } },
      });
      if (dup) {
        return res.status(409).json({ message: 'A talent profile with this email already exists.' });
      }
      req.body.email = cleanEmail;
    }

    await row.update(req.body);
    const full = await Talent.findByPk(row.id, { include: talentInclude });
    res.json(full);
  } catch (err) {
    console.error('PUT /api/talents/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/talents/:id
router.delete('/:id', async (req, res) => {
  try {
    const row = await Talent.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Talent not found' });
    await row.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('DELETE /api/talents/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
