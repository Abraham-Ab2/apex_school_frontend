import React, { useState, useEffect, useCallback } from 'react';
import { PERMISSIONS_INVALIDATE_EVENT } from '../utils/permissionsEvents.js';
import { useAuth } from '../hooks/useAuth.js';
import { PermissionsContext } from './PermissionsContextDefinition.js';
import { permissionsAPI } from '../api/permissions.js';

// Permissions Provider Component
export const PermissionsProvider = ({ children }) => {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, isAuthenticated } = useAuth();

  // Fetch user permissions
  const fetchPermissions = useCallback(async () => {
    if (!isAuthenticated || !user) {
      // No logged in user — clear and mark not loading so UI can proceed
      setPermissions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const resp = await permissionsAPI.getUserPermissions(user.user_id);
      // API (new rich structure) returns:
      // permissions_by_category: {
      //   "Category Label": { icon_class: str, permissions: [ { id, url_name, component_name, ... } ] }, ... }
      // Legacy structure (older) was: { "Category Label": [ {..perm..}, ... ] }
      const categorized = resp?.permissions_by_category || {};
      let flatList = [];
      if (Array.isArray(categorized)) {
        // Extremely defensive: already a flat array
        flatList = categorized;
      } else {
        for (const value of Object.values(categorized)) {
          if (value && Array.isArray(value.permissions)) {
            flatList.push(...value.permissions);
          } else if (Array.isArray(value)) { // legacy shape
            flatList.push(...value);
          }
        }
      }
      setPermissions(flatList);
    } catch (err) {
      console.error('Failed to fetch permissions', err);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  }, [user, isAuthenticated]);

  // Initial fetch on mount / user change
  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  // Listen for global invalidate events to refetch immediately (e.g., after group/user permission changes)
  useEffect(() => {
    const handler = () => fetchPermissions();
    window.addEventListener(PERMISSIONS_INVALIDATE_EVENT, handler);
    return () => window.removeEventListener(PERMISSIONS_INVALIDATE_EVENT, handler);
  }, [fetchPermissions]);

  // WebSocket code removed: now handled by SSE or other mechanism.

  // Permission checking functions
  const hasPermission = (permissionName) => {
    if (!permissions || !Array.isArray(permissions)) {
      return false;
    }
    
    return permissions.some(permission => 
      permission.component_name === permissionName || 
      permission.url_name === permissionName
    );
  };

  const hasAllPermissions = (permissionNames) => {
    if (!permissionNames || !Array.isArray(permissionNames)) {
      return false;
    }
    return permissionNames.every(permissionName => hasPermission(permissionName));
  };

  const hasAnyPermission = (permissionNames) => {
    if (!permissionNames || !Array.isArray(permissionNames)) {
      return false;
    }
    return permissionNames.some(permissionName => hasPermission(permissionName));
  };

  const refreshPermissions = () => {
    fetchPermissions();
  };

  const value = {
    permissions,
    loading,
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
    refreshPermissions
  };

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
};
