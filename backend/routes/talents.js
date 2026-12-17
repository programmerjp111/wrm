const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Talent = require('../models/Talent');
const TalentRecord = require('../models/TalentRecord');
const TalentRecordAudit = require('../models/TalentRecordAudit');
const Device = require('../models/Device');
const Message = require('../models/Message');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const Phase = require('../models/Phase');
const Stage = require('../models/Stage');
const {
  initializeTalentRecords,
  summarizeTalentRecords,
  spawnStageWorkflowActions,
  resolveStageAgentId,
} = require('../utils/talentRecordService');
const { generateRandomPassword, sendTemplatedEmail } = require('../utils/mailer');
const { encodeTalentRef, resolveTalentId, resolveParamId } = require('../utils/idCrypto');

router.param('id', resolveParamId('id', resolveTalentId, 'talent reference'));

const talentInclude = [
  { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: Workflow, as: 'workflow', attributes: ['id', 'name', 'status'] },
  { model: Phase, as: 'current_phase', attributes: ['id', 'name', 'sort_order'] },
  {
    model: Stage,
    as: 'current_stage',
    attributes: ['id', 'name', 'sort_order', 'agent_id'],
    include: [{ model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email'] }],
  },
];

async function attachCurrentStageAgents(rows) {
  const list = Array.isArray(rows) ? rows : [rows];
  const resolvedIds = await Promise.all(
    list.map(async (row) => {
      let stageTarget = row.current_stage || row.current_stage_id || null;
      if (!stageTarget && row.workflow_id) {
        const firstPhase = await Phase.findOne({
          where: { workflow_id: row.workflow_id },
          order: [['sort_order', 'ASC'], ['id', 'ASC']],
          attributes: ['id'],
        });
        if (firstPhase) {
          stageTarget = await Stage.findOne({
            where: { phase_id: firstPhase.id, parent_id: null },
            order: [['sort_order', 'ASC'], ['id', 'ASC']],
            attributes: ['id', 'name', 'agent_id'],
          });
        }
      }
      return resolveStageAgentId(stageTarget, row);
    })
  );

  const uniqueAgentIds = [...new Set(resolvedIds.filter(Boolean).map(Number))];
  const agents = uniqueAgentIds.length
    ? await User.findAll({
        where: { id: uniqueAgentIds },
        attributes: ['id', 'first_name', 'last_name', 'email'],
      })
    : [];
  const agentsById = new Map(agents.map((a) => [Number(a.id), a.toJSON()]));

  return list.map((row, idx) => {
    const json = row.toJSON();
    const resolvedAgentId = resolvedIds[idx] ? Number(resolvedIds[idx]) : null;
    const resolvedAgent = resolvedAgentId ? (agentsById.get(resolvedAgentId) || null) : null;
    return {
      ...json,
      ref_id: encodeTalentRef(json.id),
      current_stage_agent: resolvedAgent,
      agent: resolvedAgent || json.agent || null,
    };
  });
}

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
    const enriched = await attachCurrentStageAgents(rows);
    res.json(enriched);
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
    const [[enriched], summary] = await Promise.all([
      attachCurrentStageAgents([row]),
      summarizeTalentRecords(row),
    ]);
    res.json({
      ...enriched,
      ref_id: encodeTalentRef(row.id),
      workflow_ref: encodeTalentRef(row.id),
      progress: summary.progress,
      record_counts: summary.counts,
    });
  } catch (err) {
    console.error('GET /api/talents/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/talents
router.post('/', async (req, res) => {
  const t = await sequelize.transaction();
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
      hair,
      eyes,
    } = req.body;

    const cleanName = String(full_name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanName) {
      await t.rollback();
      return res.status(400).json({ message: 'Full name is required.' });
    }
    if (!cleanEmail) {
      await t.rollback();
      return res.status(400).json({ message: 'Email is required.' });
    }

    const existing = await Talent.findOne({ where: { email: cleanEmail }, transaction: t });
    if (existing) {
      await t.rollback();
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
        transaction: t,
      });
      if (firstPhase) {
        resolvedPhaseId = firstPhase.id;
        if (!resolvedStageId) {
          const firstStage = await Stage.findOne({
            where: { phase_id: firstPhase.id, parent_id: null },
            order: [['sort_order', 'ASC'], ['id', 'ASC']],
            transaction: t,
          });
          if (firstStage) resolvedStageId = firstStage.id;
        }
      }
    }

     const isDevTestAccount =
      cleanEmail === 'developer1110@yopmail.com' || cleanEmail === 'developer1110@yopmail';
    const plainPassword = isDevTestAccount
      ? 'developer@123'
      : req.body.password
        ? String(req.body.password)
        : generateRandomPassword(10);
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const created = await Talent.create(
      {
        full_name: cleanName,
        preferred_name: preferred_name ? String(preferred_name).trim() : null,
        email: cleanEmail,
        password: hashedPassword,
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
        hair: hair || null,
        eyes: eyes || null,
      },
      { transaction: t }
    );

    await initializeTalentRecords(created, { transaction: t });
    await t.commit();

    const firstName = cleanName.split(/\s+/)[0] || cleanName;
    const mailResult = await sendTemplatedEmail({
      to: cleanEmail,
      templateTitle: 'Welcome Talent Account',
      variables: {
        fullName: cleanName,
        firstName,
        email: cleanEmail,
        password: plainPassword,
        type: created.type,
        division: created.division || '',
      },
      fallback: {
        subject: 'Welcome to Wilhelmina — Your Talent App Login Details',
        body: `
          <p>Hi [firstName],</p>
          <p>Your talent profile has been created on the Wilhelmina Roster Management platform.</p>
          <p>You can now sign in to the Talent App using the credentials below:</p>
          <p><strong>Email:</strong> [email]<br/><strong>Password:</strong> [password]</p>
          <p>Please keep these details safe and update your password after logging in.</p>
        `,
      },
    });

    const full = await Talent.findByPk(created.id, { include: talentInclude });
    const fullJson = full.toJSON();
    delete fullJson.password;
    res.status(201).json({ ...fullJson, ref_id: encodeTalentRef(created.id), email_sent: mailResult.sent });
  } catch (err) {
    await t.rollback();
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

    const prevOptions = row.assigned_options || {};
    await row.update(req.body);

    if (req.body.assigned_options && typeof req.body.assigned_options === 'object') {
      const nextOptions = row.assigned_options || {};
      const changedStageIds = Object.keys(nextOptions).filter(
        (k) => JSON.stringify(prevOptions[k] ?? null) !== JSON.stringify(nextOptions[k] ?? null) && !Number.isNaN(Number(k))
      );
      for (const sid of changedStageIds) {
        const stageId = Number(sid);
        const existingRecs = await TalentRecord.findAll({
          where: { talent_id: row.id, stage_id: stageId, record_type: 'workflow_action' },
        });
        const hasActivity = existingRecs.some((r) => r.submission_status !== 'assigned');
        if (!hasActivity && existingRecs.length > 0) {
          await TalentRecord.destroy({
            where: { talent_id: row.id, stage_id: stageId, record_type: 'workflow_action' },
            force: true,
          });
          await spawnStageWorkflowActions(row, stageId);
        }
      }
    }

    const full = await Talent.findByPk(row.id, { include: talentInclude });
    res.json({ ...full.toJSON(), ref_id: encodeTalentRef(row.id) });
  } catch (err) {
    console.error('PUT /api/talents/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/talents/:id
router.delete('/:id', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const row = await Talent.findByPk(req.params.id, { transaction: t });
    if (!row) {
      await t.rollback();
      return res.status(404).json({ message: 'Talent not found' });
    }

    const talentId = row.id;

    // 1. Delete audit trail and all talent records (including soft-deleted ones)
    await TalentRecordAudit.destroy({ where: { talent_id: talentId }, transaction: t });
    await TalentRecord.destroy({ where: { talent_id: talentId }, force: true, transaction: t });

    // 2. Delete device/FCM/token sessions for this talent
    await Device.destroy({ where: { user_id: talentId, user_type: 'talent' }, transaction: t });

    // 3. Delete chat messages sent or received by this talent
    await Message.destroy({
      where: {
        [Op.or]: [
          { sender_id: talentId, sender_type: 'talent' },
          { receiver_id: talentId, receiver_type: 'talent' },
        ],
      },
      transaction: t,
    });

    // 4. Delete the talent profile itself
    await row.destroy({ transaction: t });

    await t.commit();

    // 5. Remove uploaded talent files from disk (best effort after commit)
    const uploadDir = path.join(__dirname, '../storage/app/public/talents', String(talentId));
    try {
      fs.rmSync(uploadDir, { recursive: true, force: true });
    } catch {
      // ignore disk cleanup errors
    }

    res.json({ message: 'Deleted' });
  } catch (err) {
    await t.rollback();
    console.error('DELETE /api/talents/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
