// Simple event-based permissions invalidation so sidebars refresh immediately
// Usage: invalidatePermissions(); any listener (PermissionsProvider) will refetch.

export const PERMISSIONS_INVALIDATE_EVENT = 'permissions:invalidate';

export function invalidatePermissions(detail = null) {
  try {
    const evt = new CustomEvent(PERMISSIONS_INVALIDATE_EVENT, { detail });
    window.dispatchEvent(evt);
  } catch (e) {
    console.warn('Failed to dispatch permissions invalidate event', e);
  }
}
