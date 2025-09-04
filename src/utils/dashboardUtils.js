/**
 * Utility functions for dashboard routing and role management
 */

/**
 * Determine user role from profile data
 * @param {Object} user - User object from AuthContext
 * @returns {string} - Standardized role name
 */
export const getUserRole = (user) => {
  console.log('getUserRole - Input user object:', user);
  
  if (!user) {
    console.log('getUserRole - No user found, returning default');
    return 'default';
  }

  // Check if profile exists and has role
  if (user.profile && user.profile.role) {
    const roleData = user.profile.role;
    let roleString = '';
    
    if (typeof roleData === 'string') {
      roleString = roleData.toLowerCase();
    } else if (typeof roleData === 'object' && roleData !== null) {
      roleString = (roleData.role || roleData.name || roleData.title || '').toString().toLowerCase();
    } else {
      roleString = roleData.toString().toLowerCase();
    }
    
    console.log('getUserRole - Found role in profile:', roleString);
    
    // Map role variations
    switch (roleString) {
      case 'administrator':
      case 'admin':
        return 'administrator';
      case 'director':
        return 'director';
      case 'manager':
        return 'manager';
      case 'seller':
      case 'cashier':
      case 'sales':
        return 'seller';
      case 'project officer':
      case 'project_officer':
      case 'project-officer':
      case 'projectofficer':
        return 'project officer';
      default:
        return 'default';
    }
  }

  // Fallback: Check if role is directly on user object
  if (user.role) {
    const roleData = user.role;
    let roleString = '';
    
    if (typeof roleData === 'string') {
      roleString = roleData.toLowerCase();
    } else if (typeof roleData === 'object' && roleData !== null) {
      roleString = (roleData.role || roleData.name || roleData.title || '').toString().toLowerCase();
    } else {
      roleString = roleData.toString().toLowerCase();
    }
    
    console.log('getUserRole - Found role on user object:', roleString);
    
    // Map role variations
    switch (roleString) {
      case 'administrator':
      case 'admin':
        return 'administrator';
      case 'director':
        return 'director';
      case 'manager':
        return 'manager';
      case 'seller':
      case 'cashier':
      case 'sales':
        return 'seller';
      case 'project officer':
      case 'project_officer':
      case 'project-officer':
      case 'projectofficer':
        return 'project officer';
      default:
        return 'default';
    }
  }
  
  console.log('getUserRole - No profile or role found, returning default');
  return 'default';
};

/**
 * Get the dashboard path for a given role
 * @param {string} role - User role
 * @returns {string} - Dashboard path
 */
export const getDashboardPath = (role) => {
  switch (role) {
    case 'administrator':
      return '/dashboard/administrator';
    case 'director':
      return '/dashboard/director';
    case 'manager':
      return '/dashboard/manager';
    case 'seller':
      return '/dashboard/seller';
    case 'project officer':
      return '/dashboard/project-officer';
    default:
      return '/dashboard/default';
  }
};

/**
 * Get the dashboard path for a user
 * @param {Object} user - User object from AuthContext
 * @returns {string} - Dashboard path for the user
 */
export const getUserDashboardPath = (user) => {
  const role = getUserRole(user);
  return getDashboardPath(role);
};

/**
 * Get dashboard title for a role
 * @param {string} role - User role
 * @returns {string} - Dashboard title
 */
export const getDashboardTitle = (role) => {
  switch (role) {
    case 'administrator':
      return 'Administrator Dashboard';
    case 'director':
      return 'Director Dashboard';
    case 'manager':
      return 'Manager Dashboard';
    case 'seller':
      return 'Seller Dashboard';
    case 'project officer':
      return 'Project Officer Dashboard';
    default:
      return 'Dashboard';
  }
};
