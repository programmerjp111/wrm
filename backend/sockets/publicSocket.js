const { verifyGuestToken } = require('../utils/guestToken');
const TalentRecord = require('../models/TalentRecord');
const { formatTaskSummary, autoCreateApprovalTaskIfNeeded } = require('../utils/taskSync');

function getBaseUrlFromSocket(socket) {
  const host = socket.handshake?.headers?.host;
  if (!host) return '';
  const proto = socket.handshake?.headers?.['x-forwarded-proto'] || (socket.handshake?.secure ? 'https' : 'http');
  return `${proto}://${host}`;
}

function extractSocketToken(socket) {
  const { auth, headers, query } = socket.handshake;
  if (auth && typeof auth.token === 'string' && auth.token.trim()) {
    return auth.token;
  }
  if (headers && typeof headers.authorization === 'string' && headers.authorization.trim()) {
    return headers.authorization;
  }
  if (query && typeof query.token === 'string' && query.token.trim()) {
    return query.token;
  }
  return null;
}

/**
 * Registers the /public Socket.IO namespace protected by guest tokens.
 */
function registerPublicSocket(io) {
  const publicIo = io.of('/public');

  publicIo.use((socket, next) => {
    try {
      const token = extractSocketToken(socket);
      const guest = verifyGuestToken(token);
      socket.guest = guest;
      return next();
    } catch (err) {
      return next(new Error(`Unauthorized: ${err.message}`));
    }
  });

  publicIo.on('connection', (socket) => {
    const { device_id, platform, device_name } = socket.guest;
    socket.join(`guest:${device_id}`);

    socket.emit('guest:connected', {
      socket_id: socket.id,
      device_id,
      platform,
      device_name,
    });

    socket.on('ping', (ack) => {
      const payload = { ok: true, timestamp: Date.now(), device_id };
      if (typeof ack === 'function') {
        ack(payload);
      } else {
        socket.emit('pong', payload);
      }
    });

    socket.on('task:update-status', async (params = {}, ack) => {
      const cb = typeof params === 'function' ? params : ack;
      const payload = typeof params === 'object' && params !== null ? params : {};
      const { task_id, status, completed_by, outcome_data } = payload;

      if (!task_id || !status) {
        const errRes = { success: false, message: 'task_id and status are required' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('task:error', errRes);
        return;
      }

      try {
        const task = await TalentRecord.findByPk(task_id);
        if (!task) {
          const notFound = { success: false, message: 'Task not found' };
          if (typeof cb === 'function') cb(notFound);
          else socket.emit('task:error', notFound);
          return;
        }

        const isTerminal = ['completed', 'approved', 'rejected'].includes(status);
        await task.update({
          status,
          updated_by: completed_by !== undefined ? completed_by : task.updated_by,
          completed_at: isTerminal ? new Date() : null,
          submission_status: status === 'completed' || status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'assigned',
          approval_status: status === 'completed' || status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'pending',
          submission_data: outcome_data !== undefined ? outcome_data : task.submission_data,
        });

        const approvalTask = await autoCreateApprovalTaskIfNeeded(task);
        const response = {
          success: true,
          task: formatTaskSummary(task),
          approval_task: approvalTask ? formatTaskSummary(approvalTask) : null,
        };

        if (typeof cb === 'function') cb(response);
        else socket.emit('task:update-status:response', response);
      } catch (err) {
        const errRes = { success: false, message: err.message || 'Failed to update task' };
        if (typeof cb === 'function') cb(errRes);
        else socket.emit('task:error', errRes);
      }
    });

    socket.on('disconnect', () => {
      // Guest socket disconnected
    });
  });

  return publicIo;
}

module.exports = registerPublicSocket;
