const router = require('express').Router();
const { getAdminTaskList } = require('../utils/adminTaskService');

// GET /api/admin-tasks
router.get('/', async (req, res) => {
  try {
    const {
      agent_id = null,
      talent_id = null,
      workflow_id = null,
      category = null,
      status = 'open',
      search = '',
      limit = 200,
    } = req.query;

    const result = await getAdminTaskList({
      agentId: agent_id ? Number(agent_id) : null,
      talentId: talent_id ? Number(talent_id) : null,
      workflowId: workflow_id ? Number(workflow_id) : null,
      category: category || null,
      status: status === 'all' ? 'all' : status,
      search,
      limit: Number(limit) || 200,
    });

    res.json(result);
  } catch (err) {
    console.error('GET /api/admin-tasks error:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin-tasks/summary
router.get('/summary', async (req, res) => {
  try {
    const { agent_id = null } = req.query;
    const result = await getAdminTaskList({
      agentId: agent_id ? Number(agent_id) : null,
      status: 'all',
      limit: 5000,
    });
    res.json({ counts: result.counts });
  } catch (err) {
    console.error('GET /api/admin-tasks/summary error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
