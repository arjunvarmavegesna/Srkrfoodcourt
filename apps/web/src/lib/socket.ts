'use client';

import { io, type Socket } from 'socket.io-client';
import { env } from './config';

let socket: Socket | null = null;

/** Lazily create a single shared socket connection. */
export function getSocket(): Socket {
  if (!socket) {
    socket = io(env.wsUrl, { transports: ['websocket'], autoConnect: true });
  }
  return socket;
}
