import { io, Socket } from 'socket.io-client';
import { Config } from '../constants/config';
import { secureStorage } from './secureStorage';

let socket: Socket | null = null;

export async function connectSocket(): Promise<Socket> {
  if (socket?.connected) return socket;

  const token = await secureStorage.getToken();

  socket = io(Config.SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 2000,
    reconnectionAttempts: 5,
  });

  socket.on('connect_error', (err) => {
    console.warn('[Socket] Connection error:', err.message);
  });

  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}

export function getSocket(): Socket | null {
  return socket;
}

/** Subscribe after socket is connected (safe for screens mounted at login). */
export async function subscribeAlertNew(cb: (data: unknown) => void): Promise<() => void> {
  const s = await connectSocket();
  const handler = cb;
  s.on('alert:new', handler);
  s.on('alert:critical', handler);
  s.on('alert_broadcast', handler);
  return () => {
    s.off('alert:new', handler);
    s.off('alert:critical', handler);
    s.off('alert_broadcast', handler);
  };
}

/** @deprecated Prefer subscribeAlertNew */
export function onAlertNew(cb: (data: unknown) => void): () => void {
  let unsub: (() => void) | undefined;
  subscribeAlertNew(cb).then((off) => {
    unsub = off;
  });
  return () => unsub?.();
}

export function onAlertCritical(cb: (data: unknown) => void): () => void {
  socket?.on('alert:critical', cb);
  return () => socket?.off('alert:critical', cb);
}
