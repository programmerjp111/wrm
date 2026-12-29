import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext({ socket: null, connected: false });

export const WORKFLOW_SOCKET_EVENTS = [
  'submission:created',
  'submission:resubmitted',
  'submission:reviewed',
  'talent:action:updated',
  'talent:journey:updated',
  'talent:file:uploaded',
];

export function SocketProvider({ children }) {
  const { auth } = useAuth();
  const token = auth?.access_token || null;
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!token) {
      setSocket(null);
      setConnected(false);
      return undefined;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || '/admin';
    const client = io(socketUrl, {
      auth: { token },
      transports: ['polling', 'websocket'],
      reconnection: true,
    });

    client.on('connect', () => setConnected(true));
    client.on('disconnect', () => setConnected(false));
    client.on('connect_error', () => setConnected(false));

    setSocket(client);

    return () => {
      client.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [token]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}

export function useWorkflowSocket(onEvent) {
  const { socket } = useSocket();
  const handlerRef = useRef(onEvent);
  handlerRef.current = onEvent;

  useEffect(() => {
    if (!socket) return undefined;
    const listeners = WORKFLOW_SOCKET_EVENTS.map((eventName) => {
      const fn = (payload) => {
        if (handlerRef.current) handlerRef.current(eventName, payload);
      };
      socket.on(eventName, fn);
      return [eventName, fn];
    });
    return () => {
      listeners.forEach(([eventName, fn]) => socket.off(eventName, fn));
    };
  }, [socket]);
}
