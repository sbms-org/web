import { io } from 'socket.io-client';
import { get as apiGet } from './apiClient';
import { getAccessToken } from './session';

/**
 * Realtime chat transport.
 *
 * A single Socket.IO connection is shared by the whole app. The REST API is
 * still authoritative: if the socket is unavailable the chat page falls back to
 * HTTP and refreshes when the connection returns.
 */

let socket = null;

function socketUrl() {
  const explicit = import.meta.env.VITE_SOCKET_URL;
  if (explicit) return explicit;

  const apiBase =
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.PROD ? 'https://api-l6yn.onrender.com/api/v1' : '');

  // Development leaves VITE_API_BASE_URL unset and uses Vite's proxy, so the
  // realtime endpoint is same-origin as well.
  if (!apiBase) return window.location.origin;

  return apiBase.replace(/\/api\/v1\/?$/, '');
}

export function connectChatSocket() {
  if (socket) {
    if (!socket.connected) socket.connect();
    return socket;
  }

  const token = getAccessToken();
  if (!token) return null;

  socket = io(socketUrl(), {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    timeout: 15000,
    // Read the token on every (re)connect so refreshes are picked up.
    auth: (callback) => callback({ token: getAccessToken() || '' }),
  });

  // The server revalidates the session and disconnects when it expires. Touch
  // an authenticated REST endpoint so the HTTP client rotates the access token,
  // then reconnect with the fresh token.
  socket.on('auth:expired', () => {
    apiGet('/auth/me')
      .catch(() => {})
      .finally(() => {
        if (!socket) return;
        // Reconnect with the refreshed token; the server closes this socket.
        socket.disconnect();
        socket.connect();
      });
  });

  return socket;
}

export function getChatSocket() {
  return socket;
}

export function disconnectChatSocket() {
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
}

/** Subscribe to an event; returns an unsubscribe function. */
export function onChatEvent(event, handler) {
  const active = connectChatSocket();
  if (!active) return () => {};
  active.on(event, handler);
  return () => active.off(event, handler);
}

export function emitChat(event, payload) {
  const active = connectChatSocket();
  if (!active?.connected) return Promise.resolve({ ok: false, offline: true });
  return new Promise((resolve) => {
    active
      .timeout(12000)
      .emit(event, payload, (error, response) => {
        if (error) resolve({ ok: false, offline: true });
        else resolve(response ?? { ok: true });
      });
  });
}
