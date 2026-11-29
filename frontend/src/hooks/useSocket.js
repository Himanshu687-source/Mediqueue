import { useEffect, useRef } from 'react';
import { getSocket } from '../lib/socket';

export const useSocket = (eventHandlers = {}, dependencies = []) => {
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;

    // Attach event listeners
    Object.entries(eventHandlers).forEach(([eventName, handler]) => {
      if (typeof handler === 'function') {
        socket.on(eventName, handler);
      }
    });

    return () => {
      // Remove event listeners
      Object.entries(eventHandlers).forEach(([eventName, handler]) => {
        if (typeof handler === 'function') {
          socket.off(eventName, handler);
        }
      });
    };
  }, dependencies);

  return socketRef.current;
};
