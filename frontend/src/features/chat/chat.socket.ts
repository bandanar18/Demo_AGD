import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;
let socketToken: string | null = null;

const SOCKET_URL = (import.meta as any).env?.VITE_API_URL?.replace('/api/v1', '') ?? 'http://localhost:3000';

export function getChatSocket(token: string): Socket {
  // Reuse the socket only if it belongs to the SAME token. Reusing a socket
  // authenticated with a different user's token causes messages to be saved
  // under the wrong sender (e.g. after switching accounts on the same device).
  if (socket && socketToken === token) return socket;

  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }

  socketToken = token;
  socket = io(`${SOCKET_URL}/chat`, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  return socket;
}

export function disconnectChatSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  socketToken = null;
}
