const router = require('express').Router();
const { Op } = require('sequelize');
const TalentRecord = require('../models/TalentRecord');
const Talent = require('../models/Talent');
const Step = require('../models/Step');
const Stage = require('../models/Stage');
const Phase = require('../models/Phase');
const Workflow = require('../models/Workflow');
const User = require('../models/User');
const {
  STEP_TASK_META,
  ensureTasksForSteps,
  autoCreateApprovalTaskIfNeeded,
} = require('../utils/taskSync');

const NO_APPROVAL_STEP_TYPES = new Set([
  'view_content',
  'provide_access',
  'view_resources',
  'calendly',
  'vimeo',
]);

const { getTalentFullName } = require('../utils/talentName');

const TASK_INCLUDES = [
  {
    model: Talent,
    as: 'talent',
    attributes: ['id', 'first_name', 'last_name', 'email', 'agent_id', 'workflow_id'],
    include: [{ model: Workflow, as: 'workflow', attributes: ['id', 'name'] }],
  },
  { model: Workflow, as: 'workflow', attributes: ['id', 'name'] },
  { model: Stage, as: 'stage', attributes: ['id', 'name', 'duration'] },
  { model: Step, as: 'step', attributes: ['id', 'title', 'type', 'actor', 'group_name'] },
  { model: User, as: 'assignee', attributes: ['id', 'first_name', 'last_name', 'email'] },
];

function formatAsTask(row) {
  const json = row.toJSON();
  const meta = json.metadata || {};
  return {
    ...json,
    talent_name: getTalentFullName(json.talent) || meta.talent_name || null,
    agent_id: json.assigned_to || null,
    agent: json.assignee || null,
    actor: meta.actor || 'talent',
    step_type: meta.step_type || json.step?.type || 'view_content',
    category: meta.category || 'talent_action',
    action_label: meta.action_label || 'Open',
    outcome_data: json.submission_data || meta.outcome_data || null,
  };
}

// GET /api/tasks (backed by tbl_talent_records)
router.get('/', async (req, res) => {
  try {
    const { category, actor, status, talent_id, agent_id, stage_id, workflow_id } = req.query;
    const where = {
      record_type: { [Op.in]: ['task', 'workflow_action'] },
      submission_status: { [Op.in]: ['submitted', 'pending_approval', 'resubmitted'] },
      approval_status: 'pending',
    };

    if (status) where.status = status;
    if (talent_id) where.talent_id = Number(talent_id);
    if (agent_id) where.assigned_to = Number(agent_id);
    if (stage_id) where.stage_id = Number(stage_id);
    if (workflow_id) where.workflow_id = Number(workflow_id);

    const rows = await TalentRecord.findAll({
      where,
      include: TASK_INCLUDES,
      order: [['created_at', 'DESC'], ['id', 'DESC']],
    });

    const formatted = rows
      .map(formatAsTask)
      .filter((t) => !NO_APPROVAL_STEP_TYPES.has(t.step_type));
    const filtered = formatted.filter((t) => {
      if (actor && t.actor !== actor) return false;
      if (category && category !== 'all') {
        if (category === 'talent_action') {
          if (t.category !== 'talent_action' && t.actor !== 'talent') return false;
        } else if (t.category !== category) {
          return false;
        }
      }
      return true;
    });

    const counts = {
      all: formatted.length,
      talent_action: formatted.filter((t) => t.category === 'talent_action' || t.actor === 'talent').length,
      approvals: formatted.filter((t) => t.category === 'approvals').length,
      attendance: formatted.filter((t) => t.category === 'attendance').length,
      uploads: formatted.filter((t) => t.category === 'uploads').length,
      payments: formatted.filter((t) => t.category === 'payments').length,
      pending: formatted.filter((t) => t.status === 'pending' || t.status === 'in_progress').length,
    };

    res.json({ tasks: filtered, counts });
  } catch (err) {
    console.error('Error fetching tasks:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tasks/generate-from-steps
router.post('/generate-from-steps', async (req, res) => {
  try {
    const { workflow_id, stage_id, actor, talent_id = null, talent_name = null } = req.body || {};
    const stepWhere = {};
    if (stage_id) stepWhere.stage_id = stage_id;
    if (actor) stepWhere.actor = actor;

    const steps = await Step.findAll({
      where: stepWhere,
      include: [
        {
          model: Stage,
          as: 'stage',
          required: true,
          include: [
            {
              model: Phase,
              as: 'phase',
              required: false,
              ...(workflow_id ? { where: { workflow_id } } : {}),
            },
          ],
        },
      ],
      order: [['stage_id', 'ASC'], ['sort_order', 'ASC'], ['id', 'ASC']],
    });

    const filteredSteps = workflow_id
      ? steps.filter((s) => s.stage?.phase?.workflow_id === Number(workflow_id))
      : steps;

    const { created } = await ensureTasksForSteps({
      steps: filteredSteps,
      talent_id,
      talent_name,
    });

    res.status(201).json({
      created: created.length,
      message: created.length > 0
        ? `Generated ${created.length} task(s) from workflow steps.`
        : 'All workflow steps already have tasks.',
    });
  } catch (err) {
    console.error('Error generating tasks from steps:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tasks
router.post('/', async (req, res) => {
  try {
    const {
      workflow_id = null,
      phase_id = null,
      stage_id = null,
      option_id = null,
      step_id = null,
      talent_id = null,
      talent_name = null,
      agent_id = null,
      actor = 'talent',
      step_type = 'view_content',
      category,
      title,
      description = null,
      action_label,
      status = 'pending',
      due_date = null,
    } = req.body || {};

    if (!title) {
      return res.status(400).json({ message: 'title is required' });
    }

    const meta = STEP_TASK_META[step_type] || { category: 'talent_action', action_label: 'Open' };
    const created = await TalentRecord.create({
      talent_id: talent_id ? Number(talent_id) : null,
      workflow_id: workflow_id ? Number(workflow_id) : null,
      stage_id: stage_id ? Number(stage_id) : null,
      step_id: step_id ? Number(step_id) : null,
      record_type: 'task',
      title,
      description,
      status,
      submission_status: status === 'completed' ? 'approved' : 'assigned',
      approval_status: status === 'completed' ? 'approved' : 'pending',
      assigned_to: agent_id ? Number(agent_id) : null,
      due_date,
      metadata: {
        phase_id,
        option_id,
        talent_name,
        actor,
        step_type,
        category: category || meta.category,
        action_label: action_label || meta.action_label,
      },
    });

    const full = await TalentRecord.findByPk(created.id, { include: TASK_INCLUDES });
    res.status(201).json(formatAsTask(full));
  } catch (err) {
    console.error('Error creating task:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/tasks/:id
router.put('/:id', async (req, res) => {
  try {
    const record = await TalentRecord.findByPk(req.params.id);
    if (!record) return res.status(404).json({ message: 'Task not found' });

    const { status, title, description, agent_id, due_date, outcome_data } = req.body || {};
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (agent_id !== undefined) updates.assigned_to = agent_id ? Number(agent_id) : null;
    if (due_date !== undefined) updates.due_date = due_date;
    if (outcome_data !== undefined) updates.submission_data = outcome_data;

    if (status !== undefined) {
      updates.status = status;
      const isTerminal = ['completed', 'approved', 'rejected'].includes(status);
      updates.completed_at = isTerminal ? new Date() : null;
      if (status === 'completed' || status === 'approved') {
        updates.submission_status = 'approved';
        updates.approval_status = 'approved';
      } else if (status === 'rejected') {
        updates.submission_status = 'rejected';
        updates.approval_status = 'rejected';
      } else {
        updates.submission_status = 'assigned';
        updates.approval_status = 'pending';
      }
    }

    await record.update(updates);
    const approvalTask = await autoCreateApprovalTaskIfNeeded(record);
    const full = await TalentRecord.findByPk(record.id, { include: TASK_INCLUDES });

    res.json({
      task: formatAsTask(full),
      approval_task: approvalTask ? formatAsTask(approvalTask) : null,
    });
  } catch (err) {
    console.error('Error updating task:', err);
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/tasks/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const record = await TalentRecord.findByPk(req.params.id);
    if (!record) return res.status(404).json({ message: 'Task not found' });

    const { status, completed_by = null, outcome_data } = req.body || {};
    if (!status) return res.status(400).json({ message: 'status is required' });

    const isTerminal = ['completed', 'approved', 'rejected'].includes(status);
    await record.update({
      status,
      updated_by: completed_by !== undefined ? completed_by : record.updated_by,
      completed_at: isTerminal ? new Date() : null,
      submission_status: status === 'completed' || status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'assigned',
      approval_status: status === 'completed' || status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'pending',
      submission_data: outcome_data !== undefined ? outcome_data : record.submission_data,
    });

    const approvalTask = await autoCreateApprovalTaskIfNeeded(record);
    const full = await TalentRecord.findByPk(record.id, { include: TASK_INCLUDES });

    res.json({
      task: formatAsTask(full),
      approval_task: approvalTask ? formatAsTask(approvalTask) : null,
    });
  } catch (err) {
    console.error('Error updating task status:', err);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res) => {
  try {
    const record = await TalentRecord.findByPk(req.params.id);
    if (!record) return res.status(404).json({ message: 'Task not found' });
    await record.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
