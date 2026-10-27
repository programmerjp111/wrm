const router = require('express').Router();
const Announcement = require('../models/Announcement');
const User = require('../models/User');

const USER_INCLUDE = {
  model: User,
  as: 'creator',
  attributes: ['id', 'first_name', 'last_name', 'email'],
};

// GET /api/announcements - Fetch all announcements with creator details
router.get('/', async (req, res) => {
  try {
    const announcements = await Announcement.findAll({
      include: [USER_INCLUDE],
      order: [['created_at', 'DESC'], ['id', 'DESC']],
    });

    res.json(announcements);
  } catch (err) {
    console.error('GET /api/announcements error:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/announcements - Create new announcement with created_by
router.post('/', async (req, res) => {
  try {
    const { title, target_scope, target_audience, description, status, scheduled_at, created_by } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Announcement title is required' });
    }

    const createdRecord = await Announcement.create({
      title: title.trim(),
      target_scope: target_scope || 'All',
      target_audience: target_audience || 'All Talent',
      description: description ? description.trim() : null,
      status: status || 'Draft',
      scheduled_at: scheduled_at ? new Date(scheduled_at) : null,
      created_by: created_by ? parseInt(created_by, 10) : null,
    });

    const announcement = await Announcement.findByPk(createdRecord.id, {
      include: [USER_INCLUDE],
    });

    res.status(201).json(announcement);
  } catch (err) {
    console.error('POST /api/announcements error:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/announcements/:id - Update existing announcement
router.put('/:id', async (req, res) => {
  try {
    const announcement = await Announcement.findByPk(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    const { title, target_scope, target_audience, description, status, scheduled_at, created_by } = req.body;
    await announcement.update({
      title: title !== undefined ? title.trim() : announcement.title,
      target_scope: target_scope !== undefined ? target_scope : announcement.target_scope,
      target_audience: target_audience !== undefined ? target_audience : announcement.target_audience,
      description: description !== undefined ? description.trim() : announcement.description,
      status: status !== undefined ? status : announcement.status,
      scheduled_at: scheduled_at !== undefined ? (scheduled_at ? new Date(scheduled_at) : null) : announcement.scheduled_at,
      created_by: created_by !== undefined ? (created_by ? parseInt(created_by, 10) : null) : announcement.created_by,
    });

    const updated = await Announcement.findByPk(announcement.id, {
      include: [USER_INCLUDE],
    });

    res.json(updated);
  } catch (err) {
    console.error('PUT /api/announcements/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/announcements/:id - Delete announcement
router.delete('/:id', async (req, res) => {
  try {
    const announcement = await Announcement.findByPk(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    await announcement.destroy();
    res.json({ message: 'Announcement deleted successfully', id: req.params.id });
  } catch (err) {
    console.error('DELETE /api/announcements/:id error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
