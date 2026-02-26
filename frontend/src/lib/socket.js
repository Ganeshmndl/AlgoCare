import { io } from 'socket.io-client';

let socket;

export function getSocket() {
  if (socket) return socket;
  const API_URL = import.meta.env?.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5000`;
  socket = io(API_URL, { transports: ['websocket'] });
  return socket;
}

