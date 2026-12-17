const { Server } = require('socket.io');
const registerPublicSocket = require('./publicSocket');
const { registerTalentSocket, broadcastWorkflowEvent } = require('./talentSocket');
const { registerAdminSocket, broadcastAdminWorkflowEvent } = require('./adminSocket');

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

module.exports = {
  initSockets,
  getIO,
  emitTalentWorkflowEvent,
};
