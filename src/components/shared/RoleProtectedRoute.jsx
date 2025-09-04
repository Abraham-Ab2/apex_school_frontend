import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getUserRole, getDashboardPath } from '../../utils/dashboardUtils';

/**
 * RoleProtectedRoute - Ensures users can only access their designated dashboard
 * Redirects users to their correct dashboard if they try to access unauthorized ones
 */
const RoleProtectedRoute = ({ children, requiredRole }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  // Show loading state while auth is initializing
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 sm:h-20 sm:w-20 flex items-center justify-center rounded-full bg-white shadow-lg mb-4">
            <svg className="animate-spin h-8 w-8 sm:h-10 sm:w-10 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">Verifying Access</h2>
          <p className="text-sm sm:text-base text-gray-600">Please wait while we verify your permissions...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Wait for user object to be fully loaded - profiles are optional for users without one
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 sm:h-20 sm:w-20 flex items-center justify-center rounded-full bg-white shadow-lg mb-4">
            <svg className="animate-spin h-8 w-8 sm:h-10 sm:w-10 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">Loading User Data</h2>
          <p className="text-sm sm:text-base text-gray-600">Please wait while we load your user information...</p>
        </div>
      </div>
    );
  }

  // Get user's actual role
  const userRole = getUserRole(user);
  const userDashboardPath = getDashboardPath(userRole);

  // Log for debugging
  console.log('RoleProtectedRoute - Current path:', location.pathname);
  console.log('RoleProtectedRoute - User role:', userRole);
  console.log('RoleProtectedRoute - Required role:', requiredRole);
  console.log('RoleProtectedRoute - User dashboard path:', userDashboardPath);

  // Check if user is trying to access a dashboard that doesn't match their role
  if (requiredRole && userRole !== requiredRole) {
    console.log('RoleProtectedRoute - Role mismatch, redirecting to:', userDashboardPath);
    return <Navigate to={userDashboardPath} replace />;
  }

  // User has correct role, allow access
  return children;
};

export default RoleProtectedRoute;
