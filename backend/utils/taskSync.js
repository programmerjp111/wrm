const TalentRecord = require('../models/TalentRecord');
const Step = require('../models/Step');

const STEP_TASK_META = {
  view_content: { category: 'talent_action', action_label: 'View' },
  sign_document: { category: 'talent_action', action_label: 'Sign' },
  provide_access: { category: 'talent_action', action_label: 'Open' },
  talent_confirmation: { category: 'talent_action', action_label: 'Confirm' },
  calendly: { category: 'talent_action', action_label: 'Schedule' },
  vimeo: { category: 'talent_action', action_label: 'Watch' },
  view_resources: { category: 'talent_action', action_label: 'View' },
  upload_files: { category: 'uploads', action_label: 'Review' },
  complete_quiz: { category: 'talent_action', action_label: 'Complete' },
  assign_agent: { category: 'approvals', action_label: 'Assign' },
  mark_attendance: { category: 'attendance', action_label: 'Mark' },
  agent_approval: { category: 'approvals', action_label: 'Approve' },
};

const APPROVAL_ELIGIBLE_STEP_TYPES = new Set([
  'sign_document',
  'upload_files',
  'talent_confirmation',
  'complete_quiz',
]);

function computeDueDate(stage) {
  if (!stage?.duration || Number(stage.duration) <= 0) return null;
  const due = new Date();
  due.setDate(due.getDate() + Number(stage.duration));
  return due;
}

function formatTaskSummary(record) {
  if (!record) return null;
  const raw = typeof record.toJSON === 'function' ? record.toJSON() : record;
  const meta = raw.metadata || {};
  return {
    id: raw.id,
    status: raw.status,
    category: meta.category || 'talent_action',
    actor: meta.actor || 'talent',
    action_label: meta.action_label || 'Open',
    talent_id: raw.talent_id ?? null,
    talent_name: [raw.talent?.first_name, raw.talent?.last_name].filter(Boolean).join(' ').trim()
      || raw.talent?.full_name
      || meta.talent_name
      || null,
    due_date: raw.due_date ?? null,
    completed_at: raw.completed_at ?? null,
    outcome_data: raw.submission_data ?? meta.outcome_data ?? null,
  };
}

/**
 * Ensures every step in `steps` has a corresponding row in `tbl_talent_records` for `talent_id`,
 * and returns `{ created, tasksByStepId }`.
 */
async function ensureTasksForSteps({
  steps = [],
  stagesById = new Map(),
  phasesById = new Map(),
  talent_id = null,
  talent_name = null,
}) {
  if (!steps.length) {
    return { created: [], tasksByStepId: new Map() };
  }

  const normalizedTalentId = talent_id !== undefined && talent_id !== null && talent_id !== ''
    ? Number(talent_id)
    : null;

  const stepIds = steps.map((s) => s.id);
  const existingTasks = await TalentRecord.findAll({
    where: {
      step_id: stepIds,
      talent_id: normalizedTalentId,
      record_type: ['task', 'workflow_action'],
    },
    order: [['id', 'ASC']],
  });

  const tasksByStepId = new Map();
  existingTasks.forEach((t) => {
    if (!tasksByStepId.has(Number(t.step_id))) {
      tasksByStepId.set(Number(t.step_id), t);
    }
  });

  const created = [];
  for (const step of steps) {
    if (tasksByStepId.has(Number(step.id))) continue;

    const stage = step.stage || stagesById.get(Number(step.stage_id)) || null;
    const phaseId = stage?.phase_id || null;
    const phase = stage?.phase || (phaseId ? phasesById.get(Number(phaseId)) : null);
    const workflowId = phase?.workflow_id || null;

    const meta = STEP_TASK_META[step.type] || { category: 'talent_action', action_label: 'Open' };
    const category = step.actor === 'talent' && meta.category !== 'uploads'
      ? 'talent_action'
      : meta.category;

    const record = await TalentRecord.create({
      talent_id: normalizedTalentId,
      workflow_id: workflowId,
      stage_id: step.stage_id,
      step_id: step.id,
      record_type: 'task',
      title: step.title,
      description: step.content || (stage ? `${stage.name}${step.group_name ? ` · ${step.group_name}` : ''}` : null),
      status: 'pending',
      submission_status: 'assigned',
      approval_status: 'pending',
      assigned_to: stage?.agent_id || null,
      due_date: computeDueDate(stage),
      metadata: {
        phase_id: phaseId,
        option_id: step.option_id || null,
        talent_name: talent_name || null,
        actor: step.actor || 'talent',
        step_type: step.type,
        category,
        action_label: meta.action_label,
      },
    });

    created.push(record);
    tasksByStepId.set(Number(step.id), record);
  }

  return { created, tasksByStepId };
}

/**
 * When a talent completes a talent-facing step, automatically create a pending
 * admin/agent approval task in tbl_talent_records if the step requires approval and none exists yet.
 */
async function autoCreateApprovalTaskIfNeeded(record) {
  const meta = record?.metadata || {};
  const actor = meta.actor || 'talent';
  const stepType = meta.step_type;

  if (!record || actor !== 'talent' || record.status !== 'completed') {
    return null;
  }

  let needsApproval = APPROVAL_ELIGIBLE_STEP_TYPES.has(stepType);
  if (record.step_id) {
    const step = await Step.findByPk(record.step_id);
    if (step?.settings && typeof step.settings.needsAgentApproval === 'boolean') {
      needsApproval = step.settings.needsAgentApproval;
    }
  }
  if (!needsApproval) return null;

  const existing = await TalentRecord.findAll({
    where: {
      step_id: record.step_id || null,
      talent_id: record.talent_id ?? null,
      record_type: ['task', 'workflow_action'],
    },
  });
  const existingApproval = existing.find((r) => r.metadata?.actor === 'agent' && r.metadata?.category === 'approvals');
  if (existingApproval) return existingApproval;

  const talentName = meta.talent_name || null;
  return TalentRecord.create({
    talent_id: record.talent_id ?? null,
    workflow_id: record.workflow_id || null,
    stage_id: record.stage_id || null,
    step_id: record.step_id || null,
    journey_record_id: record.journey_record_id || null,
    record_type: 'task',
    title: `Approve: ${record.title}`,
    description: talentName
      ? `${talentName} completed "${record.title}" and is awaiting approval.`
      : `Talent completed "${record.title}" and is awaiting approval.`,
    status: 'pending',
    submission_status: 'pending_approval',
    approval_status: 'pending',
    assigned_to: record.assigned_to || null,
    due_date: record.due_date || null,
    metadata: {
      phase_id: meta.phase_id || null,
      option_id: meta.option_id || null,
      talent_name: talentName,
      actor: 'agent',
      step_type: 'agent_approval',
      category: 'approvals',
      action_label: 'Approve',
      source_record_id: record.id,
      talent_outcome: record.submission_data || meta.outcome_data || null,
    },
  });
}

module.exports = {
  STEP_TASK_META,
  computeDueDate,
  formatTaskSummary,
  ensureTasksForSteps,
  autoCreateApprovalTaskIfNeeded,
};
