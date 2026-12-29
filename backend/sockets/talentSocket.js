const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Device = require('../models/Device');
const Talent = require('../models/Talent');
const TalentLogin = require('../models/TalentLogin');
const TalentRecord = require('../models/TalentRecord');
const TalentRecordAudit = require('../models/TalentRecordAudit');
const Step = require('../models/Step');
const Document = require('../models/Document');
const Stage = require('../models/Stage');
const Message = require('../models/Message');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const Phase = require('../models/Phase');
const Photographer = require('../models/Photographer');
const PhotographerStyle = require('../models/PhotographerStyle');
const PhotographerPackage = require('../models/PhotographerPackage');
const PhotographerGallery = require('../models/PhotographerGallery');
const {
  stepRequiresApproval,
  checkStepUnlockedInGroup,
  activateSiblingAgentApproval,
  createAuditEntry,
  checkAndAdvanceJourneyStage,
  summarizeTalentRecords,
  buildDerivedJourney,
  spawnStageWorkflowActions,
  resolveStageAgentId,
} = require('../utils/talentRecordService');
const { buildWorkflowListTree, buildFlatTalentRecords } = require('../utils/workflowTree');
const { isRecordWaitingForAdmin } = require('../utils/adminTaskService');
const { verifyAccessToken, signAccessToken } = require('../utils/jwt');
const { resolveTalentId, encodeTalentRef } = require('../utils/idCrypto');
const {
  getAccessibleTalentAccounts,
  syncTalentLogin,
  buildLoginAccountsPayload,
} = require('../utils/talentLoginService');
const { broadcastAdminWorkflowEvent } = require('./adminSocket');
const { broadcastMessage } = require('../routes/messages');
const {
  createTalentEmbeddedSignUrl,
  downloadSignedPdfToTalentRecord,
} = require('../utils/dropboxSignService');

function normalizeNullable(val) {
  if (val === undefined || val === null) return null;
  const str = String(val).trim();
  return str ? str : null;
}

function saveBase64ProfilePhoto(talentId, rawValue, existingPhoto = null) {
  const cleaned = normalizeNullable(rawValue);
  if (!cleaned) return null;

  // Keep existing URLs or storage paths as-is.
  if (/^https?:\/\//i.test(cleaned) || /^app\/public\//i.test(cleaned)) {
    return cleaned;
  }

  let ext = null;
  let base64Body = null;
  const dataUriMatch = cleaned.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,([\s\S]+)$/);
  if (dataUriMatch) {
    const subtype = dataUriMatch[1].toLowerCase();
    ext = subtype === 'jpeg' ? 'jpg' : subtype === 'svg+xml' ? 'svg' : subtype.replace(/[^a-z0-9]/g, '') || 'jpg';
    base64Body = dataUriMatch[2].replace(/\s+/g, '');
  } else if (/^[A-Za-z0-9+/=\r\n]+$/.test(cleaned) && cleaned.length > 64) {
    base64Body = cleaned.replace(/\s+/g, '');
  } else {
    return cleaned;
  }

  const buffer = Buffer.from(base64Body, 'base64');
  if (!buffer.length) {
    throw new Error('Invalid base64 image data.');
  }
  if (buffer.length > 5 * 1024 * 1024) {
    throw new Error('Profile photo exceeds maximum size of 5 MB.');
  }

  if (!ext) {
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) ext = 'png';
    else if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ext = 'jpg';
    else if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) ext = 'gif';
    else if (buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'WEBP') ext = 'webp';
    else ext = 'jpg';
  }

  const relDir = `app/public/talents/${talentId}`;
  const absDir = path.join(__dirname, '../storage', relDir);
  fs.mkdirSync(absDir, { recursive: true });

  if (existingPhoto && /^app\/public\/talents\//i.test(existingPhoto)) {
    const oldAbs = path.join(__dirname, '../storage', existingPhoto);
    try {
      if (fs.existsSync(oldAbs)) fs.unlinkSync(oldAbs);
    } catch {
      // ignore cleanup error
    }
  }

  const filename = `profile_${Date.now()}.${ext}`;
  fs.writeFileSync(path.join(absDir, filename), buffer);
  return `${relDir}/${filename}`;
}

function getBaseUrlFromSocket(socket) {
  const host = socket.handshake?.headers?.host;
  if (!host) return '';
  const proto = socket.handshake?.headers?.['x-forwarded-proto'] || (socket.handshake?.secure ? 'https' : 'http');
  return `${proto}://${host}`;
}

const SOCKET_RECORD_INCLUDES = [
  { model: User, as: 'assignee', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: User, as: 'creator', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: User, as: 'updater', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: User, as: 'reviewer', attributes: ['id', 'first_name', 'last_name', 'email'] },
  { model: Workflow, as: 'workflow', attributes: ['id', 'name', 'status'] },
  { model: Stage, as: 'stage', attributes: ['id', 'name', 'phase_id', 'agent_id'] },
  { model: Step, as: 'step', attributes: ['id', 'title', 'type', 'actor', 'option_id', 'group_name', 'sort_order'] },
];

const PENDING_SUBMISSION_STATUSES = new Set(['submitted', 'pending_approval', 'resubmitted']);
const REJECTED_SUBMISSION_STATUSES = new Set(['rejected', 'changes_requested']);

function countWorkflowProcesses(stagesForWf, stepsByStageId, stepsByOptionId, assignedOptions = {}) {
  let totalProcesses = 0;
  for (const st of stagesForWf) {
    const options = st.options || [];
    if (options.length > 0) {
      const hasExplicit =
        Object.prototype.hasOwnProperty.call(assignedOptions, String(st.id)) ||
        Object.prototype.hasOwnProperty.call(assignedOptions, st.name);
      const assignedOpt = assignedOptions[String(st.id)] ?? assignedOptions[st.name];
      const assignedList = Array.isArray(assignedOpt)
        ? assignedOpt.map(String).filter(Boolean)
        : (assignedOpt ? [String(assignedOpt)] : []);
      let targetOpts = options;
      if (hasExplicit && Array.isArray(assignedOpt)) {
        targetOpts = options.filter(
          (o) =>
            assignedList.includes(String(o.id)) ||
            assignedList.some((v) => v.toLowerCase() === o.name.toLowerCase())
        );
      } else if (assignedList.length > 0) {
        const matched = options.filter(
          (o) =>
            assignedList.includes(String(o.id)) ||
            assignedList.some((v) => v.toLowerCase() === o.name.toLowerCase())
        );
        if (matched.length > 0) targetOpts = matched;
      }
      for (const opt of targetOpts) {
        totalProcesses += (stepsByOptionId.get(Number(opt.id)) || []).length;
      }
    } else {
      totalProcesses += (stepsByStageId.get(Number(st.id)) || []).length;
    }
  }
  return totalProcesses;
}

/**
 * Mirror computeTalentWorkflowSummary from routes/talentWorkflows.js.
 */
function computeWorkflowSummaryFromRecords(talent, records, stagesForWf = [], stepsByStageId = new Map(), stepsByOptionId = new Map()) {
  const actionRecs = records.filter((r) => r.record_type === 'workflow_action' || r.record_type === 'task');
  const actionByStageId = new Map();
  for (const r of actionRecs) {
    const sid = Number(r.stage_id);
    if (!sid) continue;
    if (!actionByStageId.has(sid)) actionByStageId.set(sid, []);
    actionByStageId.get(sid).push(r);
  }

  const totalSteps = stagesForWf.length;
  let completedSteps = 0;
  let activeStage = null;
  const currentStageId = talent.current_stage_id ? Number(talent.current_stage_id) : null;
  const currentIdx = currentStageId ? stagesForWf.findIndex((s) => Number(s.id) === currentStageId) : -1;

  stagesForWf.forEach((st, idx) => {
    const stRecs = actionByStageId.get(Number(st.id)) || [];
    const mandatory = stRecs.filter((r) => r.is_mandatory !== false && r.submission_status !== 'cancelled');
    const isDone =
      (mandatory.length > 0 && mandatory.every(isRecordProcessCompleted)) ||
      (currentIdx > idx && currentIdx >= 0);
    if (isDone) completedSteps += 1;
    else if (!activeStage && (Number(st.id) === currentStageId || stRecs.length > 0 || idx === 0)) activeStage = st;
  });

  const templateProcesses = countWorkflowProcesses(
    stagesForWf,
    stepsByStageId,
    stepsByOptionId,
    talent.assigned_options || {}
  );
  const totalProcesses = Math.max(templateProcesses, actionRecs.length);
  const completedProcesses = actionRecs.filter(isRecordProcessCompleted).length;

  const pendingApprovals = actionRecs.filter(
    (r) => PENDING_SUBMISSION_STATUSES.has(r.submission_status) && r.approval_status !== 'not_required'
  ).length;
  const rejectedCount = actionRecs.filter(
    (r) => REJECTED_SUBMISSION_STATUSES.has(r.submission_status) || REJECTED_SUBMISSION_STATUSES.has(r.approval_status)
  ).length;

  const activeActions = activeStage ? (actionByStageId.get(Number(activeStage.id)) || []) : actionRecs;
  const currentProcessRec =
    activeActions.find((a) => !isRecordProcessCompleted(a)) ||
    actionRecs.find((a) => !isRecordProcessCompleted(a)) ||
    null;

  const completionPercentage =
    totalProcesses > 0
      ? Math.min(100, Math.round((completedProcesses / totalProcesses) * 100))
      : totalSteps > 0
        ? Math.min(100, Math.round((completedSteps / totalSteps) * 100))
        : 0;

  let lastActivityAt = talent.updated_at || talent.created_at || null;
  let lastActivityTitle = null;
  for (const r of records) {
    const dt = r.updated_at || r.created_at;
    if (dt && (!lastActivityAt || new Date(dt) > new Date(lastActivityAt))) {
      lastActivityAt = dt;
      lastActivityTitle = r.title;
    }
  }

  let workflowStatus = 'not_started';
  if (!talent.workflow_id || totalSteps === 0) {
    workflowStatus = 'not_started';
  } else if (
    (totalProcesses > 0 && completedProcesses >= totalProcesses && completedSteps >= totalSteps) ||
    (totalSteps > 0 && completedSteps >= totalSteps)
  ) {
    workflowStatus = 'completed';
  } else if (rejectedCount > 0) {
    workflowStatus = 'rejected';
  } else if (pendingApprovals > 0) {
    workflowStatus = 'pending_approval';
  } else {
    const hasActivity = actionRecs.some(
      (a) => a.submission_status !== 'assigned' || a.status === 'in_progress' || a.status === 'completed'
    );
    workflowStatus = hasActivity || completedSteps > 0 ? 'in_progress' : 'not_started';
  }

  return {
    total_steps: totalSteps,
    completed_steps: completedSteps,
    total_processes: totalProcesses,
    completed_processes: completedProcesses,
    completion_percentage: completionPercentage,
    pending_approvals: pendingApprovals,
    rejected_count: rejectedCount,
    current_step: activeStage?.name || talent.current_stage?.name || null,
    current_process: currentProcessRec?.title || null,
    last_activity_at: lastActivityAt,
    last_activity_title: lastActivityTitle,
    workflow_status: workflowStatus,
  };
}

/**
 * Compute the workflow summary + activities consistent with GET /api/talent-workflows/:ref.
 */
async function buildTalentWorkflowSummaryAndActivities(talentRow, workflowTree) {
  const records = await TalentRecord.findAll({
    where: { talent_id: talentRow.id },
    attributes: [
      'id', 'record_type', 'status', 'submission_status', 'approval_status', 'is_mandatory',
      'stage_id', 'step_id', 'title', 'description', 'metadata', 'updated_at', 'created_at',
      'completed_at', 'sort_order',
    ],
    order: [['sort_order', 'ASC'], ['created_at', 'DESC'], ['id', 'ASC']],
  });
  const audits = await TalentRecordAudit.findAll({
    where: { talent_id: talentRow.id },
    order: [['created_at', 'DESC'], ['id', 'DESC']],
    limit: 100,
  });

  const workflowId = talentRow.workflow_id;
  const phases = workflowId
    ? await Phase.findAll({ where: { workflow_id: workflowId }, order: [['sort_order', 'ASC'], ['id', 'ASC']] })
    : [];
  const phaseIds = phases.map((p) => p.id);
  const stages = phaseIds.length
    ? await Stage.findAll({
        where: { phase_id: phaseIds, parent_id: null },
        include: [{ model: Stage, as: 'options' }],
        order: [['sort_order', 'ASC'], ['id', 'ASC']],
      })
    : [];
  const allStageIds = [];
  for (const st of stages) {
    allStageIds.push(st.id);
    (st.options || []).forEach((o) => allStageIds.push(o.id));
  }
  const steps = allStageIds.length
    ? await Step.findAll({
        where: { [Op.or]: [{ stage_id: allStageIds }, { option_id: allStageIds }] },
        attributes: ['id', 'stage_id', 'option_id'],
      })
    : [];

  const stepsByStageId = new Map();
  const stepsByOptionId = new Map();
  for (const s of steps) {
    if (s.option_id) {
      if (!stepsByOptionId.has(Number(s.option_id))) stepsByOptionId.set(Number(s.option_id), []);
      stepsByOptionId.get(Number(s.option_id)).push(s);
    } else {
      if (!stepsByStageId.has(Number(s.stage_id))) stepsByStageId.set(Number(s.stage_id), []);
      stepsByStageId.get(Number(s.stage_id)).push(s);
    }
  }

  const summary = computeWorkflowSummaryFromRecords(
    talentRow,
    records,
    stages.map((st) => (typeof st.toJSON === 'function' ? st.toJSON() : st)),
    stepsByStageId,
    stepsByOptionId
  );
  if (summary.current_step == null) {
    summary.current_step = workflowTree?.phases?.[0]?.stages?.[0]?.name || talentRow.current_stage?.name || null;
  }

  const activities = [
    ...records
      .filter((r) => r.record_type === 'activity')
      .map((r) => ({
        id: `act-${r.id}`,
        type: 'activity',
        title: r.title,
        description: r.description,
        tag: r.metadata?.tag || 'Activity',
        actor_name: null,
        created_at: r.created_at,
      })),
    ...audits.map((a) => ({
      id: `audit-${a.id}`,
      type: 'audit',
      title: `${String(a.action || '').replace(/_/g, ' ')}`,
      description: a.comment,
      tag: a.actor_type,
      actor_name: a.actor_name || a.actor_type,
      record_id: a.record_id,
      previous_submission_status: a.previous_submission_status,
      new_submission_status: a.new_submission_status,
      created_at: a.created_at,
    })),
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const auditsByRecordId = new Map();
  for (const a of audits) {
    const json = a.toJSON();
    if (!auditsByRecordId.has(Number(json.record_id))) auditsByRecordId.set(Number(json.record_id), []);
    auditsByRecordId.get(Number(json.record_id)).push(json);
  }

  return { summary, activities, auditsByRecordId };
}

function attachStepAudits(workflowTree, auditsByRecordId) {
  if (!workflowTree || !auditsByRecordId) return workflowTree;
  for (const phase of workflowTree.phases || []) {
    for (const stage of phase.stages || []) {
      for (const opt of stage.options || []) {
        for (const grp of opt.groups || []) {
          for (const step of grp.steps || []) {
            if (step.record) {
              step.record.audits = auditsByRecordId.get(Number(step.record.id)) || [];
            }
          }
        }
      }
    }
  }
  return workflowTree;
}

/**
 * Build the records response consistent with GET /api/talents/:talentId/records.
 */
async function buildTalentRecordsResponse(talentRow, baseUrl, filters = {}) {
  const {
    record_type,
    status,
    priority,
    search,
    page = 1,
    limit = 50,
  } = filters;

  const where = { talent_id: talentRow.id };
  if (record_type && record_type !== 'all') {
    where.record_type = String(record_type).trim().toLowerCase();
  }
  if (status && status !== 'all') where.status = status;
  if (priority && priority !== 'all') where.priority = priority;
  if (search && String(search).trim()) {
    const q = `%${String(search).trim()}%`;
    where[Op.or] = [
      { title: { [Op.like]: q } },
      { description: { [Op.like]: q } },
      { file_name: { [Op.like]: q } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
  const offset = (pageNum - 1) * limitNum;

  const order =
    record_type === 'journey'
      ? [['sort_order', 'ASC'], ['id', 'ASC']]
      : record_type === 'activity' || record_type === 'workflow_action'
        ? [['created_at', 'DESC'], ['id', 'DESC']]
        : [['sort_order', 'ASC'], ['created_at', 'DESC'], ['id', 'DESC']];

  if (record_type === 'journey') {
    const [derived, summary] = await Promise.all([
      buildDerivedJourney(talentRow),
      summarizeTalentRecords(talentRow),
    ]);
    return {
      success: true,
      records: derived,
      counts: summary.counts,
      progress: summary.progress,
      pagination: { total: derived.length, page: 1, limit: derived.length || 50, totalPages: 1 },
    };
  }

  const [{ rows, count }, summary] = await Promise.all([
    TalentRecord.findAndCountAll({
      where,
      include: SOCKET_RECORD_INCLUDES,
      order,
      limit: limitNum,
      offset,
    }),
    summarizeTalentRecords(talentRow),
  ]);

  return {
    success: true,
    records: rows.map((r) => formatRecordForBase(baseUrl, r)),
    counts: summary.counts,
    progress: summary.progress,
    pagination: {
      total: count,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(count / limitNum)),
    },
  };
}

function formatRecordForBase(baseUrl, row) {
  const json = typeof row.toJSON === 'function' ? row.toJSON() : row;
  const cleanBase = String(baseUrl || '').replace(/\/+$/, '');
  let fileUrl = json.metadata?.url || null;
  if (json.file_path) {
    const fp = String(json.file_path).trim();
    if (/^https?:\/\//i.test(fp)) {
      fileUrl = fp;
    } else if (/^\/?storage\//i.test(fp)) {
      fileUrl = `${cleanBase}/${fp.replace(/^\/+/, '')}`;
    } else if (/^app\/public\//i.test(fp)) {
      fileUrl = `${cleanBase}/storage/${fp}`;
    } else {
      fileUrl = `${cleanBase}/storage/app/public/talents/${json.talent_id}/${fp.replace(/^\/+/, '')}`;
    }
  }
  return { ...json, file_url: fileUrl };
}

function isRecordProcessCompleted(rec) {
  if (!rec) return false;
  return (
    rec.approval_status === 'approved' ||
    rec.approval_status === 'not_required' ||
    rec.status === 'completed' ||
    rec.status === 'approved'
  );
}

/**
 * Mirror routes/talents.js attachCurrentStageAgents for a single talent row.
 * Returns the resolved stage agent user object or null.
 */
async function resolveCurrentStageAgentUser(talentJson) {
  let stageTarget = talentJson.current_stage || talentJson.current_stage_id || null;
  if (!stageTarget && talentJson.workflow_id) {
    const firstPhase = await Phase.findOne({
      where: { workflow_id: talentJson.workflow_id },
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
  const agentId = await resolveStageAgentId(stageTarget, talentJson);
  if (!agentId) return null;
  const agent = await User.findByPk(agentId, {
    attributes: ['id', 'first_name', 'last_name', 'email'],
  });
  return agent ? agent.toJSON() : null;
}

function extractToken(socket) {
  const { auth, headers, query } = socket.handshake || {};
  if (auth?.token) return String(auth.token).trim();
  if (auth?.access_token) return String(auth.access_token).trim();
  if (headers?.authorization) {
    return String(headers.authorization).replace(/^Bearer\s+/i, '').trim();
  }
  if (query?.token) return String(query.token).trim();
  return null;
}

/**
 * Emit a workflow event to the talent's room on /talent.
 */
function broadcastWorkflowEvent(ioOrNs, { talentId = null, event, payload }) {
  if (!ioOrNs || !event || !talentId) return;
  const ns = typeof ioOrNs.of === 'function' ? ioOrNs.of('/talent') : ioOrNs;
  ns.to(`talent:${talentId}`).emit(event, payload);
}

function registerTalentSocket(io) {
  const talentIo = io.of('/talent');

  // Authenticate talent using access_token from tbl_devices
  talentIo.use(async (socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) {
        return next(new Error('Unauthorized: access_token is required.'));
      }

      let decoded = null;
      if (token.split('.').length === 3) {
        decoded = verifyAccessToken(token);
      }

      const device = await Device.findOne({
        where: { access_token: token, user_type: 'talent', is_active: true },
      });
      if (!device) {
        return next(new Error('Unauthorized: Invalid or expired access token.'));
      }

      let loginId = decoded?.login_id ? Number(decoded.login_id) : null;
      if (!loginId) {
        const loginRow = await TalentLogin.findOne({
          where: { token },
          attributes: ['id'],
        });
        if (loginRow) {
          loginId = Number(loginRow.id);
        }
      }

      let talent = await Talent.findByPk(device.user_id);
      if (talent && talent.deleted_at) {
        return next(new Error('Unauthorized: This talent account has been deleted.'));
      }
      if (!talent && loginId) {
        const loginRow = await TalentLogin.findByPk(loginId, { attributes: ['id', 'email', 'is_active'] });
        if (!loginRow || !loginRow.is_active) {
          return next(new Error('Unauthorized: Talent login not found or inactive.'));
        }
        const accessible = await getAccessibleTalentAccounts(loginId);
        talent = accessible.primary || accessible.all[0] || null;
      }

      if (!talent && !loginId) {
        return next(new Error('Unauthorized: Talent not found.'));
      }

      socket.talent = {
        id: talent ? talent.id : null,
        name: talent ? [talent.first_name, talent.last_name].filter(Boolean).join(' ').trim() : null,
        agent_id: talent?.agent_id || null,
        workflow_id: talent?.workflow_id || null,
        device_id: device.device_id || null,
        device_row_id: device.id,
        login_id: loginId || (talent?.login_id ? Number(talent.login_id) : null),
        access_token: token,
      };
      return next();
    } catch (err) {
      return next(new Error(`Unauthorized: ${err.message}`));
    }
  });

  talentIo.on('connection', (socket) => {
    const talent = socket.talent;
    if (talent.id) socket.join(`talent:${talent.id}`);

    socket.emit('session:connected', {
      socket_id: socket.id,
      talent_id: talent.id,
      talent_name: talent.name,
      device_id: talent.device_id,
    });

    // Build the profile payload matching the login response shape.
    async function buildProfilePayload(overrideLoginId = null) {
      let loginId = overrideLoginId ? Number(overrideLoginId) : (talent.login_id ? Number(talent.login_id) : null);
      if (!loginId && !overrideLoginId && talent.id) {
        const talentRow = await Talent.findByPk(talent.id, { attributes: ['id', 'login_id'] });
        loginId = talentRow?.login_id ? Number(talentRow.login_id) : null;
      }
      if (!loginId) return null;

      const login = await TalentLogin.findByPk(loginId);
      if (!login) return null;

      const { login_details, accounts } = await buildLoginAccountsPayload(
        login,
        overrideLoginId ? (login.token || null) : (talent.access_token || login.token || null),
        getBaseUrlFromSocket(socket)
      );

      return {
        data: {
          login_details,
          accounts,
        },
      };
    }

    // Fetch full profile of the currently connected talent plus linked accounts.
    async function handleProfileGet(params = {}, ack) {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const payload = await buildProfilePayload();
        if (!payload) {
          if (typeof cb === 'function') cb({ success: false, message: 'Talent not found.' });
          return;
        }
        if (typeof cb === 'function') cb(payload);
        else socket.emit('profile:get:response', payload);
      } catch (err) {
        console.error('[talentSocket] profile:get error:', err?.message || err);
        const errRes = { success: false, message: err?.message || 'Failed to load profile.' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('profile:get:response', errRes);
      }
    }

    socket.on('profile:get', handleProfileGet);
    socket.on('talent:profile:get', handleProfileGet);

    async function resolveTalentByLoginId(requestedLoginId, transaction = null) {
      let row = await Talent.findOne({
        where: { login_id: requestedLoginId, deleted_at: null },
        order: [['id', 'ASC']],
        transaction,
      });
      if (!row) {
        row = await Talent.findOne({
          where: { optional_id: requestedLoginId, deleted_at: null },
          order: [['id', 'ASC']],
          transaction,
        });
      }
      return row;
    }

    async function resolveActionTalent(params = {}, transaction = null) {
      const hasLoginId = params?.login_id !== undefined
        && params?.login_id !== null
        && String(params.login_id).trim() !== '';

      if (!hasLoginId) {
        if (!talent.id) {
          return { error: 'login_id is required.' };
        }
        return {
          targetTalent: {
            id: talent.id,
            name: talent.name,
            agent_id: talent.agent_id || null,
          },
          talentRow: null,
        };
      }

      const requestedLoginId = Number(params.login_id);
      if (!Number.isInteger(requestedLoginId) || requestedLoginId <= 0) {
        return { error: 'Invalid login_id.' };
      }

      const talentRow = await resolveTalentByLoginId(requestedLoginId, transaction);
      if (!talentRow) {
        return { error: 'Talent not found.' };
      }

      const isAuthorized =
        !talent.login_id
        || Number(talentRow.id) === Number(talent.id)
        || Number(talentRow.login_id) === Number(talent.login_id)
        || Number(talentRow.optional_id) === Number(talent.login_id);
      if (!isAuthorized) {
        return { error: 'Unauthorized: You do not have access to this profile.' };
      }

      return {
        targetTalent: {
          id: talentRow.id,
          name: [talentRow.first_name, talentRow.last_name].filter(Boolean).join(' ').trim() || talent.name,
          agent_id: talentRow.agent_id || talent.agent_id || null,
        },
        talentRow,
      };
    }

    // Partial update of the talent's profile resolved by login_id.
    socket.on('edit:profile', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      const body = typeof params === 'object' && params !== null && !Array.isArray(params) ? params : {};
      const sendErr = (message) => {
        const errRes = { success: false, message };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('edit:profile:response', errRes);
      };

      try {
        const hasLoginIdParam = body.login_id !== undefined
          && body.login_id !== null
          && String(body.login_id).trim() !== '';
        if (!hasLoginIdParam) return sendErr('login_id is required.');

        const requestedLoginId = Number(body.login_id);
        if (!Number.isInteger(requestedLoginId) || requestedLoginId <= 0) {
          return sendErr('Invalid login_id.');
        }

        const talentRow = await resolveTalentByLoginId(requestedLoginId);
        if (!talentRow) return sendErr('Talent not found.');

        const updates = {};

        if (body.first_name !== undefined) {
          const first = String(body.first_name ?? '').trim();
          if (!first) return sendErr('First name cannot be empty.');
          updates.first_name = first;
        }
        if (body.last_name !== undefined) {
          updates.last_name = String(body.last_name ?? '').trim();
        }

        if (body.email !== undefined) {
          const cleanEmail = String(body.email ?? '').trim().toLowerCase();
          if (!cleanEmail) return sendErr('Email cannot be empty.');
          const [dupTalent, dupLogin] = await Promise.all([
            Talent.findOne({ where: { email: cleanEmail, id: { [Op.ne]: talentRow.id } } }),
            TalentLogin.findOne({
              where: {
                email: cleanEmail,
                ...(talentRow.login_id ? { id: { [Op.ne]: talentRow.login_id } } : {}),
              },
            }),
          ]);
          if (dupTalent || dupLogin) {
            return sendErr('A talent profile with this email already exists.');
          }
          updates.email = cleanEmail;
        }

        if (body.phone_number !== undefined || body.phone !== undefined) {
          const rawPhone = body.phone_number !== undefined ? body.phone_number : body.phone;
          updates.phone_number = normalizeNullable(rawPhone);
        }
        if (body.instagram !== undefined) updates.instagram = normalizeNullable(body.instagram);
        if (body.tiktok !== undefined) updates.tiktok = normalizeNullable(body.tiktok);
        if (body.guardian_first_name !== undefined) {
          updates.guardian_first_name = normalizeNullable(body.guardian_first_name);
        }
        if (body.guardian_last_name !== undefined) {
          updates.guardian_last_name = normalizeNullable(body.guardian_last_name);
        }
        if (body.guardian_phone !== undefined) {
          updates.guardian_phone = normalizeNullable(body.guardian_phone);
        }
        if (body.profile_photo !== undefined) {
          updates.profile_photo = saveBase64ProfilePhoto(
            talentRow.id,
            body.profile_photo,
            talentRow.profile_photo
          );
        }

        if (Object.keys(updates).length > 0) {
          await talentRow.update(updates);
          if (updates.email !== undefined) {
            await syncTalentLogin(talentRow, { email: updates.email });
            if (Number(talentRow.id) === Number(talent.id)) talent.email = updates.email;
          }
          if ((updates.first_name !== undefined || updates.last_name !== undefined)
            && Number(talentRow.id) === Number(talent.id)) {
            talent.name = talentRow.full_name || talent.name;
          }
        }

        const payload = await buildProfilePayload(requestedLoginId);
        if (typeof cb === 'function') cb(payload);
        else socket.emit('edit:profile:response', payload);
      } catch (err) {
        console.error('[talentSocket] edit:profile error:', err?.message || err);
        if (err?.name === 'SequelizeUniqueConstraintError') {
          return sendErr('A talent profile with this email already exists.');
        }
        return sendErr(err?.message || 'Failed to update profile.');
      }
    });

    // Private workflow:list (authenticated via talent access_token)
    socket.on('workflow:list', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      const filters = typeof params === 'object' && params !== null ? params : {};
      try {
        const hasLoginIdParam = filters.login_id !== undefined
          && filters.login_id !== null
          && String(filters.login_id).trim() !== '';

        if (!hasLoginIdParam) {
          const errRes = { success: false, message: 'login_id is required' };
          if (typeof cb === 'function') cb(errRes);
          else socket.emit('workflow:error', errRes);
          return;
        }

        const requestedLoginId = Number(filters.login_id);
        if (!Number.isInteger(requestedLoginId) || requestedLoginId <= 0) {
          const errRes = { success: false, message: 'Invalid login_id' };
          if (typeof cb === 'function') cb(errRes);
          else socket.emit('workflow:error', errRes);
          return;
        }

        const talentRow = await resolveTalentByLoginId(requestedLoginId);

        if (!talentRow) {
          const errRes = { success: false, message: 'Talent not found' };
          if (typeof cb === 'function') cb(errRes);
          else socket.emit('workflow:error', errRes);
          return;
        }

        const targetTalentId = talentRow.id;
        const targetTalentName = [talentRow.first_name, talentRow.last_name].filter(Boolean).join(' ').trim() || null;
        const wfId = filters.workflow_id ?? talentRow.workflow_id ?? null;
        if (!wfId) {
          // Do not fall through to "all workflows" when the talent has no assigned workflow.
          const response = { success: true, count: 0, data: [], progress: null };
          if (typeof cb === 'function') cb(response);
          else socket.emit('workflow:list:response', response);
          return;
        }
        const baseUrl = getBaseUrlFromSocket(socket);
        const [data, summary] = await Promise.all([
          buildWorkflowListTree({
            workflow_id: wfId,
            status: filters.status || 'published',
            baseUrl,
            talent_id: targetTalentId,
            talent_name: targetTalentName,
            syncTasks: false,
          }),
          summarizeTalentRecords(talentRow),
        ]);

        // Return workflow -> phases -> stages only (omit options/groups/steps and step-level records).
        const stagesOnlyData = data.map((wf) => ({
          ...wf,
          phases: (wf.phases || []).map((phase) => ({
            ...phase,
            stages: (phase.stages || []).map(({ options, ...stage }) => stage),
          })),
        }));

        const response = {
          success: true,
          count: stagesOnlyData.length,
          talent_id: targetTalentId,
          data: stagesOnlyData,
          progress: summary?.progress || null,
          counts: summary?.counts || null,
        };
        if (typeof cb === 'function') cb(response);
        else socket.emit('workflow:list:response', response);
      } catch (err) {
        const errRes = { success: false, message: err.message || 'Failed to load workflows' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('workflow:error', errRes);
      }
    });

    // Private steps:list / steps_list (returns options -> groups -> steps for a single stage)
    async function handleStepsList(params = {}, ack) {
      const cb = typeof params === 'function' ? params : ack;
      const filters = typeof params === 'object' && params !== null ? params : {};
      const sendErr = (message) => {
        const errRes = { success: false, message };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('steps:error', errRes);
      };

      try {
        const hasLoginId = filters.login_id !== undefined
          && filters.login_id !== null
          && String(filters.login_id).trim() !== '';
        if (!hasLoginId) return sendErr('login_id is required');

        const requestedLoginId = Number(filters.login_id);
        if (!Number.isInteger(requestedLoginId) || requestedLoginId <= 0) {
          return sendErr('Invalid login_id');
        }

        const hasStageId = filters.stage_id !== undefined
          && filters.stage_id !== null
          && String(filters.stage_id).trim() !== '';
        if (!hasStageId) return sendErr('stage_id is required');

        const requestedStageId = Number(filters.stage_id);
        if (!Number.isInteger(requestedStageId) || requestedStageId <= 0) {
          return sendErr('Invalid stage_id');
        }

        const talentRow = await resolveTalentByLoginId(requestedLoginId);
        if (!talentRow) return sendErr('Talent not found');

        const wfId = filters.workflow_id ?? talentRow.workflow_id ?? null;
        if (!wfId) {
          return sendErr('No workflow assigned to this talent');
        }

        const targetTalentName = [talentRow.first_name, talentRow.last_name].filter(Boolean).join(' ').trim() || null;
        const baseUrl = getBaseUrlFromSocket(socket);
        const tree = await buildWorkflowListTree({
          workflow_id: wfId,
          status: filters.status || 'published',
          baseUrl,
          talent_id: talentRow.id,
          talent_name: targetTalentName,
          syncTasks: false,
        });

        let matchedStage = null;
        for (const wf of tree) {
          for (const phase of wf.phases || []) {
            const found = (phase.stages || []).find((st) => Number(st.id) === requestedStageId);
            if (found) {
              matchedStage = found;
              break;
            }
          }
          if (matchedStage) break;
        }

        if (!matchedStage) {
          return sendErr('Stage not found');
        }

        const options = (matchedStage.options || []).map((opt) => ({
          ...opt,
          groups: (opt.groups || []).map((grp) => ({
            ...grp,
            steps: (grp.steps || []).map((st) => {
              const {
                settings,
                template,
                rejectionConfig,
                task,
                outcomes,
                conditions,
                ...restStep
              } = st || {};

              // Temporarily blocked from steps:list response (uncomment to re-enable):
              // if (settings && typeof settings === 'object') {
              //   const { dropboxDoc, template: _t, rejectionConfig: _rc, ...restSettings } = settings;
              //   restStep.settings = restSettings;
              // }
              // if (template !== undefined) restStep.template = template;
              // if (rejectionConfig !== undefined) restStep.rejectionConfig = rejectionConfig;
              // if (task !== undefined) restStep.task = task;
              // if (outcomes !== undefined) restStep.outcomes = outcomes;
              // if (conditions !== undefined) restStep.conditions = conditions;

              if (restStep.record && typeof restStep.record === 'object') {
                const {
                  can_admin_act,
                  is_mandatory,
                  due_date,
                  reviewed_at,
                  completed_at,
                  agent_file_id,
                  agent_document_category,
                  admin_files,
                  admin_action_completed_at,
                  admin_action_completed_by_name,
                  ...restRecord
                } = restStep.record;

                // Temporarily blocked from steps:list record response (uncomment to re-enable):
                // if (can_admin_act !== undefined) restRecord.can_admin_act = can_admin_act;
                // if (is_mandatory !== undefined) restRecord.is_mandatory = is_mandatory;
                // if (due_date !== undefined) restRecord.due_date = due_date;
                // if (reviewed_at !== undefined) restRecord.reviewed_at = reviewed_at;
                // if (completed_at !== undefined) restRecord.completed_at = completed_at;
                // if (agent_file_id !== undefined) restRecord.agent_file_id = agent_file_id;
                // if (agent_document_category !== undefined) restRecord.agent_document_category = agent_document_category;
                // if (admin_files !== undefined) restRecord.admin_files = admin_files;
                // if (admin_action_completed_at !== undefined) restRecord.admin_action_completed_at = admin_action_completed_at;
                // if (admin_action_completed_by_name !== undefined) restRecord.admin_action_completed_by_name = admin_action_completed_by_name;

                restStep.record = restRecord;
              }

              return restStep;
            }),
          })),
        }));

        const response = {
          success: true,
          talent_id: talentRow.id,
          workflow_id: Number(wfId),
          stage_id: requestedStageId,
          options,
        };
        if (typeof cb === 'function') cb(response);
        else socket.emit('steps:list:response', response);
      } catch (err) {
        sendErr(err.message || 'Failed to load stage steps');
      }
    }

    socket.on('steps:list', handleStepsList);
    socket.on('steps_list', handleStepsList);

    // Private workflow:detail (authenticated via talent access_token)
    socket.on('workflow:detail', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      const filters = typeof params === 'object' && params !== null ? params : {};
      try {
        const talentRow = await Talent.findByPk(talent.id, {
          include: [
            { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email', 'profile_photo'] },
            { model: Workflow, as: 'workflow', attributes: ['id', 'name', 'description', 'status'] },
            { model: Phase, as: 'current_phase', attributes: ['id', 'name', 'sort_order'] },
            { model: Stage, as: 'current_stage', attributes: ['id', 'name', 'sort_order'] },
          ],
        });
        if (!talentRow) {
          const errRes = { success: false, message: 'Talent not found' };
          if (typeof cb === 'function') cb(errRes);
          else socket.emit('workflow:error', errRes);
          return;
        }

        const wfId = filters.workflow_id ?? talentRow.workflow_id ?? talent.workflow_id;
        if (!wfId) {
          const errRes = { success: false, message: 'workflow_id is required' };
          if (typeof cb === 'function') cb(errRes);
          else socket.emit('workflow:error', errRes);
          return;
        }

        const baseUrl = getBaseUrlFromSocket(socket);
        const data = await buildWorkflowListTree({
          workflow_id: wfId,
          status: 'all',
          baseUrl,
          talent_id: talent.id,
          talent_name: talent.name,
          syncTasks: false,
        });
        if (data.length === 0) {
          const errRes = { success: false, message: 'Workflow not found' };
          if (typeof cb === 'function') cb(errRes);
          else socket.emit('workflow:error', errRes);
          return;
        }

        const workflowTree = data[0];
        const { summary: baseSummary, activities, auditsByRecordId } = await buildTalentWorkflowSummaryAndActivities(
          talentRow,
          workflowTree
        );
        const summary = {
          ...baseSummary,
          current_step: baseSummary.current_step || workflowTree.phases?.[0]?.stages?.[0]?.name || null,
        };
        attachStepAudits(workflowTree, auditsByRecordId);

        const talentJson = talentRow.toJSON();
        delete talentJson.password;
        talentJson.ref_id = encodeTalentRef(talentRow.id);
        talentJson.profile_photo_url = talentJson.profile_photo
          ? (/^https?:\/\//i.test(talentJson.profile_photo)
            ? talentJson.profile_photo
            : `${baseUrl}/storage/${talentJson.profile_photo}`)
          : null;

        const response = {
          success: true,
          talent: talentJson,
          summary,
          data: workflowTree,
          workflow: workflowTree,
          activities: activities.slice(0, 100),
        };
        if (typeof cb === 'function') cb(response);
        else socket.emit('workflow:detail:response', response);
      } catch (err) {
        const errRes = { success: false, message: err.message || 'Failed to load workflow' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('workflow:error', errRes);
      }
    });

    // List talent records (same shape as GET /api/talents/:talentId/records)
    socket.on('talent:records:list', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      const filters = typeof params === 'object' && params !== null ? params : {};
      try {
        const talentRow = await Talent.findByPk(talent.id);
        if (!talentRow) {
          const errRes = { success: false, message: 'Talent not found.' };
          if (typeof cb === 'function') cb(errRes);
          else socket.emit('talent:records:list:response', errRes);
          return;
        }
        const response = await buildTalentRecordsResponse(talentRow, getBaseUrlFromSocket(socket), filters);
        if (typeof cb === 'function') cb(response);
        else socket.emit('talent:records:list:response', response);
      } catch (err) {
        const errRes = { success: false, message: err.message || 'Failed to load records.' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('talent:records:list:response', errRes);
      }
    });

    // Fetch talent's journey stages & live progress
    socket.on('talent:journey:get', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const talentRow = await Talent.findByPk(talent.id);
        if (!talentRow) {
          if (typeof cb === 'function') cb({ success: false, message: 'Talent not found.' });
          return;
        }

        const [journey, summary] = await Promise.all([
          buildDerivedJourney(talentRow),
          summarizeTalentRecords(talentRow),
        ]);

        if (typeof cb === 'function') cb({ success: true, journey, progress: summary.progress });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    // List workflow actions & tasks for the logged-in talent
    socket.on('talent:actions:list', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const where = {
          talent_id: talent.id,
          record_type: { [Op.in]: ['workflow_action', 'task'] },
        };
        if (params?.submission_status) where.submission_status = params.submission_status;

        const actions = await TalentRecord.findAll({
          where,
          order: [['sort_order', 'ASC'], ['id', 'ASC']],
        });
        if (typeof cb === 'function') cb({ success: true, actions });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    // Talent opens/starts an assigned workflow action
    socket.on('talent:action:start', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const recordId = params?.record_id ? Number(params.record_id) : null;
        const stepId = params?.step_id ? Number(params.step_id) : null;
        if (!recordId && !stepId) {
          if (typeof cb === 'function') cb({ success: false, message: 'record_id or step_id is required.' });
          return;
        }

        let record = await TalentRecord.findOne({
          where: recordId
            ? { id: recordId, talent_id: talent.id }
            : { step_id: stepId, talent_id: talent.id },
        });
        if (!record && stepId) {
          const stepRow = await Step.findByPk(stepId);
          if (stepRow) {
            const stageRow = stepRow.option_id
              ? await Stage.findByPk(stepRow.option_id, { attributes: ['id', 'parent_id'] })
              : null;
            const parentStageId = stageRow?.parent_id || stepRow.stage_id;
            const talentRow = await Talent.findByPk(talent.id);
            if (talentRow && parentStageId) {
              await spawnStageWorkflowActions(talentRow, parentStageId);
              record = await TalentRecord.findOne({
                where: { step_id: stepId, talent_id: talent.id },
              });
            }
          }
        }
        if (!record) {
          if (typeof cb === 'function') cb({ success: false, message: 'Record not found.' });
          return;
        }

        // Agent/admin-owned steps (agent_approval, mark_attendance, ...) are not
        // talent actions: a talent session must never mark them in_progress — that
        // previously made an agent approval appear actionable before submission.
        const startStepType = record.metadata?.step_type || null;
        const startActor = record.metadata?.actor || null;
        if (record.record_type === 'workflow_action' && (startActor === 'agent' || startStepType === 'agent_approval')) {
          if (typeof cb === 'function') cb({ success: false, message: 'This step is an agent action and cannot be started by talent.' });
          return;
        }

        if (record.submission_status === 'assigned') {
          await record.update({ status: 'in_progress', submission_status: 'in_progress' });
        }

        talentIo.to(`talent:${talent.id}`).emit('talent:action:updated', { record });
        broadcastAdminWorkflowEvent(io, {
          agentId: talent.agent_id,
          event: 'talent:action:updated',
          payload: { talent_id: talent.id, record },
        });
        if (typeof cb === 'function') cb({ success: true, record });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    // Talent submits, resubmits, or clicks Next on a step (e.g. view_content) via socket
    async function handleTalentActionSubmit(params = {}, ack) {
      const cb = typeof params === 'function' ? params : ack;
      const t = await sequelize.transaction();
      try {
        const { targetTalent, talentRow: resolvedTalentRow, error: talentErr } = await resolveActionTalent(params, t);
        if (talentErr) {
          await t.rollback();
          if (typeof cb === 'function') cb({ success: false, message: talentErr });
          return;
        }

        const recordId = params?.record_id ? Number(params.record_id) : null;
        const stepId = params?.step_id ? Number(params.step_id) : null;
        if (!recordId && !stepId) {
          await t.rollback();
          if (typeof cb === 'function') cb({ success: false, message: 'record_id or step_id is required.' });
          return;
        }

        const whereClause = recordId
          ? { id: recordId, talent_id: targetTalent.id }
          : { step_id: stepId, talent_id: targetTalent.id };

        let record = await TalentRecord.findOne({
          where: whereClause,
          transaction: t,
        });
        if (!record && stepId) {
          const stepRow = await Step.findByPk(stepId, { transaction: t });
          if (stepRow) {
            const stageRow = stepRow.option_id
              ? await Stage.findByPk(stepRow.option_id, { attributes: ['id', 'parent_id'], transaction: t })
              : null;
            const parentStageId = stageRow?.parent_id || stepRow.stage_id;
            const talentRow = resolvedTalentRow || await Talent.findByPk(targetTalent.id, { transaction: t });
            if (talentRow && parentStageId) {
              await spawnStageWorkflowActions(talentRow, parentStageId, { transaction: t });
              record = await TalentRecord.findOne({
                where: { step_id: stepId, talent_id: targetTalent.id },
                transaction: t,
              });
            }
          }
        }
        if (!record) {
          await t.rollback();
          if (typeof cb === 'function') cb({ success: false, message: 'Record not found.' });
          return;
        }

        // Agent/admin-owned steps cannot be submitted from a talent socket session.
        const submitStepType = record.metadata?.step_type || null;
        const submitActor = record.metadata?.actor || null;
        if (submitActor === 'agent' || submitStepType === 'agent_approval') {
          await t.rollback();
          if (typeof cb === 'function') cb({ success: false, message: 'This step is an agent-only step and cannot be submitted by talent.' });
          return;
        }

        if (record.approval_status === 'approved' && !record.metadata?.allow_edit_after_approval) {
          await t.rollback();
          if (typeof cb === 'function') cb({ success: false, message: 'Approved submissions cannot be edited.' });
          return;
        }

        const { unlocked, blockingStep } = await checkStepUnlockedInGroup(record, { transaction: t });
        if (!unlocked) {
          await t.rollback();
          if (typeof cb === 'function') {
            cb({
              success: false,
              message: `Please complete "${blockingStep?.title || 'the previous step'}" first.`,
            });
          }
          return;
        }

        if (isRecordWaitingForAdmin(record)) {
          await t.rollback();
          if (typeof cb === 'function') {
            cb({
              success: false,
              message: 'Your agency has not provided the required information/documents for this step yet.',
            });
          }
          return;
        }

        const prevSub = record.submission_status;
        const prevAppr = record.approval_status;
        const stepType = record.metadata?.step_type || null;
        const isViewContent = stepType === 'view_content';
        const requiresApproval = isViewContent ? false : await stepRequiresApproval(record);
        const isResub = ['rejected', 'changes_requested'].includes(prevSub) || ['rejected', 'changes_requested'].includes(prevAppr);
        const nextSub = isViewContent
          ? 'approved'
          : requiresApproval
            ? (isResub ? 'resubmitted' : 'pending_approval')
            : 'submitted';
        const nextAppr = isViewContent ? 'approved' : (requiresApproval ? 'pending' : 'not_required');
        const nextStatus = isViewContent ? 'approved' : (requiresApproval ? 'in_progress' : 'completed');
        const incomingSubData = params?.submission_data && typeof params.submission_data === 'object'
          ? params.submission_data
          : {};
        const baseSubData = isResub
          ? {}
          : (record.submission_data && typeof record.submission_data === 'object' ? record.submission_data : {});
        const submissionData = {
          ...baseSubData,
          ...incomingSubData,
        };
        const now = new Date();

        let signedFileFields = isResub ? { file_path: null, file_name: null, file_type: null } : {};
        let nextMetadata = record.metadata || {};
        if (stepType === 'sign_document') {
          const sigReqId =
            submissionData.signature_request_id ||
            nextMetadata.signature_request_id ||
            null;
          if (sigReqId) {
            submissionData.signature_request_id = sigReqId;
            if (!submissionData.signed) submissionData.signed = true;
            const downloaded = await downloadSignedPdfToTalentRecord({
              talentId: targetTalent.id,
              record,
              signatureRequestId: sigReqId,
            });
            if (downloaded) {
              signedFileFields = {
                file_path: downloaded.file_path,
                file_name: downloaded.file_name,
                file_type: downloaded.file_type,
              };
              nextMetadata = {
                ...nextMetadata,
                signature_request_id: sigReqId,
                signed_pdf_size: downloaded.file_size,
                signed_pdf_synced_at: now.toISOString(),
              };
            }
          }
        }

        await record.update(
          {
            status: nextStatus,
            submission_status: nextSub,
            approval_status: nextAppr,
            submission_data: submissionData,
            metadata: nextMetadata,
            ...signedFileFields,
            rejection_reason: null,
            reviewer_notes: null,
            reviewed_by: null,
            reviewed_at: null,
            submitted_at: now,
            submitted_by: targetTalent.id,
            completed_at: requiresApproval ? null : now,
          },
          { transaction: t }
        );

        await createAuditEntry({
          recordId: record.id,
          talentId: targetTalent.id,
          action: requiresApproval ? (isResub ? 'resubmitted' : 'submitted') : 'approved',
          actorType: 'talent',
          actorId: targetTalent.id,
          actorName: targetTalent.name,
          previousSubmissionStatus: prevSub,
          newSubmissionStatus: nextSub,
          previousApprovalStatus: prevAppr,
          newApprovalStatus: nextAppr,
          comment: submissionData?.notes || (requiresApproval ? (isResub ? 'Resubmitted via app' : 'Submitted via app') : (isViewContent ? 'Viewed and approved via Next' : 'Completed (no approval required)')),
          submissionSnapshot: { submission_data: submissionData },
          transaction: t,
        });

        let journeyAdvance = null;
        if (requiresApproval) {
          await activateSiblingAgentApproval(record, {
            isResubmission: isResub,
            actorId: targetTalent.id,
            submissionData,
            now,
            transaction: t,
          });
        } else if (record.stage_id || record.journey_record_id) {
          // A following agent_approval / mark_attendance sibling must be activated
          // so the delegated approval becomes actionable for the SAME talent only.
          await activateSiblingAgentApproval(record, {
            isResubmission: isResub,
            actorId: targetTalent.id,
            submissionData,
            now,
            transaction: t,
            targetTypes: ['agent_approval', 'mark_attendance'],
          });
          const talentRow = resolvedTalentRow || await Talent.findByPk(targetTalent.id, { transaction: t });
          if (talentRow) {
            journeyAdvance = await checkAndAdvanceJourneyStage(talentRow, record.stage_id || record.journey_record_id, {
              actorId: null,
              actorName: 'System',
              transaction: t,
            });
          }
        }

        await t.commit();

        const submitMessage = isViewContent
          ? 'Content viewed and approved.'
          : requiresApproval
            ? 'Document submitted for agent approval.'
            : 'Document signed and submitted. No agent approval required.';

        const formattedRecord = formatRecordForBase(getBaseUrlFromSocket(socket), record);
        const eventName = requiresApproval
          ? (isResub ? 'submission:resubmitted' : 'submission:created')
          : 'talent:action:updated';
        const eventPayload = {
          talent_id: targetTalent.id,
          record: formattedRecord,
          journeyAdvance,
          requires_approval: requiresApproval,
          message: submitMessage,
        };
        talentIo.to(`talent:${targetTalent.id}`).emit(eventName, eventPayload);
        if (Number(targetTalent.id) !== Number(talent.id)) {
          socket.emit(eventName, eventPayload);
        }
        broadcastAdminWorkflowEvent(io, {
          agentId: targetTalent.agent_id,
          event: eventName,
          payload: eventPayload,
        });
        if (journeyAdvance?.advanced) {
          talentIo.to(`talent:${targetTalent.id}`).emit('talent:journey:updated', journeyAdvance);
          if (Number(targetTalent.id) !== Number(talent.id)) {
            socket.emit('talent:journey:updated', journeyAdvance);
          }
          broadcastAdminWorkflowEvent(io, {
            agentId: targetTalent.agent_id,
            event: 'talent:journey:updated',
            payload: { talent_id: targetTalent.id, ...journeyAdvance },
          });
        }

        if (typeof cb === 'function') {
          cb({
            success: true,
            record: formattedRecord,
            journeyAdvance,
            requires_approval: requiresApproval,
            message: submitMessage,
          });
        }
      } catch (err) {
        await t.rollback();
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    }

    socket.on('talent:action:submit', handleTalentActionSubmit);
    socket.on('talent:action:next', handleTalentActionSubmit);

    // Generate an embedded Dropbox Sign signing URL for a talent's sign_document step
    socket.on('dropbox:sign-url', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const { targetTalent, error: talentErr } = await resolveActionTalent(params);
        if (talentErr) {
          const errRes = { success: false, message: talentErr };
          if (typeof cb === 'function') cb(errRes);
          else socket.emit('dropbox:sign-url:response', errRes);
          return;
        }

        const recordId = params?.record_id ? Number(params.record_id) : null;
        const stepId = params?.step_id ? Number(params.step_id) : null;
        console.log('[talentSocket] dropbox:sign-url', { talentId: targetTalent.id, recordId, stepId });
        if (!recordId && !stepId) {
          if (typeof cb === 'function') cb({ success: false, message: 'record_id or step_id is required.' });
          return;
        }
        const result = await createTalentEmbeddedSignUrl({
          talentId: targetTalent.id,
          recordId,
          stepId,
        });
        if (typeof cb === 'function') cb(result);
        else socket.emit('dropbox:sign-url:response', result);
      } catch (err) {
        console.error('[talentSocket] dropbox:sign-url error:', err?.message || err);
        const errRes = { success: false, message: err?.message || 'Failed to generate Dropbox Sign URL.' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('dropbox:sign-url:response', errRes);
      }
    });

    // Talent sends 1-on-1 message to their assigned agent
    socket.on('message:send', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const receiverId = Number(params?.receiver_id || talent.agent_id);
        const receiverType = params?.receiver_type || 'agent';
        if (!receiverId || !String(params?.text || '').trim()) {
          if (typeof cb === 'function') cb({ success: false, message: 'receiver_id and text are required.' });
          return;
        }
        const msg = await Message.create({
          sender_id: talent.id,
          sender_type: 'talent',
          receiver_id: receiverId,
          receiver_type: receiverType,
          text: String(params.text).trim(),
        });

        socket.emit('message:new', msg);
        if (typeof broadcastMessage === 'function') broadcastMessage(msg);
        if (typeof cb === 'function') cb({ success: true, message: msg });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    socket.on('message:mark-read', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      try {
        const senderId = Number(params?.sender_id || talent.agent_id);
        const senderType = params?.sender_type || 'agent';
        if (!senderId) {
          if (typeof cb === 'function') cb({ success: false, message: 'sender_id is required.' });
          return;
        }
        await Message.update(
          { is_read: 1 },
          {
            where: {
              sender_id: senderId,
              sender_type: senderType,
              receiver_id: talent.id,
              receiver_type: 'talent',
              is_read: 0,
            },
          }
        );
        if (typeof cb === 'function') cb({ success: true });
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    // List resource documents from tbl_documents folder- and file-wise with full file_url
    socket.on('resources:list', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      const filters = typeof params === 'object' && params !== null ? params : {};
      try {
        const baseUrl = getBaseUrlFromSocket(socket);
        const formatDoc = (doc) => {
          const raw = doc.toJSON();
          const file_url = raw.file_path
            ? (/^https?:\/\//i.test(raw.file_path)
              ? raw.file_path
              : `${baseUrl}/storage/app/public/documents/${raw.file_path}`)
            : null;
          return {
            ...raw,
            file_url,
          };
        };

        const where = {};
        if (filters.option_id !== undefined) {
          where.option_id =
            filters.option_id === null || filters.option_id === ''
              ? null
              : String(filters.option_id);
        }

        const hasParentFilter = filters.parent_id !== undefined;
        const targetParentId =
          filters.parent_id === null || filters.parent_id === ''
            ? null
            : Number(filters.parent_id);
        const hasSearch = Boolean(filters.search && String(filters.search).trim());
        const hasTypeFilter = filters.type === 'folder' || filters.type === 'file';

        // Flat filtered mode when searching or filtering explicitly by type
        if (hasSearch || hasTypeFilter) {
          if (hasParentFilter) where.parent_id = targetParentId;
          if (hasTypeFilter) where.type = filters.type;
          if (hasSearch) {
            where.name = { [Op.like]: `%${String(filters.search).trim()}%` };
          }

          const docs = await Document.findAll({
            where,
            order: [['type', 'ASC'], ['name', 'ASC']],
          });
          let formatted = docs.map(formatDoc);

          if (formatted.some((item) => item.type === 'folder')) {
            const optionWhere = where.option_id !== undefined ? { option_id: where.option_id } : {};
            const allDocs = await Document.findAll({
              attributes: ['id', 'parent_id', 'type'],
              where: optionWhere,
              raw: true,
            });
            const childrenByParent = new Map();
            const foldersWithFiles = new Set();
            for (const row of allDocs) {
              const pId = row.parent_id !== null && row.parent_id !== undefined ? Number(row.parent_id) : null;
              if (row.type === 'folder') {
                if (pId !== null) {
                  if (!childrenByParent.has(pId)) childrenByParent.set(pId, []);
                  childrenByParent.get(pId).push(Number(row.id));
                }
              } else if (pId !== null) {
                foldersWithFiles.add(pId);
              }
            }
            const memo = new Map();
            const isFolderNonEmpty = (folderId, visiting = new Set()) => {
              if (memo.has(folderId)) return memo.get(folderId);
              if (foldersWithFiles.has(folderId)) {
                memo.set(folderId, true);
                return true;
              }
              if (visiting.has(folderId)) return false;
              visiting.add(folderId);
              const children = childrenByParent.get(folderId) || [];
              const nonEmpty = children.some((childId) => isFolderNonEmpty(childId, visiting));
              memo.set(folderId, nonEmpty);
              return nonEmpty;
            };
            formatted = formatted.filter(
              (item) => item.type !== 'folder' || isFolderNonEmpty(Number(item.id))
            );
          }

          const response = {
            success: true,
            count: formatted.length,
            data: formatted,
          };
          if (typeof cb === 'function') cb(response);
          else socket.emit('resources:list:response', response);
          return;
        }

        // Hierarchical folder- and file-wise tree from tbl_documents
        const docs = await Document.findAll({
          where,
          order: [['type', 'ASC'], ['name', 'ASC']],
        });

        const formatted = docs.map(formatDoc);
        const folderMap = new Map();
        for (const item of formatted) {
          if (item.type === 'folder') {
            folderMap.set(Number(item.id), {
              ...item,
              folders: [],
              files: [],
            });
          }
        }

        const rootFolders = [];
        const rootFiles = [];

        for (const item of formatted) {
          const parentId = item.parent_id !== null && item.parent_id !== undefined ? Number(item.parent_id) : null;
          const node = item.type === 'folder' ? folderMap.get(Number(item.id)) : item;

          if (parentId !== null && folderMap.has(parentId)) {
            const parentFolder = folderMap.get(parentId);
            if (item.type === 'folder') parentFolder.folders.push(node);
            else parentFolder.files.push(node);
          } else if (item.type === 'folder') {
            rootFolders.push(node);
          } else {
            rootFiles.push(node);
          }
        }

        const pruneEmptyFolders = (folderList, visited = new Set()) => {
          const result = [];
          for (const folder of folderList) {
            const folderId = Number(folder.id);
            if (visited.has(folderId)) continue;
            visited.add(folderId);
            const nonEmptySubfolders = pruneEmptyFolders(folder.folders, visited);
            if (nonEmptySubfolders.length > 0 || folder.files.length > 0) {
              result.push({
                ...folder,
                folders: nonEmptySubfolders,
              });
            }
          }
          return result;
        };

        const countTreeItems = (folderList, fileList) => {
          let total = fileList.length;
          for (const folder of folderList) {
            total += 1 + countTreeItems(folder.folders, folder.files);
          }
          return total;
        };

        let folders = pruneEmptyFolders(rootFolders);
        let files = rootFiles;
        let count = countTreeItems(folders, files);

        if (hasParentFilter && targetParentId !== null) {
          const targetFolder = folderMap.get(targetParentId);
          folders = targetFolder ? pruneEmptyFolders(targetFolder.folders) : [];
          files = targetFolder ? targetFolder.files : [];
          count = folders.length + files.length;
        } else if (hasParentFilter && targetParentId === null) {
          count = folders.length + files.length;
        }

        const response = {
          success: true,
          count,
          data: [...folders, ...files],
        };
        if (typeof cb === 'function') cb(response);
        else socket.emit('resources:list:response', response);
      } catch (err) {
        const errRes = { success: false, message: err.message || 'Failed to load resources' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('resources:list:response', errRes);
      }
    });

    // Get photographers with full info, style, packages, and gallery
    async function handlePhotographersGet(params = {}, ack) {
      const cb = typeof params === 'function' ? params : ack;
      const filters = typeof params === 'object' && params !== null ? params : {};
      try {
        const baseUrl = getBaseUrlFromSocket(socket);
        const toStorageUrl = (val) => {
          if (!val) return null;
          if (/^https?:\/\//i.test(val)) return val;
          return `${baseUrl}/storage/${String(val).replace(/^\/+/, '')}`;
        };

        const where = {};
        if (filters.photographer_id !== undefined && filters.photographer_id !== null && String(filters.photographer_id).trim() !== '') {
          const pid = Number(filters.photographer_id);
          if (!Number.isInteger(pid) || pid <= 0) {
            const errRes = { success: false, message: 'Invalid photographer_id.' };
            if (typeof cb === 'function') cb(errRes);
            else socket.emit('photographers:get:response', errRes);
            return;
          }
          where.id = pid;
        }
        if (filters.type === 'represented' || filters.type === 'out_of_town') {
          where.type = filters.type;
        }
        if (filters.photographer_style_id !== undefined && filters.photographer_style_id !== null && String(filters.photographer_style_id).trim() !== '') {
          const sid = Number(filters.photographer_style_id);
          if (Number.isInteger(sid) && sid > 0) where.photographer_style_id = sid;
        }
        if (filters.search && String(filters.search).trim()) {
          const q = `%${String(filters.search).trim()}%`;
          where[Op.or] = [
            { first_name: { [Op.like]: q } },
            { last_name: { [Op.like]: q } },
            { email: { [Op.like]: q } },
            { instagram: { [Op.like]: q } },
          ];
        }

        const photographers = await Photographer.findAll({
          where,
          order: [['id', 'DESC']],
        });

        if (where.id && photographers.length === 0) {
          const notFound = { success: false, message: 'Photographer not found.' };
          if (typeof cb === 'function') cb(notFound);
          else socket.emit('photographers:get:response', notFound);
          return;
        }

        const photographerIds = photographers.map((p) => p.id);
        const [styles, packages, galleries] = photographerIds.length
          ? await Promise.all([
              PhotographerStyle.findAll({ attributes: ['id', 'name'] }),
              PhotographerPackage.findAll({
                where: { photographer_id: { [Op.in]: photographerIds } },
                order: [['id', 'ASC']],
              }),
              PhotographerGallery.findAll({
                where: { photographer_id: { [Op.in]: photographerIds } },
                order: [['id', 'ASC']],
              }),
            ])
          : [[], [], []];

        const styleMap = new Map(styles.map((s) => [Number(s.id), s.toJSON()]));
        const packagesMap = new Map();
        for (const pkg of packages) {
          const raw = pkg.toJSON();
          const pid = Number(raw.photographer_id);
          if (!packagesMap.has(pid)) packagesMap.set(pid, []);
          packagesMap.get(pid).push({
            ...raw,
            photo_url: toStorageUrl(raw.photo),
          });
        }

        const galleryMap = new Map();
        for (const img of galleries) {
          const raw = img.toJSON();
          const pid = Number(raw.photographer_id);
          if (!galleryMap.has(pid)) galleryMap.set(pid, []);
          galleryMap.get(pid).push({
            ...raw,
            image_url: toStorageUrl(raw.image),
          });
        }

        const data = photographers.map((p) => {
          const raw = p.toJSON();
          const pid = Number(raw.id);
          const style = raw.photographer_style_id ? (styleMap.get(Number(raw.photographer_style_id)) || null) : null;
          return {
            ...raw,
            full_name: [raw.first_name, raw.last_name].filter(Boolean).join(' ').trim(),
            profile_photo_url: toStorageUrl(raw.profile_photo),
            resource_url: toStorageUrl(raw.resource),
            style,
            packages: packagesMap.get(pid) || [],
            gallery: galleryMap.get(pid) || [],
          };
        });

        const response = {
          success: true,
          count: data.length,
          data,
        };
        if (typeof cb === 'function') cb(response);
        else socket.emit('photographers:get:response', response);
      } catch (err) {
        const errRes = { success: false, message: err.message || 'Failed to load photographers.' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('photographers:get:response', errRes);
      }
    }

    socket.on('photographers:get', handlePhotographersGet);
    socket.on('photographer:get', handlePhotographersGet);

    // Soft-delete the currently connected talent by setting deleted_at and deleted_reason
    socket.on('delete:talent', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      const body = typeof params === 'object' && params !== null ? params : {};
      try {
        const deletedReason = typeof body.deleted_reason === 'string' ? body.deleted_reason.trim() : '';
        if (!deletedReason) {
          const errRes = { success: false, message: 'deleted_reason is required.' };
          if (typeof cb === 'function') cb(errRes);
          else socket.emit('delete:talent:response', errRes);
          return;
        }

        const talentRow = await Talent.findByPk(talent.id);
        if (!talentRow || talentRow.deleted_at) {
          const notFound = { success: false, message: 'Talent not found.' };
          if (typeof cb === 'function') cb(notFound);
          else socket.emit('delete:talent:response', notFound);
          return;
        }

        const deletedAt = new Date();
        await talentRow.update({ deleted_at: deletedAt, deleted_reason: deletedReason });
        await Device.destroy({ where: { user_id: talentRow.id, user_type: 'talent' } });
        if (talentRow.login_id) {
          await TalentLogin.update({ token: null }, { where: { id: talentRow.login_id } });
        }

        const response = {
          success: true,
          deleted: true,
          talent_id: talentRow.id,
          deleted_at: deletedAt.toISOString(),
          deleted_reason: deletedReason,
          message: 'Talent deleted.',
        };
        if (typeof cb === 'function') cb(response);
        else socket.emit('delete:talent:response', response);

        setTimeout(() => socket.disconnect(true), 50);
      } catch (err) {
        console.error('[talentSocket] delete:talent error:', err?.message || err);
        const errRes = { success: false, message: err?.message || 'Failed to delete talent.' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('delete:talent:response', errRes);
      }
    });
  });

  return talentIo;
}

module.exports = {
  registerTalentSocket,
  broadcastWorkflowEvent,
};
