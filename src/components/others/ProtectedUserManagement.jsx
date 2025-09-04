import React from 'react';
import UserManagement from '../../pages/UserManagement.jsx';
import { usePermissions } from '../../hooks/usePermissions.jsx';
import PermissionGuard from '../shared/PermissionGuard';
import MainLayout from '../layout/MainLayout.jsx';

const ProtectedUserManagement = () => {
  return (
    <PermissionGuard 
      permission="view-users"
      fallback={
        <MainLayout title="Access Denied" subtitle="Insufficient permissions">
          <div className="max-w-md mx-auto mt-8">
            <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
              <div className="text-red-600 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                  <path fillRule="evenodd" d="M13 6a1 1 0 100 2h4a1 1 0 100-2h-4zM9 8a1 1 0 000 2h8a1 1 0 100-2H9zM5 10a1 1 0 000 2h12a1 1 0 100-2H5zM1 12a1 1 0 000 2h16a1 1 0 100-2H1z" clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="text-red-800 font-bold text-lg mb-3">User Management Access Denied</h3>
              <p className="text-red-700 mb-4">
                You don't have permission to access the User Management system.
              </p>
              <div className="bg-red-100 rounded-lg p-3 mb-4">
                <p className="text-red-800 text-sm font-medium mb-2">Required Permission:</p>
                <code className="text-red-900 bg-red-200 px-2 py-1 rounded text-xs">view-users</code>
              </div>
              <p className="text-red-600 text-sm">
                Please contact your system administrator to request access.
              </p>
            </div>
          </div>
        </MainLayout>
      }
    >
      <EnhancedUserManagement />
    </PermissionGuard>
  );
};

// Enhanced UserManagement with granular permission checks
const EnhancedUserManagement = () => {
  const { hasPermission } = usePermissions();

  // Permission-aware UserManagement wrapper
  return (
    <div className="user-management-container">
      {/* Show permission status for debugging (remove in production) */}
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-blue-800 font-semibold mb-2">Your User Management Permissions:</h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className={`flex items-center ${hasPermission('view-users') ? 'text-green-600' : 'text-red-600'}`}>
            <i className={`fas ${hasPermission('view-users') ? 'fa-check' : 'fa-times'} mr-2`}></i>
            View Users
          </div>
          <div className={`flex items-center ${hasPermission('add-user') ? 'text-green-600' : 'text-red-600'}`}>
            <i className={`fas ${hasPermission('add-user') ? 'fa-check' : 'fa-times'} mr-2`}></i>
            Add User
          </div>
          <div className={`flex items-center ${hasPermission('edit-user') ? 'text-green-600' : 'text-red-600'}`}>
            <i className={`fas ${hasPermission('edit-user') ? 'fa-check' : 'fa-times'} mr-2`}></i>
            Edit User
          </div>
          <div className={`flex items-center ${hasPermission('delete-user') ? 'text-green-600' : 'text-red-600'}`}>
            <i className={`fas ${hasPermission('delete-user') ? 'fa-check' : 'fa-times'} mr-2`}></i>
            Delete User
          </div>
        </div>
      </div>

      {/* Render UserManagement with permission-aware features */}
      <UserManagementWithPermissions />
    </div>
  );
};

// UserManagement component with permission-aware features
const UserManagementWithPermissions = () => {
  const { hasPermission } = usePermissions();

  // If user can't even view users, show limited access message
  if (!hasPermission('view-users')) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
        <div className="text-yellow-600 mb-3">
          <i className="fas fa-eye-slash text-3xl"></i>
        </div>
        <h3 className="text-yellow-800 font-semibold mb-2">Limited Access</h3>
        <p className="text-yellow-700 text-sm">
          You have access to User Management but not to view the user list. 
          Contact your administrator for the "View Users" permission.
        </p>
      </div>
    );
  }

  // Inject permission-aware props into UserManagement
  const permissionProps = {
    canAddUser: hasPermission('add-user'),
    canEditUser: hasPermission('edit-user'),
    canDeleteUser: hasPermission('delete-user'),
    canViewUsers: hasPermission('view-users')
  };

  return <UserManagement {...permissionProps} />;
};

export default ProtectedUserManagement;
