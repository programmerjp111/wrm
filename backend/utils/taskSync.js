const Task = require('../models/Task');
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

function formatTaskSummary(task) {
  if (!task) return null;
  const raw = typeof task.toJSON === 'function' ? task.toJSON() : task;
  return {
    id: raw.id,
    status: raw.status,
    category: raw.category,
    actor: raw.actor,
    action_label: raw.action_label,
    talent_id: raw.talent_id ?? null,
    talent_name: raw.talent_name ?? null,
    due_date: raw.due_date ?? null,
    completed_at: raw.completed_at ?? null,
    outcome_data: raw.outcome_data ?? null,
  };
}

/**
 * Ensures every step in `steps` has a corresponding row in `tbl_tasks` for `talent_id`,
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
  const existingTasks = await Task.findAll({
    where: {
      step_id: stepIds,
      talent_id: normalizedTalentId,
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

    const task = await Task.create({
      workflow_id: workflowId,
      phase_id: phaseId,
      stage_id: step.stage_id,
      option_id: step.option_id || null,
      step_id: step.id,
      talent_id: normalizedTalentId,
      talent_name: talent_name || null,
      agent_id: stage?.agent_id || null,
      actor: step.actor || 'talent',
      step_type: step.type,
      category,
      title: step.title,
      description: step.content || (stage ? `${stage.name}${step.group_name ? ` · ${step.group_name}` : ''}` : null),
      action_label: meta.action_label,
      status: 'pending',
      due_date: computeDueDate(stage),
    });

    created.push(task);
    tasksByStepId.set(Number(step.id), task);
  }

  return { created, tasksByStepId };
}

/**
 * When a talent completes a talent-facing step, automatically create a pending
 * admin/agent approval task if the step requires approval and none exists yet.
 */
async function autoCreateApprovalTaskIfNeeded(task) {
  if (!task || task.actor !== 'talent' || task.status !== 'completed') {
    return null;
  }

  let needsApproval = APPROVAL_ELIGIBLE_STEP_TYPES.has(task.step_type);
  if (task.step_id) {
    const step = await Step.findByPk(task.step_id);
    if (step?.settings && typeof step.settings.needsAgentApproval === 'boolean') {
      needsApproval = step.settings.needsAgentApproval;
    }
  }
  if (!needsApproval) return null;

  const existingApproval = await Task.findOne({
    where: {
      step_id: task.step_id || null,
      talent_id: task.talent_id ?? null,
      actor: 'agent',
      category: 'approvals',
    },
  });
  if (existingApproval) return existingApproval;

  return Task.create({
    workflow_id: task.workflow_id || null,
    phase_id: task.phase_id || null,
    stage_id: task.stage_id,
    option_id: task.option_id || null,
    step_id: task.step_id || null,
    talent_id: task.talent_id ?? null,
    talent_name: task.talent_name || null,
    agent_id: task.agent_id || null,
    actor: 'agent',
    step_type: 'agent_approval',
    category: 'approvals',
    title: `Approve: ${task.title}`,
    description: task.talent_name
      ? `${task.talent_name} completed "${task.title}" and is awaiting approval.`
      : `Talent completed "${task.title}" and is awaiting approval.`,
    action_label: 'Approve',
    status: 'pending',
    due_date: task.due_date || null,
    outcome_data: {
      source_task_id: task.id,
      talent_outcome: task.outcome_data || null,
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
