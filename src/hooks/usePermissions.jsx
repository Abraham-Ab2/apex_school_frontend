import React, { useState, useEffect, useCallback, useContext, useRef } from 'react';
import { useAuth } from './useAuth';
import { permissionsAPI } from '../api/permissions.js';
import { PermissionsContext } from '../context/PermissionsContextDefinition';

// Cache for permissions to prevent excessive API calls
const permissionsCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Hook to manage permission-based navigation
export const usePermissionNavigation = () => {
  const { user, isAuthenticated } = useAuth();
  const [userPermissions, setUserPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchingRef = useRef(false);
  const lastUserIdRef = useRef(null);

  const fetchPermissions = useCallback(async (force = false) => {
    // Check for user ID (could be either user.id or user.user_id)
    const userId = user?.id || user?.user_id;
    
    if (!isAuthenticated || !user || !userId) {
      console.log('usePermissionNavigation: No authenticated user or user ID found');
      setUserPermissions({});
      setLoading(false);
      return;
    }

    // If user hasn't changed and we're not forcing, skip
    if (!force && lastUserIdRef.current === userId && fetchingRef.current) {
      return;
    }

    // Check cache first
    const cacheKey = `permissions_${userId}`;
    const cached = permissionsCache.get(cacheKey);
    if (!force && cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
      setUserPermissions(cached.data);
      setLoading(false);
      return;
    }

    // Prevent multiple simultaneous requests
    if (fetchingRef.current) {
      return;
    }

    try {
      fetchingRef.current = true;
      lastUserIdRef.current = userId;
      setLoading(true);
      
      console.log('usePermissionNavigation: Fetching permissions for user ID:', userId);
      const permissionsData = await permissionsAPI.getUserPermissions(userId);
      // Handle new rich structure (category -> {icon_class, permissions: []}) with backward compatibility
      let raw = permissionsData.permissions_by_category || {};
      let normalized = {};
      const isRich = Object.values(raw)[0] && typeof Object.values(raw)[0] === 'object' && Array.isArray(Object.values(raw)[0].permissions);
      if (isRich) {
        normalized = raw;
      } else {
        // Legacy: values are arrays of permission objects; derive category icon heuristically
        Object.entries(raw).forEach(([cat, arr]) => {
          const firstIcon = (arr.find(p => p.icon_class && !/fa-?circle$/i.test((p.icon_class.split(/\s+/).pop()||''))) || arr[0] || {}).icon_class || 'fas fa-circle';
          normalized[cat] = { icon_class: firstIcon, permissions: arr };
        });
      }
      const permissions = normalized;
      
      // Cache the result
      permissionsCache.set(cacheKey, {
        data: permissions,
        timestamp: Date.now()
      });
      
      setUserPermissions(permissions);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch user permissions:', err);
      setError('Failed to load permissions');
      setUserPermissions({});
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [user, isAuthenticated]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  // Check if user has a specific permission
  const hasPermission = (urlName) => {
    return Object.values(userPermissions).some(wrapper =>
      (wrapper.permissions || []).some(permission => 
        permission.component_name === urlName || permission.url_name === urlName
      )
    );
  };

  // Get permission by URL name
  const getPermission = (urlName) => {
    for (const wrapper of Object.values(userPermissions)) {
      const permission = (wrapper.permissions || []).find(p => 
        p.component_name === urlName || p.url_name === urlName
      );
      if (permission) return permission;
    }
    return null;
  };

  // Get all permissions for a category
  const getPermissionsByCategory = (categoryName) => {
  return (userPermissions[categoryName]?.permissions) || [];
  };

  // Get navigation items organized by category
  const getNavigationItems = () => {
    const navItems = {};
    
    Object.entries(userPermissions).forEach(([category, wrapper]) => {
      const permissions = wrapper.permissions || [];
      navItems[category] = permissions.map(permission => ({
        id: permission.id,
        label: permission.label,
        url: permission.component_name || permission.url_name,
        icon: permission.icon_class || 'fas fa-circle',
        source: permission.source
      }));
    });

    return navItems;
  };

  // Get comprehensive URL mappings based on current route structure
  const getUrlMappings = () => {
    return {
      // Dashboard routes
      'dashboard': '/dashboard',
      'administrator-dashboard': '/dashboard/administrator',
      'director-dashboard': '/dashboard/director',
      'manager-dashboard': '/dashboard/manager',
      'seller-dashboard': '/dashboard/seller',
      'default-dashboard': '/dashboard/default',
      
      // User Management permissions
      'add-user': '/users/add',
      'generate-user': '/users/generate',
      'edit-user': '/users',
      'delete-user': '/users',
      'view-users': '/users',
      'users': '/users',
      'user-management': '/users',
      'manage-users': '/users',

      // Template Categories
      'template-categories': '/template-categories',
      'add-template-category': '/template-categories/add',
      'edit-template-category': '/template-categories/edit',
      'delete-template-category': '/template-categories',
      'view-template-categories': '/template-categories',

      // Template Permissions
      'template-permissions': '/template-permissions',
      'add-template-permission': '/template-permissions/add',
      'edit-template-permission': '/template-permissions/edit',
      'delete-template-permission': '/template-permissions',
      'view-template-permissions': '/template-permissions',

      // User Template Permissions
      'user-template-permissions': '/users/template-permissions',
      'add-user-template-permission': '/users/:id/template-permissions/add',
      'edit-user-template-permission': '/users/:id/template-permissions/edit',
      'delete-user-template-permission': '/users/:id/template-permissions',
      'view-user-template-permissions': '/users/:id/template-permissions',

      // Group Template Permissions
      'group-template-permissions': '/groups/:id/template-permissions',
      'add-group-template-permission': '/groups/:id/template-permissions/add',
      'edit-group-template-permission': '/groups/:id/template-permissions/edit',
      'delete-group-template-permission': '/groups/:id/template-permissions',
      'view-group-template-permissions': '/groups/:id/template-permissions',

      // Groups Management
      'groups': '/groups',
      'group-management': '/groups',
      'add-group': '/groups/add',
      'edit-group': '/groups/edit',
      'delete-group': '/groups',
      'view-groups': '/groups',

      // Settings
      'settings': '/settings',
      'system-settings': '/settings',
      'user-settings': '/settings/user',
      'company-settings': '/settings/company',
      'permissions-settings': '/settings/permissions',
      
      // Role and permission management
      'role-management': '/roles',
      'permissions': '/permissions',
      'permission-management': '/permissions',
      'assign-permissions': '/permissions/assign',
      'manage-roles': '/roles/manage',
      
      // Administrative functions
      'administration': '/admin',
      'system-admin': '/admin',
      'user-admin': '/admin/users',
      'backup': '/admin/backup',
      'system-logs': '/admin/logs',

      // User / audit activity logs
      'user-logs': '/user-logs',
      'view-user-logs': '/user-logs',
      'view-audit-logs': '/user-logs',
      'view-activity-logs': '/user-logs',

      // Churches
      'churches': '/churches',
      'church-management': '/churches',
      'add-church': '/churches/add',
      'edit-church': '/churches/edit',
      'delete-church': '/churches',
      'view-churches': '/churches',

      // Schools
      'schools': '/schools',
      'school-management': '/schools',
      'add-school': '/schools/add',
      'edit-school': '/schools/edit',
      'delete-school': '/schools',
      'view-schools': '/schools',

      // Academic Years
      'academic-years': '/academic-years',
      'academic-year-management': '/academic-years',
      'add-academic-year': '/academic-years/add',
      'edit-academic-year': '/academic-years/edit',
      'delete-academic-year': '/academic-years',
      'view-academic-years': '/academic-years',

      // Terms
      'terms': '/terms',
      'term-management': '/terms',
      'add-term': '/terms/add',
      'edit-term': '/terms/edit',
      'delete-term': '/terms',
      'view-terms': '/terms',

      // Holidays
      'holidays': '/holidays',
      'holiday-management': '/holidays',
      'add-holiday': '/holidays/add',
      'edit-holiday': '/holidays/edit',
      'delete-holiday': '/holidays',
      'view-holidays': '/holidays',

      // Households
      'households': '/households',
      'household-management': '/households',
      'add-household': '/households/add',
      'edit-household': '/households/edit',
      'delete-household': '/households',
      'view-households': '/households',

      // Education Levels
      'education-levels': '/education-levels',
      'education-level-management': '/education-levels',
      'add-education-level': '/education-levels/add',
      'edit-education-level': '/education-levels/edit',
      'delete-education-level': '/education-levels',
      'view-education-levels': '/education-levels',

    };
  };

  // Navigate to a specific permission
  const navigateToPermission = (urlName, navigate, params = {}) => {
    const permission = getPermission(urlName);
    if (!permission) {
      console.log(`Permission '${urlName}' not found`);
      return false;
    }

    if (!navigate) {
      console.log('Navigate function not provided');
      return false;
    }

    const urlMappings = getUrlMappings();
    const rawTemplate = urlMappings[urlName];

    // Helper: replace :param placeholders
    const substituteParams = (template) => {
      if (!template) return template;
      let out = template;
      // Explicit params passed in call take precedence
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
          out = out.replace(new RegExp(`:${k}\\b`, 'g'), String(v));
        }
      });
      // Fallback for common ':id' using current user id when path contains /users/:id
      const currentProfileId = user?.profile?.id;
      const currentUserId = user?.id || user?.user_id;
      if (/\/users\/:id(\/|$)/.test(out)) {
        const replacement = currentProfileId || currentUserId;
        if (replacement) {
          out = out.replace(/:id\b/g, String(replacement));
        }
      }
      // If still contains any :param, log warning
      if (/:(\w+)/.test(out)) {
        console.warn('navigateToPermission: Unresolved dynamic segments in route', { urlName, template: template, unresolved: out.match(/:(\w+)/g) });
      }
      return out;
    };

    if (rawTemplate) {
      const resolved = substituteParams(rawTemplate);
      console.log(`Navigating from permission '${urlName}' to '${resolved}'`);
      navigate(resolved);
      return true;
    } else {
      // If no explicit mapping exists, create a safe default by
      // preserving hyphens and converting underscores to hyphens
      const fallbackUrl = `/${urlName.replace(/_/g, '-')}`;
      console.log(`No explicit mapping for '${urlName}', using fallback: '${fallbackUrl}'`);
      navigate(fallbackUrl);
      return true;
    }
  };

  // Utility function to check which permissions are mapped and which are not
  const getPermissionMappingStatus = () => {
    const urlMappings = getUrlMappings();
    const allPermissionUrls = new Set();
    
    // Collect all permission URL names from user permissions
    Object.values(userPermissions).forEach(wrapper => {
      (wrapper.permissions || []).forEach(permission => {
        if (permission.component_name) {
          allPermissionUrls.add(permission.component_name);
        }
        if (permission.url_name) {
          allPermissionUrls.add(permission.url_name);
        }
      });
    });
    
    const mapped = [];
    const unmapped = [];
    
    allPermissionUrls.forEach(urlName => {
      if (urlMappings[urlName]) {
        mapped.push({ urlName, route: urlMappings[urlName] });
      } else {
        unmapped.push({ urlName, fallbackRoute: `/${urlName.replace(/[-_]/g, '/')}` });
      }
    });
    
    return { mapped, unmapped, totalPermissions: allPermissionUrls.size };
  };

  return {
    userPermissions,
    loading,
    error,
    hasPermission,
    getPermission,
    getPermissionsByCategory,
    getNavigationItems,
    navigateToPermission,
    getPermissionMappingStatus, // New utility function
    // Refresh permissions
    refreshPermissions: fetchPermissions
  };
};

// Hook to access permissions context
export const usePermissions = () => {
  const context = useContext(PermissionsContext);
  if (!context) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }
  return context;
};

// Higher-Order Component for permission-based rendering
export const withPermissions = (WrappedComponent, requiredPermissions, options = {}) => {
  const { 
    fallback = null,
    requireAll = true, // true = needs ALL permissions, false = needs ANY permission
    showLoading = true
  } = options;
  
  return function PermissionWrappedComponent(props) {
    const { hasPermission, hasAllPermissions, hasSomePermissions, loading } = usePermissions();
    
    // Show loading state while permissions are being fetched
    if (loading && showLoading) {
      return (
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Loading permissions...</span>
        </div>
      );
    }
    
    // Check permissions
    let hasAccess = false;
    
    if (typeof requiredPermissions === 'string') {
      hasAccess = hasPermission(requiredPermissions);
    } else if (Array.isArray(requiredPermissions)) {
      hasAccess = requireAll 
        ? hasAllPermissions(requiredPermissions)
        : hasSomePermissions(requiredPermissions);
    }
    
    if (!hasAccess) {
      return fallback || (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <div className="text-red-600 mb-2">
            <i className="fas fa-lock text-2xl"></i>
          </div>
          <h3 className="text-red-800 font-semibold mb-1">Access Denied</h3>
          <p className="text-red-600 text-sm">
            You don't have permission to access this feature.
          </p>
        </div>
      );
    }
    
    // User has required permissions, render the component
    return <WrappedComponent {...props} />;
  };
};

// Provide a default export for compatibility with import default patterns.
// Default = navigation + permission utilities (primary hook)
export default usePermissionNavigation;
