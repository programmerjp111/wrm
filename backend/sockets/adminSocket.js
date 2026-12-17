const User = require('../models/User');
const { verifyAccessToken } = require('../utils/jwt');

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
 * Emit a workflow event to Admin Portal rooms on /admin.
 * Admins receive all events via `admin:all`; assigned agents receive via `agent:${agentId}`.
 */
function broadcastAdminWorkflowEvent(ioOrNs, { agentId = null, event, payload }) {
  if (!ioOrNs || !event) return;
  const ns = typeof ioOrNs.of === 'function' ? ioOrNs.of('/admin') : ioOrNs;
  ns.to('admin:all').emit(event, payload);
  if (agentId) {
    ns.to(`agent:${agentId}`).emit(event, payload);
  }
}

function registerAdminSocket(io) {
  const adminIo = io.of('/admin');

  adminIo.use(async (socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) {
        return next(new Error('Unauthorized: access_token is required.'));
      }

      const decoded = verifyAccessToken(token);
      if (!decoded?.user_id || !['admin', 'agent'].includes(decoded.user_type)) {
        return next(new Error('Unauthorized: Admin or agent token required.'));
      }

      const user = await User.findByPk(decoded.user_id, {
        attributes: ['id', 'type', 'first_name', 'last_name', 'email'],
      });
      if (!user) {
        return next(new Error('Unauthorized: User not found.'));
      }

      socket.user = {
        id: user.id,
        type: user.type,
        name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email,
        email: user.email,
      };
      return next();
    } catch (err) {
      return next(new Error(`Unauthorized: ${err.message}`));
    }
  });

  adminIo.on('connection', (socket) => {
    const user = socket.user;
    if (user.type === 'admin') {
      socket.join('admin:all');
    } else {
      socket.join(`agent:${user.id}`);
    }

    socket.emit('session:connected', {
      socket_id: socket.id,
      user_id: user.id,
      user_type: user.type,
      user_name: user.name,
    });

    socket.on('ping', (ack) => {
      const payload = { ok: true, timestamp: Date.now(), user_id: user.id };
      if (typeof ack === 'function') ack(payload);
      else socket.emit('pong', payload);
    });
  });

  return adminIo;
}

module.exports = {
  registerAdminSocket,
  broadcastAdminWorkflowEvent,
};
