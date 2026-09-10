const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { Op } = require('sequelize');
const Message = require('../models/Message');
const User = require('../models/User');

const eventClients = new Set();

function broadcastMessage(message) {
  const payload = `event: message\ndata: ${JSON.stringify(message.toJSON ? message.toJSON() : message)}\n\n`;
  for (const client of eventClients) {
    const { res, userId, userType } = client;
    const messageData = message.toJSON ? message.toJSON() : message;
    const isRecipient = String(messageData.receiver_id) === String(userId)
      && messageData.receiver_type === userType;
    const isSender = String(messageData.sender_id) === String(userId)
      && messageData.sender_type === userType;

    if (isRecipient || isSender) {
      res.write(payload);
    }
  }
}

// Multer for message attachments
const storage = multer.diskStorage({
  destination(req, file, cb) {
    const dir = path.join(__dirname, '../storage/app/public/messages');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter(req, file, cb) {
    const allowed = ['image/', 'video/', 'application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument'];
    if (allowed.some((t) => file.mimetype.startsWith(t))) cb(null, true);
    else cb(new Error('Unsupported file type.'), false);
  },
});

function attachmentType(mimetype = '') {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  return 'document';
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// GET /api/messages/events?user_id=&user_type=agent
// Stream messages for the signed-in user without requiring a WebSocket dependency.
router.get('/events', (req, res) => {
  const { user_id, user_type = 'agent' } = req.query;
  if (!user_id) return res.status(400).json({ message: 'user_id required.' });

  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  });
  res.flushHeaders();
  res.write(': connected\n\n');

  const client = { res, userId: user_id, userType: user_type };
  eventClients.add(client);

  const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 25000);
  req.on('close', () => {
    clearInterval(heartbeat);
    eventClients.delete(client);
  });
});

// GET /api/messages/conversation?sender_id=&sender_type=&receiver_id=&receiver_type=
// Fetch full conversation between two parties
router.get('/conversation', async (req, res) => {
  try {
    const { sender_id, sender_type = 'agent', receiver_id, receiver_type = 'talent' } = req.query;
    if (!sender_id || !receiver_id) return res.status(400).json({ message: 'sender_id and receiver_id required.' });

    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { sender_id, sender_type, receiver_id, receiver_type },
          { sender_id: receiver_id, sender_type: receiver_type, receiver_id: sender_id, receiver_type: sender_type },
        ],
      },
      order: [['created_at', 'ASC']],
    });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/messages/inbox/:receiver_id?receiver_type=agent
// Get latest message per conversation for inbox view
router.get('/inbox/:receiver_id', async (req, res) => {
  try {
    const { receiver_id } = req.params;
    const { receiver_type = 'agent' } = req.query;

    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { receiver_id, receiver_type },
          { sender_id: receiver_id, sender_type: receiver_type },
        ],
      },
      order: [['created_at', 'DESC']],
    });

    // Group by conversation partner, keep latest
    const seen = new Map();
    for (const msg of messages) {
      const partnerId = msg.sender_id == receiver_id ? msg.receiver_id : msg.sender_id;
      const partnerType = msg.sender_id == receiver_id ? msg.receiver_type : msg.sender_type;
      const key = `${partnerType}:${partnerId}`;
      if (!seen.has(key)) seen.set(key, msg);
    }

    res.json([...seen.values()]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/messages/last-per-user?user_id=&user_type=
// Returns latest message info per conversation partner { [partnerId]: { text, created_at } }
router.get('/last-per-user', async (req, res) => {
  try {
    const { user_id, user_type = 'agent' } = req.query;
    if (!user_id) return res.status(400).json({ message: 'user_id required.' });

    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { sender_id: user_id, sender_type: user_type },
          { receiver_id: user_id, receiver_type: user_type },
        ],
      },
      order: [['created_at', 'DESC']],
      raw: true,
    });

    // Keep only the latest message per partner
    const result = {};
    for (const m of messages) {
      const partnerId = String(m.sender_id) === String(user_id) ? m.receiver_id : m.sender_id;
      if (!result[partnerId]) {
        result[partnerId] = {
          text: m.text || (m.attachment_type !== 'none' ? `📎 ${m.attachment_name || 'Attachment'}` : ''),
          created_at: m.created_at,
        };
      }
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/messages/unread-per-sender?receiver_id=&receiver_type=
// Returns unread count grouped by sender_id so frontend can show badges per thread
router.get('/unread-per-sender', async (req, res) => {
  try {
    const { receiver_id, receiver_type = 'agent' } = req.query;
    if (!receiver_id) return res.status(400).json({ message: 'receiver_id required.' });

    const rows = await Message.findAll({
      attributes: ['sender_id', [Message.sequelize.fn('COUNT', Message.sequelize.col('id')), 'count']],
      where: { receiver_id, receiver_type, is_read: 0 },
      group: ['sender_id'],
      raw: true,
    });

    // { [sender_id]: count }
    const result = {};
    rows.forEach((r) => { result[r.sender_id] = Number(r.count); });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/messages/unread-count/:receiver_id?receiver_type=agent
router.get('/unread-count/:receiver_id', async (req, res) => {
  try {
    const { receiver_id } = req.params;
    const { receiver_type = 'agent' } = req.query;
    const count = await Message.count({ where: { receiver_id, receiver_type, is_read: 0 } });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/messages — Send a message (with optional attachment)
router.post('/', upload.single('attachment'), async (req, res) => {
  try {
    const { sender_id, receiver_id, text } = req.body;
    if (!sender_id || !receiver_id) return res.status(400).json({ message: 'sender_id and receiver_id required.' });
    if (!text && !req.file) return res.status(400).json({ message: 'Message text or attachment required.' });

    const [sender, receiver] = await Promise.all([
      User.findByPk(sender_id, { attributes: ['id', 'type'] }),
      User.findByPk(receiver_id, { attributes: ['id', 'type'] }),
    ]);
    if (!sender || !receiver) return res.status(400).json({ message: 'Sender or receiver not found.' });

    let attachment_url = null, attachment_type = 'none', attachment_name = null, attachment_size = null;

    if (req.file) {
      attachment_url = `app/public/messages/${req.file.filename}`;
      attachment_type = attachmentType(req.file.mimetype);
      attachment_name = req.file.originalname;
      attachment_size = formatBytes(req.file.size);
    }

    const message = await Message.create({
      sender_id: sender.id,
      sender_type: sender.type,
      receiver_id: receiver.id,
      receiver_type: receiver.type,
      text: text || null,
      attachment_url, attachment_type, attachment_name, attachment_size,
    });

    broadcastMessage(message);
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/messages/mark-read — Mark messages as read
router.patch('/mark-read', async (req, res) => {
  try {
    const { sender_id, sender_type = 'agent', receiver_id, receiver_type = 'talent' } = req.body;
    if (!sender_id || !receiver_id) return res.status(400).json({ message: 'sender_id and receiver_id required.' });

    await Message.update(
      { is_read: 1 },
      { where: { sender_id, sender_type, receiver_id, receiver_type, is_read: 0 } }
    );

    res.json({ message: 'Marked as read.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/messages/:id
router.delete('/:id', async (req, res) => {
  try {
    const msg = await Message.findByPk(req.params.id);
    if (!msg) return res.status(404).json({ message: 'Message not found.' });

    if (msg.attachment_url) {
      const filePath = path.join(__dirname, '../storage', msg.attachment_url);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await msg.destroy();
    res.json({ message: 'Deleted.', id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
