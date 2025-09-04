import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getUserRole, getDashboardPath } from '../../utils/dashboardUtils';

const DashboardRedirect = () => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();
  const [profileTimeout, setProfileTimeout] = useState(false);

  // Set a timeout for profile loading (3 seconds instead of 5)
  useEffect(() => {
    if (!loading && isAuthenticated && user && !user.profile) {
      const timer = setTimeout(() => {
        console.log('Profile loading timeout - proceeding with available user data');
        setProfileTimeout(true);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [loading, isAuthenticated, user]);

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
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">Redirecting to Dashboard</h2>
          <p className="text-sm sm:text-base text-gray-600">Please wait while we determine your dashboard...</p>
        </div>
      </div>
    );
  }

  // If not authenticated after loading is complete, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Wait for user object to be fully loaded, but allow proceeding if we have user data
  if (!user || (!user.profile && !profileTimeout)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 sm:h-20 sm:w-20 flex items-center justify-center rounded-full bg-white shadow-lg mb-4">
            <svg className="animate-spin h-8 w-8 sm:h-10 sm:w-10 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">Loading Profile</h2>
          <p className="text-sm sm:text-base text-gray-600 mb-4">Please wait while we load your profile data...</p>
          <button 
            onClick={() => setProfileTimeout(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            Proceed Anyway
          </button>
        </div>
      </div>
    );
  }

  const userRole = getUserRole(user);
  const dashboardPath = getDashboardPath(userRole);
  
  console.log('=== DASHBOARD REDIRECT DEBUG ===');
  console.log('DashboardRedirect - User object:', user);
  console.log('DashboardRedirect - User profile:', user?.profile);
  console.log('DashboardRedirect - Profile timeout triggered:', profileTimeout);
  console.log('DashboardRedirect - User role:', userRole);
  console.log('DashboardRedirect - Redirecting to:', dashboardPath);
  
  // Log information for users without profiles
  if (!user.profile && userRole === 'default') {
    console.log('User has no profile, accessing default dashboard');
  }
  
  console.log('=== END DEBUG ===');

  // Avoid redirect loop: if already on the resolved dashboard path, render nothing (or a fallback)
  if (location.pathname === dashboardPath) {
    return null; // The role-specific route will render its component
  }

  return <Navigate to={dashboardPath} replace />;
};

export default DashboardRedirect;
