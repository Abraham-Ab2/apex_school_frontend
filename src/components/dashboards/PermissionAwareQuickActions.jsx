import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissionNavigation } from '../../hooks/usePermissions';

/**
 * PermissionAwareQuickActions - A component that demonstrates how to use
 * the enhanced permission navigation system for creating action buttons
 * that respect user permissions and navigate appropriately.
 */
const PermissionAwareQuickActions = () => {
  const navigate = useNavigate();
  const { 
    hasPermission, 
    navigateToPermission, 
    getPermissionsByCategory 
  } = usePermissionNavigation();

  // Define action items with their permission requirements
  const actionItems = [
    {
      id: 'add-user',
      permission: 'add-user',
      label: 'Add New User',
      description: 'Create a new user account',
      icon: 'fas fa-user-plus',
      color: 'blue',
      category: 'User Management'
    },
    {
      id: 'view-users',
      permission: 'view-users',
      label: 'View Users',
      description: 'Manage existing users',
      icon: 'fas fa-users',
      color: 'green',
      category: 'User Management'
    },
    {
      id: 'add-product',
      permission: 'add-product',
      label: 'Add Product',
      description: 'Add new inventory item',
      icon: 'fas fa-box',
      color: 'purple',
      category: 'Product Management'
    },
    {
      id: 'view-products',
      permission: 'view-products',
      label: 'View Products',
      description: 'Browse product catalog',
      icon: 'fas fa-boxes',
      color: 'indigo',
      category: 'Product Management'
    },
    {
      id: 'sales',
      permission: 'sales',
      label: 'Sales',
      description: 'Process sales transactions',
      icon: 'fas fa-cash-register',
      color: 'green',
      category: 'Sales'
    },
    {
      id: 'reports',
      permission: 'reports',
      label: 'Reports',
      description: 'View business reports',
      icon: 'fas fa-chart-line',
      color: 'yellow',
      category: 'Reports'
    },
    {
      id: 'settings',
      permission: 'settings',
      label: 'Settings',
      description: 'System configuration',
      icon: 'fas fa-cog',
      color: 'gray',
      category: 'Administration'
    }
  ];

  // Filter actions based on user permissions
  const availableActions = actionItems.filter(action => 
    hasPermission(action.permission)
  );

  // Handle action click
  const handleActionClick = (action) => {
    const success = navigateToPermission(action.permission, navigate);
    if (!success) {
      console.log(`Could not navigate to ${action.permission}`);
    }
  };

  // Color mapping for action buttons
  const colorClasses = {
    blue: 'bg-blue-600 hover:bg-blue-700 text-white',
    green: 'bg-green-600 hover:bg-green-700 text-white',
    purple: 'bg-purple-600 hover:bg-purple-700 text-white',
    indigo: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    yellow: 'bg-yellow-600 hover:bg-yellow-700 text-white',
    gray: 'bg-gray-600 hover:bg-gray-700 text-white'
  };

  if (availableActions.length === 0) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
        <i className="fas fa-info-circle text-yellow-600 text-2xl mb-2"></i>
        <h3 className="text-yellow-800 font-semibold mb-1">No Actions Available</h3>
        <p className="text-yellow-700 text-sm">
          You don't have permissions for any quick actions. Contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Quick Actions</h2>
        <span className="text-sm text-gray-500">
          {availableActions.length} action{availableActions.length !== 1 ? 's' : ''} available
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {availableActions.map((action) => (
          <button
            key={action.id}
            onClick={() => handleActionClick(action)}
            className={`
              ${colorClasses[action.color] || colorClasses.gray}
              rounded-lg p-4 text-left transition-all duration-200 
              transform hover:scale-105 hover:shadow-md
              focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
            `}
          >
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <i className={`${action.icon} text-xl`}></i>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm mb-1 truncate">
                  {action.label}
                </h3>
                <p className="text-xs opacity-90 line-clamp-2">
                  {action.description}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>

  {/* Debug Info (only show in development) */}
  {import.meta.env.DEV && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <details className="text-xs text-gray-600">
            <summary className="cursor-pointer hover:text-gray-900">
              Debug: Permission Info (Development Only)
            </summary>
            <div className="mt-2 space-y-2">
              <div>
                <strong>Total actions defined:</strong> {actionItems.length}
              </div>
              <div>
                <strong>Available actions:</strong> {availableActions.length}
              </div>
              <div>
                <strong>User permissions by category:</strong>
                <pre className="mt-1 bg-gray-100 p-2 rounded text-xs overflow-auto">
                  {JSON.stringify(getPermissionsByCategory('User Management'), null, 2)}
                </pre>
              </div>
            </div>
          </details>
        </div>
      )}
    </div>
  );
};

export default PermissionAwareQuickActions;
