import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { usePWA } from '../../context/PWAContext';
import { usePermissionNavigation } from '../../hooks/usePermissions.jsx';
import { ReactIcon } from '../../utils/iconMapping.jsx';
import { FaChevronDown, FaChevronUp, FaTachometerAlt } from 'react-icons/fa';
import { getUserDashboardPath } from '../../utils/dashboardUtils';
import { fixInsecureAssetUrl } from '../../utils/url.js';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const { isOnline, pendingOperations } = usePWA();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedCategories, setExpandedCategories] = useState({});
  const { 
    userPermissions, 
    loading, 
    error, 
    navigateToPermission,
    refreshPermissions
  } = usePermissionNavigation();

  // Helper function to check if a path is active
  const isActiveRoute = useCallback((targetPath) => {
    if (!targetPath) return false;
    
    const currentPath = location.pathname;
    
    // Handle exact matches first (highest priority)
    if (targetPath === currentPath) {
      return true;
    }
    
    // Handle dashboard routes - these can be hierarchical
    if (targetPath.includes('/dashboard')) {
      return currentPath.startsWith('/dashboard');
    }
    
    // Handle specific route patterns that should NOT be considered hierarchical
    // This prevents /users from being active when on /users/add
    const nonHierarchicalRoutes = [
      { parent: '/users', children: ['/users/add', '/users/edit'] },
      { parent: '/products', children: ['/products/add', '/products/edit'] },
      { parent: '/customers', children: ['/customers/add', '/customers/edit'] },
      { parent: '/orders', children: ['/orders/add', '/orders/edit'] },
      { parent: '/sales', children: ['/sales/add', '/sales/edit'] },
      { parent: '/inventory', children: ['/inventory/add', '/inventory/edit'] },
      // Academic core
      { parent: '/academic-years', children: ['/academic-years/add', '/academic-years/edit'] },
      { parent: '/terms', children: ['/terms/add', '/terms/edit'] },
      { parent: '/holidays', children: ['/holidays/add', '/holidays/edit'] },
    ];
    
    // Check if current path is a child route that should not activate its parent
    for (const route of nonHierarchicalRoutes) {
      if (targetPath === route.parent) {
        // If we're targeting the parent route, check if current path is a child
        const isOnChildRoute = route.children.some(child => 
          currentPath === child || currentPath.startsWith(child + '/')
        );
        if (isOnChildRoute) {
          return false; // Don't activate parent when on child route
        }
      }
    }
    
    // Handle truly hierarchical routes (like settings with subsections)
    const hierarchicalRoutes = ['/settings', '/admin', '/reports'];
    if (hierarchicalRoutes.some(route => targetPath.startsWith(route))) {
      return currentPath.startsWith(targetPath) && targetPath !== '/';
    }
    
    // Default: no activation for unmatched routes
    return false;
  }, [location.pathname]);

  // Helper function to get permission route
  const getPermissionRoute = useCallback((permission) => {
  const urlMappings = {
      // Dashboard routes (hierarchical)
      'dashboard': '/dashboard',
      'administrator-dashboard': '/dashboard/administrator',
      'director-dashboard': '/dashboard/director',
      'manager-dashboard': '/dashboard/manager',
      'seller-dashboard': '/dashboard/seller',
      'default-dashboard': '/dashboard/default',
      
      // User Management permissions (exact matches)
      'add-user': '/users/add',
      'generate-user': '/users/generate',
      'edit-user': '/users/edit',
      'delete-user': '/users', // This could be on the main users page
      'view-users': '/users',
      'users': '/users',
      'user-management': '/users',
      'manage-users': '/users',

      // Template Categories (exact matches)
      'template-categories': '/template-categories',
      'add-template-category': '/template-categories/add',
      'edit-template-category': '/template-categories/edit',
      'delete-template-category': '/template-categories',
      'view-template-categories': '/template-categories',

      // Template Permissions (exact matches)
      'template-permissions': '/template-permissions',
      'add-template-permission': '/template-permissions/add',
      'edit-template-permission': '/template-permissions/edit',
      'delete-template-permission': '/template-permissions',
      'view-template-permissions': '/template-permissions',

      // User Template Permissions (exact matches)
      'user-template-permissions': '/users/template-permissions',
      'add-user-template-permission': '/users/:id/template-permissions/add',
      'edit-user-template-permission': '/users/:id/template-permissions/edit',
      'delete-user-template-permission': '/users/:id/template-permissions',
      'view-user-template-permissions': '/users/:id/template-permissions',

      // Group Template Permissions (exact matches)
      'group-template-permissions': '/groups/:id/template-permissions',
      'add-group-template-permission': '/groups/:id/template-permissions/add',
      'edit-group-template-permission': '/groups/:id/template-permissions/edit',
      'delete-group-template-permission': '/groups/:id/template-permissions',
      'view-group-template-permissions': '/groups/:id/template-permissions',

      
      // Settings (hierarchical)
      'settings': '/settings',
      'system-settings': '/settings',
      'user-settings': '/settings/user',
      'company-settings': '/settings/company',
      'permissions-settings': '/settings/permissions',


      // Audit / User activity logs
      'user-logs': '/user-logs',
      'audit-logs': '/user-logs',
      'activity-logs': '/user-logs',
      
      // Role and permission management (exact matches)
      'roles': '/roles',
      'role-management': '/roles',
      'groups': '/groups',
      'group-management': '/groups',
      'add-group': '/groups/add',
      'edit-group': '/groups/edit',
      'delete-group': '/groups',
      'view-groups': '/groups',
      'permissions': '/permissions',
      'permission-management': '/permissions',
      'assign-permissions': '/permissions/assign',
      'manage-roles': '/roles/manage',

      // User activity / audit logs dynamic permission keys (examples)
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
  'view-holidays': '/holidays'
    };
    
    const permissionKey = permission.component_name || permission.url_name;
    return urlMappings[permissionKey] || null;
  }, []);

  // Auto-expand categories with active routes
  useEffect(() => {
    const updatedExpanded = {};
    
    Object.entries(userPermissions).forEach(([category, value]) => {
      const permissionsArray = Array.isArray(value) ? value : (value?.permissions || []);
      const hasActivePermission = permissionsArray.some(permission => 
        isActiveRoute(getPermissionRoute(permission))
      );
      if (hasActivePermission && permissionsArray.length > 1) {
        updatedExpanded[category] = true;
      }
    });
    
    setExpandedCategories(prev => ({
      ...prev,
      ...updatedExpanded
    }));
  }, [location.pathname, userPermissions, isActiveRoute, getPermissionRoute]);

  // Toggle category dropdown
  const toggleCategory = (category) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  // Navigation handler
  const handleNavigation = (permission) => {
    const permissionKey = permission.component_name || permission.url_name;
    const success = navigateToPermission(permissionKey, navigate);
    if (!success) {
      // Fallback navigation for unmapped URLs
      const permissionRoute = getPermissionRoute(permission);
      if (permissionRoute) {
        navigate(permissionRoute);
      } else {
        console.log('No route mapping for permission:', permissionKey);
      }
    }
    
    // Close sidebar on mobile after navigation
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  // Dashboard navigation handler
  const handleDashboardNavigation = () => {
    const dashboardPath = getUserDashboardPath(user);
    navigate(dashboardPath);
    
    // Close sidebar on mobile after navigation
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  // Reusable styling tokens (kept inside component to leverage theme classes)
  const baseItemClasses = 'w-full flex items-center px-2.5 2xs:px-3 py-2 sm:py-2.5 text-[13px] 2xs:text-sm font-medium rounded-lg transition-all duration-200 group border focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400/60';
  const activeItemClasses = 'bg-primary-500/90 hover:bg-primary-500/95 dark:bg-primary-600 dark:hover:bg-primary-500 text-white border-primary-300/40 shadow ring-1 ring-accent-300/40 focus-visible:ring-accent-400/70';
  const inactiveItemClasses = 'text-white/85 dark:text-primary-200 border-transparent bg-gradient-to-r from-primary-500/18 via-primary-500/12 to-accent-500/15 dark:from-primary-700/30 dark:via-primary-700/22 dark:to-accent-500/20 hover:from-primary-500/26 hover:via-primary-500/20 hover:to-accent-500/24 dark:hover:from-primary-700/40 dark:hover:via-primary-700/32 dark:hover:to-accent-500/30 hover:text-white dark:hover:text-primary-50 backdrop-blur-sm';
  const baseSubItemClasses = 'w-full flex items-center px-3 py-2 text-[12px] sm:text-xs font-medium rounded-lg transition-all duration-200 group border focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400/50';
  const activeSubItemClasses = 'bg-primary-500/85 hover:bg-primary-500/90 dark:bg-primary-600/95 dark:hover:bg-primary-600 text-white border-primary-300/40 shadow ring-1 ring-accent-300/40 focus-visible:ring-accent-400/70';
  const inactiveSubItemClasses = 'text-white/70 dark:text-primary-300 border-transparent bg-gradient-to-r from-primary-500/12 via-primary-500/8 to-accent-500/14 dark:from-primary-700/22 dark:via-primary-700/18 dark:to-accent-500/22 hover:from-primary-500/20 hover:via-primary-500/15 hover:to-accent-500/22 dark:hover:from-primary-700/32 dark:hover:via-primary-700/26 dark:hover:to-accent-500/30 hover:text-white dark:hover:text-primary-50';

  const renderCountBadge = (count) => (
    <span className="ml-2 inline-flex items-center justify-center rounded-full bg-primary-500/25 dark:bg-primary-600/30 text-[10px] px-2 py-0.5 font-semibold tracking-wide text-blue-100 dark:text-primary-200">
      {count}
    </span>
  );

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full w-72 xs:w-80 lg:w-72 bg-gradient-to-b from-primary-600 via-primary-600/95 to-primary-700 dark:from-primary-800 dark:via-primary-800/95 dark:to-primary-900 shadow-2xl border-r border-primary-700/40 dark:border-primary-900/40 backdrop-blur-md transform transition-transform duration-300 ease-in-out z-50 flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} 
        lg:relative lg:translate-x-0 lg:shadow-none lg:z-auto
      `}>

        {/* Header (now shows current user info) */}
  <div className="relative flex items-center px-3 2xs:px-4 h-14 2xs:h-16 border-b border-primary-700/40 dark:border-primary-900/40 min-w-0">
          {/* Profile / user info - flex-1 so close button always visible on small screens */}
          <button
            onClick={() => navigate('/users/detail/' + (user?.profile?.id || user?.profile_id || ''))}
      className="flex items-center gap-2.5 sm:gap-3 group flex-1 min-w-0 pr-10 text-left bg-transparent dark:bg-transparent hover:bg-transparent"
            title="View my profile"
          >
  <div className="h-9 w-9 2xs:h-10 2xs:w-10 sm:h-12 sm:w-12 rounded-full bg-primary-500/20 dark:bg-primary-500/20 flex items-center justify-center overflow-hidden ring-2 ring-primary-300/40 group-hover:ring-accent-400/60 transition-all flex-shrink-0">
              {user?.profile?.profile_pic ? (
                <img
                  src={fixInsecureAssetUrl(user.profile.profile_pic)}
                  alt={`${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.username || 'User'}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    const initials = (user?.first_name?.[0] || user?.username?.[0] || 'U').toUpperCase();
                    e.target.outerHTML = `<span class='text-base font-semibold text-primary-700 dark:text-primary-200'>${initials}</span>`;
                  }}
                />
              ) : (
                <span className="text-base font-semibold text-primary-700 dark:text-primary-200">
                  {(user?.first_name?.[0] || user?.username?.[0] || 'U').toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-white/95 dark:text-neutral-100 truncate group-hover:text-accent-300 dark:group-hover:text-accent-300 transition-colors">
                {user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username : 'User'}
              </div>
              <div className="text-xs text-blue-200/80 dark:text-primary-300/70 truncate">{user?.email || ''}</div>
            </div>
          </button>

          {/* Close button for mobile - absolutely positioned to prevent layout push */}
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0 absolute top-2 right-2 focus:outline-none focus:ring-2 focus:ring-accent-400/60"
            aria-label="Close sidebar"
          >
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation Menu */}
    <div className="flex-1 overflow-y-auto p-3 2xs:p-4 pb-0 min-w-0">
          {/* Default Dashboard Button - Always Available */}
      <div className="mb-5">
            <button
              onClick={handleDashboardNavigation}
    className={`${baseItemClasses} ${isActiveRoute('/dashboard') ? activeItemClasses : inactiveItemClasses}`}
              title="Go to Dashboard"
        aria-current={isActiveRoute('/dashboard') ? 'page' : undefined}
            >
      <FaTachometerAlt className={`w-4 h-4 text-center mr-3 transition-colors ${
                isActiveRoute('/dashboard')
                  ? 'text-white'
                  : 'text-blue-200 group-hover:text-white'
              }`} />
              <span className="flex-1 text-left font-semibold">Dashboard</span>
            </button>
          </div>


          {/* Permission-based Navigation */}
          {/* Quick Access: force Schools visible for staff/admins even if permissions not yet configured */}
          {user?.is_superuser || user?.is_staff ? (
            <div className="mb-3">
              <button
                onClick={() => navigate('/schools')}
                className={`${baseItemClasses} ${isActiveRoute('/schools') ? activeItemClasses : inactiveItemClasses}`}
                title="Manage Schools"
                aria-current={isActiveRoute('/schools') ? 'page' : undefined}
              >
                <ReactIcon 
                  className={'fas fa-school'}
                  iconClassName={`w-4 h-4 text-center mr-3 transition-colors ${
                    isActiveRoute('/schools') ? 'text-white' : 'text-blue-200 group-hover:text-white'
                  }`}
                />
                <span className="flex-1 text-left font-semibold">Schools</span>
              </button>
            </div>
          ) : null}

          {/* Permission-based Navigation */}
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              <span className="ml-2 text-sm text-primary-600 dark:text-neutral-400">Loading permissions...</span>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <div className="text-red-500 text-sm">{error}</div>
              <button 
                onClick={() => window.location.reload()}
                className="mt-2 text-xs text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300"
              >
                Retry
              </button>
              {/* Debug: Manual refresh for testing */}
              <div className="mt-2">
                <button 
                  onClick={() => {
                    console.log('Manual permission refresh triggered');
                    refreshPermissions();
                  }}
                  className="text-xs text-white hover:text-yellow-300 dark:text-gray-400 dark:hover:text-gray-300"
                >
                  Refresh Permissions
                </button>
              </div>
            </div>
          ) : Object.keys(userPermissions).length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-500 dark:text-gray-400 text-sm mb-2">
                No permissions assigned
              </div>
              {/* Manual refresh option */}
              <button 
                onClick={() => {
                  console.log('Manual permission refresh triggered');
                  refreshPermissions();
                }}
                className="text-xs text-white hover:text-yellow-300 dark:text-gray-400 dark:hover:text-gray-300"
              >
                Refresh Permissions
              </button>
            </div>
          ) : (
            <nav className="space-y-2">
              {/* Permission-based Navigation */}
              {Object.entries(userPermissions).map(([category, wrapper]) => {
                const permissions = wrapper.permissions || [];
                const categoryIcon = wrapper.icon_class;
                const hasMultiplePermissions = permissions.length > 1;
                const isExpanded = expandedCategories[category];
                
                if (!hasMultiplePermissions) {
                  // Single permission: display permission directly
                  const permission = permissions[0];
                  const permissionRoute = getPermissionRoute(permission);
                  const isActive = isActiveRoute(permissionRoute);
                  
                  return (
                    <button
                      key={`${category}-${permission.id}`}
                      onClick={() => handleNavigation(permission)}
                      className={`${baseItemClasses} ${isActive ? activeItemClasses : inactiveItemClasses}`}
                      title={permission.label}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <ReactIcon 
                        className={permission.icon_class || categoryIcon || 'fas fa-circle'}
                        iconClassName={`w-4 h-4 text-center mr-3 transition-colors ${
                          isActive
                            ? 'text-white'
                            : 'text-blue-200 group-hover:text-white'
                        }`}
                      />
                      <span className="flex-1 text-left">{permission.label}</span>
                    </button>
                  );
                } else {
                  // Multiple permissions: display category with dropdown
                  const hasActivePermission = permissions.some(permission => 
                    isActiveRoute(getPermissionRoute(permission))
                  );
                  
                  return (
                    <div key={category} className="space-y-1">
                      {/* Category Button with Dropdown Toggle */}
                      <button
                        onClick={() => toggleCategory(category)}
                        className={`${baseItemClasses} ${hasActivePermission ? activeItemClasses : inactiveItemClasses}`}
                        aria-expanded={isExpanded}
                        title={`${category} (${permissions.length} permissions)`}
                      >
                        <ReactIcon
                          className={categoryIcon || 'fas fa-circle'}
                          iconClassName={`w-4 h-4 text-center mr-3 transition-colors ${
                            hasActivePermission ? 'text-white' : 'text-blue-200 group-hover:text-white'
                          }`}
                        />
                        <span className="flex-1 text-left">{category}</span>
                        {renderCountBadge(permissions.length)}
                        {isExpanded ? (
                          <FaChevronUp className={`w-3 h-3 transition-colors ${
                            hasActivePermission
                              ? 'text-white'
                              : 'text-blue-300 group-hover:text-white'
                          }`} />
                        ) : (
                          <FaChevronDown className={`w-3 h-3 transition-colors ${
                            hasActivePermission
                              ? 'text-white'
                              : 'text-blue-300 group-hover:text-white'
                          }`} />
                        )}
                      </button>
                      
                      {/* Dropdown Content */}
                      {isExpanded && (
                        <div className="ml-5 sm:ml-6 space-y-1">
                          {permissions.map((permission) => {
                            const permissionRoute = getPermissionRoute(permission);
                            const isActive = isActiveRoute(permissionRoute);
                            // Render each permission as a clickable sub-item button
                            return (
                              <button
                                key={permission.id || permission.url_name || permission.component_name}
                                onClick={() => handleNavigation(permission)}
                                className={`${baseSubItemClasses} ${isActive ? activeSubItemClasses : inactiveSubItemClasses}`}
                                title={permission.label}
                                aria-current={isActive ? 'page' : undefined}
                             >
                                <ReactIcon
                                  className={permission.icon_class || 'fas fa-circle'}
                                  iconClassName={`w-3.5 h-3.5 text-center mr-2.5 transition-colors ${
                                    isActive ? 'text-white' : 'text-blue-200 group-hover:text-white'
                                  }`}
                                />
                                <span className="flex-1 text-left">{permission.label}</span>
                              </button>
                            );
                            
                            return (
                              <button
                                key={permission.id}
                                onClick={() => handleNavigation(permission)}
                                className={`${baseSubItemClasses} ${isActive ? activeSubItemClasses : inactiveSubItemClasses}`}
                                title={permission.label}
                                aria-current={isActive ? 'page' : undefined}
                              >
                                <ReactIcon 
                                  className={permission.icon_class || 'fas fa-circle'}
                                  iconClassName={`w-3 h-3 text-center mr-3 transition-colors ${
                                    isActive
                                      ? 'text-white'
                                      : 'text-blue-200 group-hover:text-white'
                                  }`}
                                />
                                <span className="flex-1 text-left">{permission.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }
              })}
            </nav>
          )}
        </div>

        {/* Fixed Bottom Section */}
        <div className="mt-auto">
          {/* Footer */}
          <div className="p-3 2xs:p-4 border-t border-primary-700/40 dark:border-primary-900/40 bg-white/20 dark:bg-primary-900/50 backdrop-blur-md rounded-t-lg shadow-inner">
            <div className="flex items-center justify-between text-[10px] xs:text-xs text-blue-200/70 dark:text-primary-300/60">
              <span>© 2025 Apex School</span>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full shadow-inner ${
                  isOnline 
                    ? pendingOperations > 0 
                      ? 'bg-accent-400 animate-pulse' 
                      : 'bg-primary-300'
                    : 'bg-red-500'
                }`}></div>
                <span className="font-medium tracking-wide">
                  {isOnline 
                    ? pendingOperations > 0 
                      ? `Sync ${pendingOperations}` 
                      : 'Online'
                    : 'Offline'
                  }
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
