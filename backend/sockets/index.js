const { Server } = require('socket.io');
const registerPublicSocket = require('./publicSocket');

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

  return ioInstance;
}

function getIO() {
  if (!ioInstance) {
    throw new Error('Socket.IO has not been initialized');
  }
  return ioInstance;
}

module.exports = {
  initSockets,
  getIO,
};
