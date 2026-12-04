const router = require('express').Router();
const { Op } = require('sequelize');
const Task = require('../models/Task');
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

const TASK_INCLUDES = [
  { model: Workflow, as: 'workflow', attributes: ['id', 'name'] },
  { model: Phase, as: 'phase', attributes: ['id', 'name'] },
  { model: Stage, as: 'stage', attributes: ['id', 'name', 'duration'] },
  { model: Stage, as: 'option', attributes: ['id', 'name'] },
  { model: Step, as: 'step', attributes: ['id', 'title', 'type', 'actor', 'group_name'] },
  { model: User, as: 'agent', attributes: ['id', 'first_name', 'last_name', 'email'] },
];

// GET /api/tasks
router.get('/', async (req, res) => {
  try {
    const { category, actor, status, talent_id, agent_id, stage_id, workflow_id } = req.query;
    const where = {};

    if (category && category !== 'all') {
      if (category === 'talent_action') {
        where[Op.or] = [{ category: 'talent_action' }, { actor: 'talent' }];
      } else {
        where.category = category;
      }
    }
    if (actor) where.actor = actor;
    if (status) where.status = status;
    if (talent_id) where.talent_id = talent_id;
    if (agent_id) where.agent_id = agent_id;
    if (stage_id) where.stage_id = stage_id;
    if (workflow_id) where.workflow_id = workflow_id;

    const tasks = await Task.findAll({
      where,
      include: TASK_INCLUDES,
      order: [['created_at', 'DESC'], ['id', 'DESC']],
    });

    const allTasks = await Task.findAll({
      attributes: ['id', 'category', 'actor', 'status'],
    });

    const counts = {
      all: allTasks.length,
      talent_action: allTasks.filter((t) => t.category === 'talent_action' || t.actor === 'talent').length,
      approvals: allTasks.filter((t) => t.category === 'approvals').length,
      attendance: allTasks.filter((t) => t.category === 'attendance').length,
      uploads: allTasks.filter((t) => t.category === 'uploads').length,
      payments: allTasks.filter((t) => t.category === 'payments').length,
      pending: allTasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length,
    };

    res.json({ tasks, counts });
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
      created_count: created.length,
      tasks: created,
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
      workflow_id,
      phase_id,
      stage_id,
      option_id,
      step_id,
      talent_id,
      talent_name,
      agent_id,
      actor = 'talent',
      step_type = 'view_content',
      category,
      title,
      description,
      action_label,
      status = 'pending',
      due_date,
      outcome_data,
    } = req.body;

    if (!stage_id || !title) {
      return res.status(400).json({ message: 'stage_id and title are required' });
    }

    const meta = STEP_TASK_META[step_type] || { category: 'talent_action', action_label: 'Open' };
    const task = await Task.create({
      workflow_id: workflow_id || null,
      phase_id: phase_id || null,
      stage_id,
      option_id: option_id || null,
      step_id: step_id || null,
      talent_id: talent_id || null,
      talent_name: talent_name || null,
      agent_id: agent_id || null,
      actor,
      step_type,
      category: category || meta.category,
      title: title.trim(),
      description: description || null,
      action_label: action_label || meta.action_label,
      status,
      due_date: due_date || null,
      outcome_data: outcome_data || null,
    });

    const fullTask = await Task.findByPk(task.id, { include: TASK_INCLUDES });
    res.status(201).json(fullTask);
  } catch (err) {
    console.error('Error creating task:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/tasks/:id
router.put('/:id', async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const {
      title,
      description,
      category,
      actor,
      step_type,
      action_label,
      status,
      due_date,
      agent_id,
      talent_id,
      talent_name,
      completed_by,
      outcome_data,
    } = req.body;

    const nextStatus = status || task.status;
    const isTerminal = ['completed', 'approved', 'rejected'].includes(nextStatus);

    await task.update({
      title: title !== undefined ? title : task.title,
      description: description !== undefined ? description : task.description,
      category: category !== undefined ? category : task.category,
      actor: actor !== undefined ? actor : task.actor,
      step_type: step_type !== undefined ? step_type : task.step_type,
      action_label: action_label !== undefined ? action_label : task.action_label,
      status: nextStatus,
      due_date: due_date !== undefined ? due_date : task.due_date,
      agent_id: agent_id !== undefined ? agent_id : task.agent_id,
      talent_id: talent_id !== undefined ? talent_id : task.talent_id,
      talent_name: talent_name !== undefined ? talent_name : task.talent_name,
      completed_by: completed_by !== undefined ? completed_by : task.completed_by,
      completed_at: isTerminal ? (task.completed_at || new Date()) : null,
      outcome_data: outcome_data !== undefined ? outcome_data : task.outcome_data,
    });

    const fullTask = await Task.findByPk(task.id, { include: TASK_INCLUDES });
    res.json(fullTask);
  } catch (err) {
    console.error('Error updating task:', err);
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/tasks/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const { status, completed_by, outcome_data } = req.body;
    if (!status) return res.status(400).json({ message: 'status is required' });

    const isTerminal = ['completed', 'approved', 'rejected'].includes(status);
    await task.update({
      status,
      completed_by: completed_by !== undefined ? completed_by : task.completed_by,
      completed_at: isTerminal ? new Date() : null,
      outcome_data: outcome_data !== undefined ? outcome_data : task.outcome_data,
    });

    await autoCreateApprovalTaskIfNeeded(task);

    const fullTask = await Task.findByPk(task.id, { include: TASK_INCLUDES });
    res.json(fullTask);
  } catch (err) {
    console.error('Error updating task status:', err);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    await task.destroy();
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('Error deleting task:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
