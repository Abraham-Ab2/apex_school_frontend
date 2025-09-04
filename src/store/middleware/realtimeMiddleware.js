import { getApiBaseUrl } from '../../utils/url.js';

// Realtime via Server-Sent Events (SSE) replacing WebSockets.
export const realtimeMiddleware = (store) => (next) => (action) => {
  const result = next(action);
  if (action.type === 'auth/loginUser/fulfilled') {
    initializeSSE(store);
  }
  if (action.type === 'auth/logoutUser/fulfilled') {
    cleanupSSE();
  }
  return result;
};

let eventSource = null;
let reconnectTimer = null;
let retryDelayMs = 2000; // exponential backoff base
const maxDelayMs = 30000;

const initializeSSE = (store) => {
  const state = store.getState();
  const token = state.auth.token;
  const userId = state.auth?.user?.user_id;
  if (!token || !userId) return;

  const url = `${getApiBaseUrl()}/api/realtime/permissions/${userId}/stream/`;

  // Attach token via header using fetch polyfill? Native EventSource can't set headers.
  // Strategy: append token as query param (HTTPS only). If backend desired header-only, need custom polyfill.
  const sseUrl = `${url}?token=${encodeURIComponent(token)}`; // backend can optionally read this (extend view if needed).

  // Clean any existing
  cleanupSSE();

  try {
    eventSource = new EventSource(sseUrl, { withCredentials: true });
  } catch (e) {
    console.error('Failed to create EventSource:', e);
    scheduleReconnect(store);
    return;
  }

  eventSource.onopen = () => {
    console.log('✅ SSE connected');
    retryDelayMs = 2000; // reset backoff
  };

  eventSource.onerror = (err) => {
    console.warn('⚠️ SSE error / disconnected', err);
    if (eventSource && eventSource.readyState === EventSource.CLOSED) {
      scheduleReconnect(store);
    }
  };

  eventSource.addEventListener('hello', (e) => {
    // handshake event
    try { console.debug('SSE hello', JSON.parse(e.data)); } catch { /* ignore parse errors */ }
  });

  eventSource.addEventListener('permissions.invalidate', (e) => {
    try {
      const payload = JSON.parse(e.data);
      // Dispatch a lightweight action; other logic can refetch permissions/data
      store.dispatch({ type: 'permissions/invalidated', payload });
    } catch (err) {
      console.error('Failed parsing permissions.invalidate', err);
    }
  });
};

function scheduleReconnect(store) {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    retryDelayMs = Math.min(retryDelayMs * 1.5, maxDelayMs);
    initializeSSE(store);
  }, retryDelayMs);
}

const cleanupSSE = () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
  retryDelayMs = 2000;
};

export const getEventSource = () => eventSource;
