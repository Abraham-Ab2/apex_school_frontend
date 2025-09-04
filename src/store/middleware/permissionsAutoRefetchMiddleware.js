// Middleware to automatically refetch permissions after an invalidation event
// Debounces repeated invalidations to avoid flooding the API.
import { fetchUserPermissions } from '../slices/permissionsSlice';

// Track failures for backoff
let consecutiveFailures = 0;

const MIN_REFETCH_INTERVAL_MS = 3000; // minimum gap between refetches
let scheduled = null;

export const permissionsAutoRefetchMiddleware = (store) => (next) => (action) => {
  const result = next(action);
  switch (action.type) {
    case 'permissions/invalidated':
      scheduleRefetch(store);
      break;
    case 'permissions/fetchUserPermissions/fulfilled':
      consecutiveFailures = 0;
      store.dispatch({
        type: 'ui/addNotification',
        payload: {
          type: 'info',
          title: 'Permissions Updated',
          message: 'Your permissions were refreshed.',
        }
      });
      break;
    case 'permissions/fetchUserPermissions/rejected':
      consecutiveFailures += 1;
      store.dispatch({
        type: 'ui/addNotification',
        payload: {
          type: 'error',
          title: 'Permissions Refresh Failed',
          message: 'Will retry automatically.',
        }
      });
      // Schedule another attempt with backoff if still stale
      scheduleRefetch(store, true);
      break;
  }
  return result;
};

function scheduleRefetch(store, isRetry = false) {
  if (scheduled) return; // already scheduled
  const state = store.getState();
  const { auth, permissions } = state;
  if (!auth?.user?.user_id || !auth.token) return;

  const now = Date.now();
  const last = permissions.lastFetchedAt || 0;
  let delay = Math.max(0, MIN_REFETCH_INTERVAL_MS - (now - last));
  if (isRetry) {
    // exponential backoff capped at 60s
    delay = Math.min(delay + Math.pow(2, consecutiveFailures) * 1000, 60000);
  }

  scheduled = setTimeout(() => {
    scheduled = null;
    // Only refetch if still stale
    const st = store.getState();
    if (st.permissions.stale && !st.permissions.loading) {
      store.dispatch(fetchUserPermissions(st.auth.user.user_id));
    }
  }, delay);
}
