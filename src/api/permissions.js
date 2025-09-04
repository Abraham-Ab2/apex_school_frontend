import { enhancedAPI } from './index.js';

// Permissions API
export const permissionsAPI = {
  // Get user permissions
  getUserPermissions: async (userId) => {
    const cacheKey = `user_permissions_${userId}`;
  // Updated to canonical template-users aggregate endpoint
  return enhancedAPI.get(`/api/permissions/template-users/${userId}/permissions/`, {
      useCache: true,
      cacheKey
    });
  },
  
  // Get all categories
  getCategories: async () => {
  return enhancedAPI.get('/api/permissions/template-categories/all/', {
      useCache: true,
      cacheKey: 'permission_categories'
    });
  },
  
  // Get all permissions
  getPermissions: async () => {
  return enhancedAPI.get('/api/permissions/template-permissions/all/', {
      useCache: true,
      cacheKey: 'all_permissions'
    });
  },
  
  // Get user permissions summary
  getUserPermissionsSummary: async () => {
    return enhancedAPI.get('/api/permissions/users/permissions-summary/', {
      useCache: true,
      cacheKey: 'users_permissions_summary'
    });
  },
  
  // Get group permissions summary
  getGroupPermissionsSummary: async () => {
    return enhancedAPI.get('/api/permissions/groups/permissions-summary/', {
      useCache: true,
      cacheKey: 'groups_permissions_summary'
    });
  },
  
  // Get permissions statistics
  getPermissionsStats: async () => {
    return enhancedAPI.get('/api/permissions/stats/', {
      useCache: true,
      cacheKey: 'permissions_stats'
    });
  },

  // Get current user's permissions
  getMyPermissions: async () => {
    return enhancedAPI.get('/api/permissions/stats/', {
      useCache: true,
      cacheKey: 'my_permissions'
    });
  },

  // Get all available permissions
  getAllPermissions: async () => {
  return enhancedAPI.get('/api/permissions/template-permissions/all/', {
      useCache: true,
      cacheKey: 'all_available_permissions'
    });
  },

  // Check if user has specific permission
  checkPermission: async (permission) => {
    return enhancedAPI.get(`/api/permissions/check/${permission}/`, {
      useCache: true,
      cacheKey: `check_permission_${permission}`
    });
  },

  // Check multiple permissions at once
  checkPermissions: async (permissions) => {
    const permissionParams = permissions.map(p => `permissions=${encodeURIComponent(p)}`).join('&');
    return enhancedAPI.get(`/api/permissions/check-permissions/?${permissionParams}`, {
      useCache: true,
      cacheKey: `check_permissions_${permissions.join('_')}`
    });
  }
};

export default permissionsAPI;
