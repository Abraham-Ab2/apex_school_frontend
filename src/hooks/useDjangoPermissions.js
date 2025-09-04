import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './useAuth';
import { accountsAPI } from '../api/accounts.js';

// Cache permissions to prevent multiple API calls
const permissionsCache = {
  data: null,
  timestamp: null,
  ttl: 5 * 60 * 1000 // 5 minutes cache
};

export const useDjangoPermissions = () => {
  const { user, isAuthenticated } = useAuth();
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchingRef = useRef(false);

  const fetchPermissions = useCallback(async (force = false) => {
    if (!isAuthenticated || !user?.id) {
      setPermissions({});
      setLoading(false);
      return;
    }

    // Check cache first
    const now = Date.now();
    if (!force && permissionsCache.data && permissionsCache.timestamp && 
        (now - permissionsCache.timestamp) < permissionsCache.ttl) {
      setPermissions(permissionsCache.data);
      setLoading(false);
      return;
    }

    // Prevent multiple simultaneous requests
    if (fetchingRef.current) {
      return;
    }

    try {
      fetchingRef.current = true;
      setLoading(true);
      
      const response = await accountsAPI.getUserDjangoPermissions();
      const permissionsData = response.data || response;
      
      // Convert array of permissions to an object for easy lookup
      const permissionsMap = {};
      if (permissionsData.all_permissions) {
        permissionsData.all_permissions.forEach(perm => {
          permissionsMap[perm] = true;
        });
      }
      
      // Update cache
      permissionsCache.data = permissionsMap;
      permissionsCache.timestamp = now;
      
      setPermissions(permissionsMap);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch Django permissions:', err);
      setError('Failed to load permissions');
      setPermissions({});
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  // Standalone function to refetch permissions
  const refetchPermissions = async () => {
    await fetchPermissions(true); // Force refresh
  };

  // Check if user has a specific Django permission
  const hasPermission = (permission) => {
    return permissions[permission] === true;
  };

  // Check multiple permissions at once
  const hasAnyPermission = (permissionList) => {
    return permissionList.some(permission => hasPermission(permission));
  };

  // Check if user has all specified permissions
  const hasAllPermissions = (permissionList) => {
    return permissionList.every(permission => hasPermission(permission));
  };

  // Check specific permission dynamically (makes API call)
  const checkPermission = async (permission) => {
    if (!isAuthenticated || !user) {
      return false;
    }

    try {
      const response = await accountsAPI.checkDjangoPermissions([permission]);
      const result = response.data || response;
      return result.permissions && result.permissions[permission] === true;
    } catch (err) {
      console.error('Failed to check permission:', err);
      return false;
    }
  };

  return {
    permissions,
    loading,
    error,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    checkPermission,
    refetch: refetchPermissions
  };
};
