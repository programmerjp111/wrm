const { Op } = require('sequelize');
const TalentRecord = require('../models/TalentRecord');
const Talent = require('../models/Talent');
const Step = require('../models/Step');
const Stage = require('../models/Stage');
const Phase = require('../models/Phase');
const User = require('../models/User');
const Workflow = require('../models/Workflow');
const { encodeTalentRef } = require('./idCrypto');

const NO_APPROVAL_STEP_TYPES = new Set([
  'view_content',
  'provide_access',
  'view_resources',
  'calendly',
  'vimeo',
]);

const TALENT_SUBMISSION_TYPES = new Set([
  'sign_document',
  'upload_files',
  'complete_quiz',
  'talent_confirmation',
]);

const ADMIN_ACTION_CATEGORY = {
  provide_info: 'info_required',
  upload_document: 'documents',
  review_approval: 'approvals',
  mark_attendance: 'attendance',
  assign_agent: 'agent_actions',
  complete_agent_step: 'agent_actions',
};

function parseMaybeJson(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

function getMergedSettings(record, step = null) {
  const stepSettings = step ? parseMaybeJson(step.settings, {}) : {};
  const meta = record ? parseMaybeJson(record.metadata, {}) : {};
  const metaSettings = meta?.settings ? parseMaybeJson(meta.settings, {}) : {};
  return {
    ...(stepSettings && typeof stepSettings === 'object' ? stepSettings : {}),
    ...(metaSettings && typeof metaSettings === 'object' ? metaSettings : {}),
  };
}

function requiresApprovalFromSettings(stepType, settings = {}) {
  if (typeof settings?.needsAgentApproval === 'boolean') return settings.needsAgentApproval;
  if (typeof settings?.requireAgentApproval === 'boolean') return settings.requireAgentApproval;
  if (typeof settings?.quizApprovalNeeded === 'boolean') return settings.quizApprovalNeeded;
  if (stepType && NO_APPROVAL_STEP_TYPES.has(stepType)) return false;
  return true;
}

function isRecordComplete(rec) {
  if (!rec) return false;
  if (rec.approval_status === 'approved' || rec.approval_status === 'not_required') return true;
  if (rec.status === 'completed' || rec.status === 'approved') return true;
  return false;
}

/**
 * Step IDs whose approval is delegated to the immediately following
 * agent_approval step in the same option/stage + group.
 */
function computeDelegatedApprovalStepIds(steps = []) {
  const groups = new Map();
  for (const s of steps) {
    if (!s) continue;
    const scope = s.option_id ? `opt:${s.option_id}` : `stage:${s.stage_id}`;
    const key = `${scope}|grp:${s.group_name ?? ''}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  const delegated = new Set();
  for (const list of groups.values()) {
    const ordered = [...list].sort(
      (a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id)
    );
    for (let i = 0; i < ordered.length - 1; i += 1) {
      const current = ordered[i];
      const next = ordered[i + 1];
      if (next.type === 'agent_approval' && current.type !== 'agent_approval') {
        delegated.add(Number(current.id));
      }
    }
  }
  return delegated;
}

function completedAdminActionType(stepType, actor) {
  if (stepType === 'agent_approval') return 'review_approval';
  if (actor === 'agent') {
    if (stepType === 'mark_attendance') return 'mark_attendance';
    if (stepType === 'assign_agent') return 'assign_agent';
    return 'complete_agent_step';
  }
  if (TALENT_SUBMISSION_TYPES.has(stepType)) return 'review_approval';
  if (stepType === 'provide_access') return 'provide_info';
  if (stepType === 'view_resources') return 'upload_document';
  return null;
}

/**
 * Determine who is responsible for a workflow step record and whether an
 * admin/agent action is required before the step can complete.
 */
function classifyRecord(record, step = null) {
  const stepType = record?.metadata?.step_type || step?.type || null;
  const actor = record?.metadata?.actor || step?.actor || 'talent';
  const settings = getMergedSettings(record, step);
  const completed = isRecordComplete(record);
  const subStatus = record?.submission_status || 'assigned';
  const apprStatus = record?.approval_status || 'pending';
  const rejectedStatuses = ['rejected', 'changes_requested'];
  const isRejected = !completed && (rejectedStatuses.includes(subStatus) || rejectedStatuses.includes(apprStatus));

  const result = {
    step_type: stepType,
    actor,
    completed,
    rejected: isRejected,
    responsibility: 'talent_action',
    admin_action_type: null,
    admin_action_label: null,
    admin_action_required: false,
    waiting_on: null,
  };

  if (!record || subStatus === 'cancelled') {
    return result;
  }

  if (completed) {
    result.responsibility = actor === 'agent' || stepType === 'agent_approval'
      ? 'admin_action'
      : (stepType === 'calendly' || stepType === 'vimeo' ? 'external_action' : 'talent_action');
    result.admin_action_type = completedAdminActionType(stepType, actor);
    return result;
  }

  // Agent / admin owned steps
  if (actor === 'agent' || stepType === 'agent_approval') {
    result.responsibility = stepType === 'agent_approval' ? 'approval_action' : 'admin_action';
    if (isRejected) {
      result.waiting_on = null;
      return result;
    }
    result.waiting_on = 'admin';
    result.admin_action_required = true;
    if (stepType === 'agent_approval') {
      result.admin_action_type = 'review_approval';
      result.admin_action_label = 'Review & Approve';
    } else if (stepType === 'mark_attendance') {
      result.admin_action_type = 'mark_attendance';
      result.admin_action_label = 'Mark Attendance';
    } else if (stepType === 'assign_agent') {
      result.admin_action_type = 'assign_agent';
      result.admin_action_label = 'Assign Agent';
    } else {
      result.admin_action_type = 'complete_agent_step';
      result.admin_action_label = 'Mark Complete';
    }
    return result;
  }

  // Talent step requiring admin-provided login / session details
  if (stepType === 'provide_access') {
    const providedNow = settings.assignValuesNow === true
      || Boolean(record.metadata?.access_provided_at)
      || Boolean(record.metadata?.access_provided_by_system);
    if (!providedNow) {
      result.responsibility = 'admin_action';
      result.admin_action_type = 'provide_info';
      result.admin_action_label = 'Provide Info';
      result.admin_action_required = true;
      result.waiting_on = 'admin';
    } else {
      result.responsibility = 'talent_action';
      result.waiting_on = 'talent';
    }
    return result;
  }

  // Talent step requiring admin-uploaded resource file(s)
  if (stepType === 'view_resources') {
    const requiresAdminUpload = settings.uploadFilesNow !== true;
    const uploadedNow = Boolean(record.metadata?.admin_uploaded_at)
      || (Array.isArray(record.metadata?.attachments) && record.metadata.attachments.length > 0);
    if (requiresAdminUpload && !uploadedNow) {
      result.responsibility = 'admin_action';
      result.admin_action_type = 'upload_document';
      result.admin_action_label = 'Upload Document';
      result.admin_action_required = true;
      result.waiting_on = 'admin';
    } else {
      result.responsibility = 'talent_action';
      result.waiting_on = 'talent';
    }
    return result;
  }

  // Talent submission awaiting approval
  const needsApproval = requiresApprovalFromSettings(stepType, settings);
  if (
    needsApproval
    && apprStatus === 'pending'
    && ['submitted', 'pending_approval', 'resubmitted'].includes(subStatus)
  ) {
    result.responsibility = 'approval_action';
    result.admin_action_type = 'review_approval';
    result.admin_action_label = 'Review & Approve';
    result.admin_action_required = true;
    result.waiting_on = 'admin';
    return result;
  }

  if (isRejected) {
    result.waiting_on = 'talent';
    return result;
  }

  if (stepType === 'calendly' || stepType === 'vimeo') {
    result.responsibility = 'external_action';
  } else {
    result.responsibility = 'talent_action';
  }
  result.waiting_on = 'talent';
  return result;
}

function effectiveAgentId(record) {
  return Number(
    record?.assigned_to
    || record?.stage?.agent_id
    || record?.stage?.agent?.id
    || record?.talent?.agent_id
    || 0
  ) || null;
}

function getGroupScopeSteps(step, allSteps) {
  if (!step) return [];
  const scope = step.option_id
    ? allSteps.filter((s) => Number(s.option_id) === Number(step.option_id))
    : allSteps.filter((s) => Number(s.stage_id) === Number(step.stage_id) && !s.option_id);
  const groupName = step.group_name || null;
  return scope
    .filter((s) => (s.group_name || null) === groupName)
    .sort((a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id));
}

/**
 * True when an agent_approval / mark_attendance record is waiting for the talent
 * submission of its immediately preceding sibling step. The lookup is scoped by
 * record.talent_id so a linked parent/child profile can never satisfy it.
 */
function isApprovalWaitingOnTalent(record, allSteps, recordByTalentStep) {
  const step = record?.step;
  if (!step) return false;
  const stepType = record?.metadata?.step_type || step.type || null;
  if (!['agent_approval', 'mark_attendance'].includes(stepType)) return false;
  if (
    record.approval_status === 'approved' ||
    record.approval_status === 'not_required' ||
    record.status === 'completed' ||
    record.status === 'approved'
  ) {
    return false;
  }
  if (record.metadata?.source_record_id || record.metadata?.auto_completed_from_record_id) {
    return false;
  }
  const groupSteps = getGroupScopeSteps(step, allSteps);
  const idx = groupSteps.findIndex((s) => Number(s.id) === Number(step.id));
  if (idx <= 0) return false;
  const prevStep = groupSteps[idx - 1];
  if (!TALENT_SUBMISSION_TYPES.has(prevStep.type)) return false;
  const prevRec = recordByTalentStep.get(`${record.talent_id}:${prevStep.id}`);
  if (!prevRec) return true;
  return !['submitted', 'pending_approval', 'resubmitted', 'approved'].includes(prevRec.submission_status);
}

function computeRecordLock(record, allSteps, recordByTalentStep, delegatedSourceIds = null) {
  const step = record.step;
  if (!step) return { locked: false, blocked_by_step: null };
  const groupSteps = getGroupScopeSteps(step, allSteps);
  const idx = groupSteps.findIndex((s) => Number(s.id) === Number(step.id));
  if (idx <= 0) return { locked: false, blocked_by_step: null };

  for (let i = 0; i < idx; i += 1) {
    const earlier = groupSteps[i];
    const earlierRecord = recordByTalentStep.get(`${record.talent_id}:${earlier.id}`);
    const delegatedCompletion = Boolean(
      earlierRecord
      && delegatedSourceIds
      && delegatedSourceIds.has(Number(earlierRecord.id))
      && (
        ['submitted', 'pending_approval', 'resubmitted', 'approved'].includes(earlierRecord.submission_status)
        || earlierRecord.status === 'completed'
      )
    );
    if (!isRecordComplete(earlierRecord) && !delegatedCompletion) {
      return {
        locked: true,
        blocked_by_step: { id: earlier.id, title: earlier.title, type: earlier.type },
      };
    }
  }
  return { locked: false, blocked_by_step: null };
}

/**
 * Fetch admin action tasks derived dynamically from live workflow records.
 */
async function getAdminTaskList({
  agentId = null,
  talentId = null,
  workflowId = null,
  category = null,
  status = null,
  search = '',
  limit = 200,
} = {}) {
  const where = {
    record_type: { [Op.in]: ['workflow_action', 'task'] },
    submission_status: { [Op.ne]: 'cancelled' },
  };
  if (talentId) where.talent_id = Number(talentId);
  if (workflowId) where.workflow_id = Number(workflowId);

  const records = await TalentRecord.findAll({
    where,
    include: [
      {
        model: Step,
        as: 'step',
        attributes: ['id', 'stage_id', 'option_id', 'group_name', 'type', 'actor', 'title', 'content', 'sort_order', 'settings'],
      },
      {
        model: Talent,
        as: 'talent',
        attributes: ['id', 'first_name', 'last_name', 'email', 'agent_id', 'workflow_id'],
        include: [
          { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email'] },
          { model: Workflow, as: 'workflow', attributes: ['id', 'name'] },
        ],
      },
      {
        model: Stage,
        as: 'stage',
        attributes: ['id', 'name', 'phase_id', 'agent_id', 'sort_order'],
        include: [
          { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email'] },
          { model: Phase, as: 'phase', attributes: ['id', 'name', 'workflow_id', 'sort_order'] },
        ],
      },
      { model: Workflow, as: 'workflow', attributes: ['id', 'name'] },
      { model: User, as: 'assignee', attributes: ['id', 'first_name', 'last_name', 'email'] },
    ],
    order: [['updated_at', 'DESC'], ['id', 'DESC']],
  });

  const recordByTalentStep = new Map();
  for (const r of records) {
    if (!r.talent_id || !r.step_id) continue;
    const key = `${r.talent_id}:${r.step_id}`;
    if (!recordByTalentStep.has(key) || r.record_type === 'workflow_action') {
      recordByTalentStep.set(key, r);
    }
  }

  const stageScopeIds = new Set();
  for (const r of records) {
    if (r.stage_id) stageScopeIds.add(Number(r.stage_id));
    if (r.step?.option_id) stageScopeIds.add(Number(r.step.option_id));
    if (r.metadata?.option_id) stageScopeIds.add(Number(r.metadata.option_id));
  }
  const allStepsMap = new Map();
  if (stageScopeIds.size > 0) {
    const steps = await Step.findAll({
      where: {
        [Op.or]: [
          { stage_id: [...stageScopeIds] },
          { option_id: [...stageScopeIds] },
        ],
      },
    });
    steps.forEach((s) => allStepsMap.set(Number(s.id), s));
  }
  const delegatedStepIds = computeDelegatedApprovalStepIds([...allStepsMap.values()]);

  // Deduplicate delegated approvals: when a talent submission is immediately
  // followed by a dedicated agent_approval step, only the agent_approval record
  // should appear as the approval task (not the submission record as well).
  const hiddenRecordIds = new Set();
  const delegatedSourceIds = new Set();
  for (const r of records) {
    const stepType = r.metadata?.step_type || r.step?.type || null;
    if (stepType === 'agent_approval') {
      const srcId = r.metadata?.source_record_id || r.metadata?.auto_completed_from_record_id;
      if (srcId) {
        hiddenRecordIds.add(Number(srcId));
        delegatedSourceIds.add(Number(srcId));
      }
    }
    if (
      TALENT_SUBMISSION_TYPES.has(stepType)
      && r.step_id
      && delegatedStepIds.has(Number(r.step_id))
    ) {
      hiddenRecordIds.add(Number(r.id));
      if (['submitted', 'pending_approval', 'resubmitted'].includes(r.submission_status)) {
        delegatedSourceIds.add(Number(r.id));
      }
    }
  }

  const scopeAgentNum = agentId ? Number(agentId) : null;
  const tasks = [];
  const seenIds = new Set();

  for (const rec of records) {
    if (!rec.talent) continue;
    if (hiddenRecordIds.has(Number(rec.id))) continue;
    if (scopeAgentNum && effectiveAgentId(rec) !== scopeAgentNum) continue;
    if (seenIds.has(Number(rec.id))) continue;
    seenIds.add(Number(rec.id));

    const cls = classifyRecord(rec, rec.step);
    const allStepsArr = [...allStepsMap.values()];
    const lock = cls.admin_action_required
      ? computeRecordLock(rec, allStepsArr, recordByTalentStep, delegatedSourceIds)
      : { locked: false, blocked_by_step: null };
    // An agent approval that reviews a talent submission is not actionable until
    // that same talent's submission exists (submitted/pending_approval/resubmitted).
    const waitingOnTalentSubmission = cls.admin_action_required
      && isApprovalWaitingOnTalent(rec, allStepsArr, recordByTalentStep);
    const effectiveActionRequired = Boolean(cls.admin_action_required && !waitingOnTalentSubmission);

    let categoryKey = null;
    if (cls.admin_action_required) {
      categoryKey = waitingOnTalentSubmission
        ? (cls.admin_action_type === 'mark_attendance' ? 'attendance' : 'approvals')
        : (ADMIN_ACTION_CATEGORY[cls.admin_action_type] || 'agent_actions');
    } else if (cls.rejected) {
      categoryKey = 'rejected';
    } else if (cls.completed) {
      const hasAdminCompletion = Boolean(rec.reviewed_at || rec.metadata?.admin_action_completed_at);
      if (hasAdminCompletion && cls.admin_action_type) categoryKey = 'completed';
    }
    if (!categoryKey) continue;

    const settings = getMergedSettings(rec, rec.step);
    const workflow = rec.workflow || rec.talent?.workflow || null;
    const phaseName = rec.stage?.phase?.name || rec.metadata?.phase_name || null;

    tasks.push({
      id: rec.id,
      record_id: rec.id,
      talent_id: rec.talent_id,
      talent_name: rec.talent ? [rec.talent.first_name, rec.talent.last_name].filter(Boolean).join(' ').trim() || null : null,
      talent_email: rec.talent?.email || null,
      talent_ref: encodeTalentRef(rec.talent_id),
      talent: {
        id: rec.talent_id,
        first_name: rec.talent?.first_name || null,
        last_name: rec.talent?.last_name || null,
        full_name: rec.talent ? [rec.talent.first_name, rec.talent.last_name].filter(Boolean).join(' ').trim() || null : null,
        email: rec.talent?.email || null,
        workflow: rec.talent?.workflow ? { id: rec.talent.workflow.id, name: rec.talent.workflow.name } : null,
      },
      workflow_id: rec.workflow_id || rec.talent?.workflow_id || null,
      workflow_name: workflow?.name || null,
      workflow: workflow ? { id: workflow.id, name: workflow.name, status: workflow.status } : null,
      phase_name: phaseName,
      stage_id: rec.stage_id || null,
      stage_name: rec.stage?.name || rec.metadata?.stage_name || null,
      stage: rec.stage ? { id: rec.stage.id, name: rec.stage.name, agent_id: rec.stage.agent_id || null } : null,
      step_id: rec.step_id || null,
      title: rec.title,
      description: rec.description || null,
      step_type: cls.step_type,
      actor: cls.actor,
      responsibility: cls.responsibility,
      category: categoryKey,
      admin_action_type: cls.admin_action_type,
      admin_action_label: cls.admin_action_label,
      admin_action_required: Boolean(effectiveActionRequired && !lock.locked),
      admin_action_pending: Boolean(cls.admin_action_required && !waitingOnTalentSubmission),
      waiting_for_talent_submission: Boolean(waitingOnTalentSubmission),
      locked: Boolean(lock.locked),
      blocked_by_step: lock.blocked_by_step,
      waiting_on: waitingOnTalentSubmission ? 'talent' : cls.waiting_on,
      status: rec.status,
      submission_status: rec.submission_status,
      approval_status: rec.approval_status,
      assigned_to: rec.assigned_to || null,
      agent: rec.assignee || rec.stage?.agent || rec.talent?.agent || null,
      metadata: rec.metadata || {},
      submission_data: rec.submission_data || null,
      settings,
      rejection_reason: rec.rejection_reason || null,
      reviewer_notes: rec.reviewer_notes || null,
      submitted_at: rec.submitted_at || null,
      reviewed_at: rec.reviewed_at || null,
      completed_at: rec.completed_at || null,
      due_date: rec.due_date || null,
      file_name: rec.file_name || null,
      created_at: rec.created_at,
      updated_at: rec.updated_at,
    });
  }

  const pendingTasks = tasks.filter(
    (t) => t.admin_action_pending && !t.locked && [
      'info_required',
      'documents',
      'attendance',
      'agent_actions',
      'approvals',
    ].includes(t.category)
  );

  const counts = {
    all: tasks.length,
    pending: pendingTasks.length,
    info_required: pendingTasks.filter((t) => t.category === 'info_required').length,
    documents: pendingTasks.filter((t) => t.category === 'documents').length,
    approvals: pendingTasks.filter((t) => t.category === 'approvals').length,
    attendance: pendingTasks.filter((t) => t.category === 'attendance').length,
    agent_actions: pendingTasks.filter((t) => t.category === 'agent_actions').length,
    blocked: tasks.filter((t) => t.admin_action_pending && t.locked).length,
    rejected: tasks.filter((t) => t.category === 'rejected').length,
    completed: tasks.filter((t) => t.category === 'completed').length,
  };

  let filtered = tasks;
  if (status === 'all') {
    filtered = tasks;
  } else if (status === 'pending') {
    filtered = filtered.filter(
      (t) => t.admin_action_pending && !t.locked && [
        'info_required',
        'documents',
        'attendance',
        'agent_actions',
        'approvals',
      ].includes(t.category)
    );
  } else if (status === 'blocked') {
    filtered = filtered.filter((t) => t.admin_action_pending && t.locked);
  } else if (status === 'rejected') {
    filtered = filtered.filter((t) => t.category === 'rejected');
  } else if (status === 'completed') {
    filtered = filtered.filter((t) => t.category === 'completed');
  } else {
    filtered = filtered.filter((t) => t.category !== 'completed');
  }

  if (category && category !== 'all') {
    if (['info_required', 'documents', 'approvals', 'attendance', 'agent_actions', 'rejected', 'completed'].includes(category)) {
      filtered = filtered.filter((t) => t.category === category);
    }
  }

  const q = String(search || '').trim().toLowerCase();
  if (q) {
    filtered = filtered.filter((t) => {
      const hay = [
        t.talent_name,
        t.title,
        t.description,
        t.workflow_name,
        t.stage_name,
        t.phase_name,
        t.agent ? `${t.agent.first_name || ''} ${t.agent.last_name || ''}` : '',
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  const observed = new Date();
  const pendingFlag = (t) => (t.admin_action_pending && !t.locked ? 0 : 1);
  const dueTs = (t) => (t.due_date ? new Date(t.due_date).getTime() : Number.MAX_SAFE_INTEGER);
  filtered.sort((a, b) => {
    if (pendingFlag(a) !== pendingFlag(b)) return pendingFlag(a) - pendingFlag(b);
    if (a.category === 'completed' && b.category === 'completed') {
      return new Date(b.updated_at || observed) - new Date(a.updated_at || observed);
    }
    if (a.category === 'rejected' && b.category !== 'rejected') return 1;
    if (b.category === 'rejected' && a.category !== 'rejected') return -1;
    if (dueTs(a) !== dueTs(b)) return dueTs(a) - dueTs(b);
    return new Date(b.updated_at || observed) - new Date(a.updated_at || observed);
  });

  const limitNum = Math.min(500, Math.max(1, Number(limit) || 200));
  const limited = filtered.slice(0, limitNum);

  return { tasks: limited, counts, total: filtered.length };
}

function isRecordWaitingForAdmin(record, step = null) {
  if (!record) return false;
  const cls = classifyRecord(record, step);
  if (!cls.admin_action_required) return false;
  if (cls.admin_action_type !== 'provide_info' && cls.admin_action_type !== 'upload_document') return false;
  return !isRecordComplete(record);
}

module.exports = {
  NO_APPROVAL_STEP_TYPES,
  TALENT_SUBMISSION_TYPES,
  ADMIN_ACTION_CATEGORY,
  parseMaybeJson,
  getMergedSettings,
  requiresApprovalFromSettings,
  isRecordComplete,
  computeDelegatedApprovalStepIds,
  getGroupScopeSteps,
  isApprovalWaitingOnTalent,
  computeRecordLock,
  classifyRecord,
  isRecordWaitingForAdmin,
  getAdminTaskList,
};
