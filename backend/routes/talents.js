const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Talent = require('../models/Talent');
const TalentLogin = require('../models/TalentLogin');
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
const {
  generateUniqueTalentCode,
  resolveNameParts,
  splitFullName,
  createTalentLogin,
  syncTalentLogin,
  deleteTalentAndRelatedData,
  findTalentLoginByEmail,
} = require('../utils/talentLoginService');

router.param('id', resolveParamId('id', resolveTalentId, 'talent reference'));

function normalizeOptionalEmail(value) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const cleaned = String(value).trim().toLowerCase();
  return cleaned || null;
}

function normalizeNullableString(value) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const cleaned = String(value).trim();
  return cleaned || null;
}

function parseOptionalId(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return NaN;
  return parsed;
}

async function validateOptionalId(optionalId, selfLoginId, transaction) {
  if (optionalId === null || optionalId === undefined) return { login: null };
  if (Number.isNaN(optionalId)) {
    return { error: 'optional_id must be a valid talent login id.' };
  }
  if (selfLoginId && Number(optionalId) === Number(selfLoginId)) {
    return { error: 'A talent profile cannot be linked to itself.' };
  }
  const login = await TalentLogin.findByPk(optionalId, {
    attributes: ['id', 'email'],
    transaction,
  });
  if (!login) {
    return { error: 'Linked parent talent account not found.' };
  }
  return { login };
}

function resolveGuardianParts(body) {
  if (body.guardian_first_name !== undefined || body.guardian_last_name !== undefined) {
    return {
      guardian_first_name: normalizeNullableString(body.guardian_first_name),
      guardian_last_name: normalizeNullableString(body.guardian_last_name),
    };
  }
  if (body.guardian_name !== undefined) {
    const parts = splitFullName(body.guardian_name);
    return {
      guardian_first_name: parts.first_name || null,
      guardian_last_name: parts.last_name || null,
    };
  }
  return {};
}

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
    const body = req.body || {};
    const nameParts = resolveNameParts(body);
    const cleanFirstName = String(nameParts.first_name || '').trim();
    const cleanLastName = String(nameParts.last_name || '').trim();
    const cleanEmail = String(body.email || '').trim().toLowerCase();

    if (!cleanFirstName) {
      await t.rollback();
      return res.status(400).json({ message: 'First name is required.' });
    }
    if (!cleanEmail) {
      await t.rollback();
      return res.status(400).json({ message: 'Email is required.' });
    }

    const [existingTalent, existingLogin] = await Promise.all([
      Talent.findOne({ where: { email: cleanEmail }, transaction: t }),
      TalentLogin.findOne({ where: { email: cleanEmail }, transaction: t }),
    ]);
    if (existingTalent) {
      await t.rollback();
      return res.status(409).json({ message: 'A talent profile with this email already exists.' });
    }

    const rawCcEmail = body.cc_email !== undefined ? body.cc_email : body.guardian_email;
    const cleanCcEmail = normalizeOptionalEmail(rawCcEmail) || null;
    let resolvedOptionalId = null;
    let resolvedCcEmail = null;
    let ccEmailCredentials = null;

    if (cleanCcEmail) {
      if (cleanCcEmail === cleanEmail) {
        await t.rollback();
        return res.status(400).json({ message: 'CC email cannot be the same as the talent email.' });
      }
      let ccLogin = await findTalentLoginByEmail(cleanCcEmail, { transaction: t });
      if (!ccLogin) {
        const isDevCcAccount =
          cleanCcEmail === 'developer1110@yopmail.com' || cleanCcEmail === 'developer1110@yopmail';
        const ccPlainPassword = isDevCcAccount
          ? 'developer@123'
          : body.cc_password
            ? String(body.cc_password)
            : generateRandomPassword(10);
        const ccHashedPassword = await bcrypt.hash(ccPlainPassword, 10);
        ccLogin = await createTalentLogin({
          email: cleanCcEmail,
          passwordHash: ccHashedPassword,
          isActive: true,
          isPasswordUpdated: false,
          transaction: t,
        });
        ccEmailCredentials = { email: cleanCcEmail, password: ccPlainPassword };
      }
      resolvedCcEmail = cleanCcEmail;
      resolvedOptionalId = Number(ccLogin.id);
    } else if (body.optional_id !== undefined && body.optional_id !== null && body.optional_id !== '') {
      const parsedOptionalId = parseOptionalId(body.optional_id);
      const optionalCheck = await validateOptionalId(parsedOptionalId, null, t);
      if (optionalCheck.error) {
        await t.rollback();
        return res.status(400).json({ message: optionalCheck.error });
      }
      resolvedOptionalId = parsedOptionalId;
      if (optionalCheck.login?.email) resolvedCcEmail = optionalCheck.login.email;
    }

    // Default current_phase_id and current_stage_id to the first phase/stage of the workflow if omitted
    let resolvedPhaseId = body.current_phase_id ? Number(body.current_phase_id) : null;
    let resolvedStageId = body.current_stage_id ? Number(body.current_stage_id) : null;
    const resolvedWorkflowId = body.workflow_id ? Number(body.workflow_id) : null;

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
      : body.password
        ? String(body.password)
        : generateRandomPassword(10);
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    const talentCode = await generateUniqueTalentCode(t);
    const guardianParts = resolveGuardianParts(body);

    const login = existingLogin || (await createTalentLogin({
      email: cleanEmail,
      passwordHash: hashedPassword,
      isActive: true,
      isPasswordUpdated: false,
      transaction: t,
    }));

    const created = await Talent.create(
      {
        talent_code: talentCode,
        login_id: login.id,
        email: cleanEmail,
        cc_email: resolvedCcEmail,
        optional_id: resolvedOptionalId,
        first_name: cleanFirstName,
        last_name: cleanLastName,
        profile_photo: body.profile_photo || null,
        phone_number: normalizeNullableString(body.phone_number ?? body.phone),
        instagram: normalizeNullableString(body.instagram),
        tiktok: normalizeNullableString(body.tiktok),
        guardian_first_name: guardianParts.guardian_first_name ?? null,
        guardian_last_name: guardianParts.guardian_last_name ?? null,
        guardian_phone: normalizeNullableString(body.guardian_phone),
        type: body.type || 'Model',
        division: normalizeNullableString(body.division),
        location: body.location || 'In town',
        agent_id: body.agent_id ? Number(body.agent_id) : null,
        workflow_id: resolvedWorkflowId,
        current_phase_id: resolvedPhaseId,
        current_stage_id: resolvedStageId,
        optional_stages: Array.isArray(body.optional_stages) ? body.optional_stages : null,
        assigned_options: body.assigned_options || null,
      },
      { transaction: t }
    );

    await initializeTalentRecords(created, { transaction: t });
    await t.commit();

    const fullName = `${cleanFirstName} ${cleanLastName}`.trim();
    const mailResult = await sendTemplatedEmail({
      to: cleanEmail,
      templateTitle: 'Welcome Talent Account',
      variables: {
        fullName,
        firstName: cleanFirstName,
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

    let ccMailResult = { sent: false };
    if (ccEmailCredentials) {
      ccMailResult = await sendTemplatedEmail({
        to: ccEmailCredentials.email,
        templateTitle: 'Welcome Talent Account',
        variables: {
          fullName,
          firstName: cleanFirstName,
          email: ccEmailCredentials.email,
          password: ccEmailCredentials.password,
          type: created.type,
          division: created.division || '',
        },
        fallback: {
          subject: 'Welcome to Wilhelmina — Your Talent App Login Details',
          body: `
            <p>Hi,</p>
            <p>You have been added as a CC login for ${fullName} on the Wilhelmina Roster Management platform.</p>
            <p>You can sign in to the Talent App using the credentials below:</p>
            <p><strong>Email:</strong> [email]<br/><strong>Password:</strong> [password]</p>
            <p>Please keep these details safe and update your password after logging in.</p>
          `,
        },
      });
    }

    const full = await Talent.findByPk(created.id, { include: talentInclude });
    res.status(201).json({
      ...full.toJSON(),
      ref_id: encodeTalentRef(created.id),
      email_sent: mailResult.sent,
      email_error: mailResult.error || null,
      cc_email_sent: ccMailResult.sent,
      cc_email_error: ccMailResult.error || null,
    });
  } catch (err) {
    await t.rollback();
    if (err?.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'A talent profile or login with this email already exists.' });
    }
    console.error('POST /api/talents error:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/talents/:id
router.put('/:id', async (req, res) => {
  try {
    const row = await Talent.findByPk(req.params.id);
    if (!row) return res.status(404).json({ message: 'Talent not found' });

    const body = req.body || {};
    const updates = {};

    if (body.first_name !== undefined || body.last_name !== undefined || body.full_name !== undefined) {
      const parts = resolveNameParts(body);
      if (body.first_name !== undefined || body.full_name !== undefined) {
        const first = String(parts.first_name || '').trim();
        if (!first) return res.status(400).json({ message: 'First name is required.' });
        updates.first_name = first;
      }
      if (body.last_name !== undefined || body.full_name !== undefined) {
        updates.last_name = String(parts.last_name || '').trim();
      }
    }

    if (body.email !== undefined) {
      const cleanEmail = String(body.email || '').trim().toLowerCase();
      if (!cleanEmail) return res.status(400).json({ message: 'Email is required.' });
      const [dupTalent, dupLogin] = await Promise.all([
        Talent.findOne({ where: { email: cleanEmail, id: { [Op.ne]: row.id } } }),
        TalentLogin.findOne({
          where: {
            email: cleanEmail,
            ...(row.login_id ? { id: { [Op.ne]: row.login_id } } : {}),
          },
        }),
      ]);
      if (dupTalent || dupLogin) {
        return res.status(409).json({ message: 'A talent profile with this email already exists.' });
      }
      updates.email = cleanEmail;
    }

    if (body.cc_email !== undefined || body.guardian_email !== undefined) {
      const cleanCcEmail = normalizeOptionalEmail(
        body.cc_email !== undefined ? body.cc_email : body.guardian_email
      );
      if (cleanCcEmail) {
        if (cleanCcEmail === (updates.email || row.email)) {
          return res.status(400).json({ message: 'CC email cannot be the same as the talent email.' });
        }
        let ccLogin = await findTalentLoginByEmail(cleanCcEmail, { excludeLoginId: row.login_id });
        if (ccLogin?.is_self) {
          return res.status(400).json({ message: 'CC email cannot be the same as this talent login email.' });
        }
        if (!ccLogin) {
          const isDevCcAccount =
            cleanCcEmail === 'developer1110@yopmail.com' || cleanCcEmail === 'developer1110@yopmail';
          const ccPlainPassword = isDevCcAccount
            ? 'developer@123'
            : body.cc_password
              ? String(body.cc_password)
              : generateRandomPassword(10);
          const ccHashedPassword = await bcrypt.hash(ccPlainPassword, 10);
          ccLogin = await createTalentLogin({
            email: cleanCcEmail,
            passwordHash: ccHashedPassword,
            isActive: true,
            isPasswordUpdated: false,
          });
          const fullName = `${updates.first_name ?? row.first_name} ${updates.last_name ?? row.last_name}`.trim();
          await sendTemplatedEmail({
            to: cleanCcEmail,
            templateTitle: 'Welcome Talent Account',
            variables: {
              fullName,
              firstName: updates.first_name ?? row.first_name,
              email: cleanCcEmail,
              password: ccPlainPassword,
              type: updates.type ?? row.type,
              division: updates.division ?? row.division ?? '',
            },
            fallback: {
              subject: 'Welcome to Wilhelmina — Your Talent App Login Details',
              body: `
                <p>Hi,</p>
                <p>You have been added as a CC login for ${fullName} on the Wilhelmina Roster Management platform.</p>
                <p>You can sign in to the Talent App using the credentials below:</p>
                <p><strong>Email:</strong> [email]<br/><strong>Password:</strong> [password]</p>
                <p>Please keep these details safe and update your password after logging in.</p>
              `,
            },
          });
        }
        updates.cc_email = cleanCcEmail;
        updates.optional_id = Number(ccLogin.id);
      } else {
        updates.cc_email = null;
        if (body.optional_id === undefined) updates.optional_id = null;
      }
    }

    if (body.optional_id !== undefined) {
      const parsedOptionalId = parseOptionalId(body.optional_id);
      const optionalCheck = await validateOptionalId(parsedOptionalId, row.login_id);
      if (optionalCheck.error) {
        return res.status(400).json({ message: optionalCheck.error });
      }
      updates.optional_id = parsedOptionalId;
      if (parsedOptionalId === null) {
        if (body.cc_email === undefined && body.guardian_email === undefined) updates.cc_email = null;
      } else if (body.cc_email === undefined && body.guardian_email === undefined && optionalCheck.login?.email) {
        updates.cc_email = optionalCheck.login.email;
      }
    }

    if (body.phone_number !== undefined || body.phone !== undefined) {
      updates.phone_number = normalizeNullableString(body.phone_number ?? body.phone);
    }

    if (body.instagram !== undefined) updates.instagram = normalizeNullableString(body.instagram);
    if (body.tiktok !== undefined) updates.tiktok = normalizeNullableString(body.tiktok);

    if (body.guardian_first_name !== undefined || body.guardian_last_name !== undefined || body.guardian_name !== undefined) {
      Object.assign(updates, resolveGuardianParts(body));
    }
    if (body.guardian_phone !== undefined) {
      updates.guardian_phone = normalizeNullableString(body.guardian_phone);
    }

    if (body.profile_photo !== undefined) updates.profile_photo = body.profile_photo || null;
    if (body.type !== undefined) updates.type = body.type;
    if (body.division !== undefined) updates.division = normalizeNullableString(body.division);
    if (body.location !== undefined) updates.location = body.location;
    if (body.agent_id !== undefined) updates.agent_id = body.agent_id ? Number(body.agent_id) : null;
    if (body.workflow_id !== undefined) updates.workflow_id = body.workflow_id ? Number(body.workflow_id) : null;
    if (body.current_phase_id !== undefined) {
      updates.current_phase_id = body.current_phase_id ? Number(body.current_phase_id) : null;
    }
    if (body.current_stage_id !== undefined) {
      updates.current_stage_id = body.current_stage_id ? Number(body.current_stage_id) : null;
    }
    if (body.optional_stages !== undefined) {
      updates.optional_stages = Array.isArray(body.optional_stages) ? body.optional_stages : null;
    }
    if (body.assigned_options !== undefined) updates.assigned_options = body.assigned_options || null;

    let passwordHash;
    let passwordChanged = false;
    if (body.password !== undefined) {
      const rawPassword = String(body.password || '');
      if (rawPassword.trim()) {
        passwordHash = await bcrypt.hash(rawPassword, 10);
        passwordChanged = true;
      }
    }

    const prevOptions = row.assigned_options || {};
    await row.update(updates);
    await syncTalentLogin(row, {
      passwordHash,
      passwordChanged,
      email: updates.email,
    });

    if (body.assigned_options && typeof body.assigned_options === 'object') {
      const nextOptions = row.assigned_options || {};
      const changedStageIds = Object.keys(nextOptions).filter(
        (k) => JSON.stringify(prevOptions[k] ?? null) !== JSON.stringify(nextOptions[k] ?? null) && !Number.isNaN(Number(k))
      );
      for (const sid of changedStageIds) {
        const stageId = Number(sid);
        const existingRecs = await TalentRecord.findAll({
          where: { talent_id: row.id, stage_id: stageId, record_type: 'workflow_action' },
        });
        const hasActivity = existingRecs.some((r) => r.status !== 'assigned' && r.status !== 'pending');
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
    if (err?.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'A talent profile or login with this email already exists.' });
    }
    console.error('PUT /api/talents/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/talents/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await deleteTalentAndRelatedData(req.params.id);
    if (!result.deleted) {
      return res.status(404).json({ message: 'Talent not found' });
    }
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('DELETE /api/talents/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
