const { Server } = require('socket.io');
const registerPublicSocket = require('./publicSocket');
const { registerTalentSocket, broadcastWorkflowEvent } = require('./talentSocket');
const { registerAdminSocket, broadcastAdminWorkflowEvent } = require('./adminSocket');
const fcmService = require('../services/fcmService');

let ioInstance = null;

/**
 * Initializes Socket.IO on the HTTP server and registers namespaces.
 */
function initSockets(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  registerPublicSocket(ioInstance);
  registerTalentSocket(ioInstance);
  registerAdminSocket(ioInstance);

  return ioInstance;
}

function getIO() {
  if (!ioInstance) {
    throw new Error('Socket.IO has not been initialized');
  }
  return ioInstance;
}

/**
 * Safely emit a workflow event to both /talent and /admin namespace rooms.
 */
function emitTalentWorkflowEvent(opts) {
  if (!ioInstance) return;
  broadcastWorkflowEvent(ioInstance, opts);
  broadcastAdminWorkflowEvent(ioInstance, {
    agentId: opts?.agentId || null,
    event: opts?.event,
    payload: {
      ...(opts?.payload || {}),
      talent_id: opts?.talentId ?? opts?.payload?.talent_id ?? null,
    },
  });
}

/**
 * Emit a persisted-state notification event to a talent room (and admins) so
 * mobile clients refresh from the API and show an in-app notification.
 */
function emitTalentNotification({ talentId = null, agentId = null, title, message, type = 'workflow', recordId = null, extra = {} }) {
  if (!talentId) return;
  const notificationTitle = title || 'Workflow update';
  const notificationMessage = message || '';

  const fcmData = { type, talent_id: talentId };
  if (agentId) fcmData.agent_id = agentId;
  if (recordId !== null && recordId !== undefined) fcmData.record_id = recordId;
  for (const [key, value] of Object.entries(extra || {})) {
    if (['string', 'number', 'boolean'].includes(typeof value)) {
      fcmData[key] = value;
    }
  }

  // Send FCM push to the talent's registered devices (fire-and-forget).
  fcmService.sendFcmToTalent({
    talentId,
    title: notificationTitle,
    body: notificationMessage,
    data: fcmData,
  }).catch((err) => {
    console.warn('[fcm] talent notification failed:', err.message);
  });

  if (!ioInstance) return;

  const payload = {
    talent_id: talentId,
    type,
    title: notificationTitle,
    message: notificationMessage,
    record_id: recordId,
    created_at: new Date().toISOString(),
    ...extra,
  };
  broadcastWorkflowEvent(ioInstance, {
    talentId,
    event: 'talent:notification',
    payload,
  });
  broadcastAdminWorkflowEvent(ioInstance, {
    agentId,
    event: 'talent:notification',
    payload,
  });
}

module.exports = {
  initSockets,
  getIO,
  emitTalentWorkflowEvent,
  emitTalentNotification,
};
