import React from 'react';
import { useDjangoPermissions } from '../../hooks/useDjangoPermissions';
import MainLayout from '../layout/MainLayout.jsx';

const DjangoPermissionGuard = ({ 
  permission, 
  permissions = [], 
  requireAll = false,
  children, 
  fallback 
}) => {
  const { hasPermission, hasAllPermissions, hasAnyPermission, loading, error } = useDjangoPermissions();

  // Show loading state
  if (loading) {
    return (
      <MainLayout title="Loading..." subtitle="Checking permissions">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <svg className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-gray-600 dark:text-gray-400">Checking permissions...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Show error state
  if (error) {
    return (
      <MainLayout title="Permission Error" subtitle="Unable to verify permissions">
        <div className="max-w-md mx-auto mt-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <div className="text-red-600 mb-3">
              <svg className="w-12 h-12 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <h3 className="text-red-800 font-semibold mb-2">Permission Check Failed</h3>
            <p className="text-red-700 text-sm mb-3">
              Unable to verify your permissions at this time.
            </p>
            <p className="text-red-600 text-xs">
              Please try refreshing the page or contact your administrator.
            </p>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Check permissions
  let hasAccess = false;

  if (permission) {
    // Single permission check
    hasAccess = hasPermission(permission);
  } else if (permissions.length > 0) {
    // Multiple permissions check
    hasAccess = requireAll ? hasAllPermissions(permissions) : hasAnyPermission(permissions);
  }

  // If user has access, render children
  if (hasAccess) {
    return children;
  }

  // If fallback is provided, render it
  if (fallback) {
    return fallback;
  }

  // Default access denied UI
  return (
    <MainLayout title="Access Denied" subtitle="Insufficient permissions">
      <div className="max-w-md mx-auto mt-8">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <div className="text-yellow-600 mb-3">
            <svg className="w-12 h-12 mx-auto" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-yellow-800 font-semibold mb-2">Permission Required</h3>
          <p className="text-yellow-700 text-sm mb-3">
            You need the appropriate Django permission to access this page.
          </p>
          <p className="text-yellow-600 text-xs">
            Contact your administrator to request the required permissions.
          </p>
        </div>
      </div>
    </MainLayout>
  );
};

export default DjangoPermissionGuard;
