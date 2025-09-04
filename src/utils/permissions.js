// Permissions API utility for frontend
import { permissionsAPI } from '../api/permissions.js';

// Re-export the permissionsAPI from the new location for backward compatibility
export { permissionsAPI } from '../api/permissions.js';

// Additional utility functions for permissions
export const permissionUtils = {

  // Check if user has specific permission
  hasPermission: (userPermissions, permissionName) => {
    if (!userPermissions || !Array.isArray(userPermissions)) {
      return false;
    }
    
    return userPermissions.some(permission => 
      permission.component_name === permissionName || 
      permission.url_name === permissionName
    );
  },

  // Check multiple permissions (user needs ALL of them)
  hasAllPermissions: (userPermissions, permissionNames) => {
    return permissionNames.every(permissionName => 
      permissionsAPI.hasPermission(userPermissions, permissionName)
    );
  },

  // Check multiple permissions (user needs ANY of them)
  hasAnyPermission: (userPermissions, permissionNames) => {
    return permissionNames.some(permissionName => 
      permissionUtils.hasPermission(userPermissions, permissionName)
    );
  }
};

// Permission checking hooks and components
export default permissionsAPI;
