import { useEffect } from 'react';
import { useAuth } from './useAuth';
import { authAPI } from '../api/auth';

/**
 * Hook to periodically check if the current user's account status has changed
 * Logs out suspended users automatically
 */
export const useAccountStatusCheck = () => {
  const { user, logout, isAuthenticated } = useAuth();

  useEffect(() => {
  if (!isAuthenticated || !user) return;
  // If backend requires password change, skip status checks to avoid 403 spam
  if (user?.profile?.must_change_password) return;

    let intervalId = null;
    let suspensionProcessing = false;

    const handleSuspensionLogout = async (message) => {
      if (suspensionProcessing) return;
      suspensionProcessing = true;
      console.log('User account suspension detected. Logging out immediately...');
      sessionStorage.setItem('accountSuspended', 'true');
      if (message) sessionStorage.setItem('accountSuspendedMessage', message);
      try {
        await logout();
      } finally {
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    };

    const checkAccountStatus = async () => {
      try {
        if (!user?.profile) return; // Only users with profiles have status
        const currentProfile = await authAPI.getCurrentProfile();
        if (currentProfile && currentProfile.status === 'suspended') {
          handleSuspensionLogout('Your account has been suspended while you were logged in.');
        }
      } catch (error) {
        // Suppress expected 403 from password-change enforcement
        if (error?.response?.status === 403 && error?.response?.data?.detail === 'password_change_required') {
          // Stop further polling; global axios interceptor will redirect
          if (intervalId) {
            clearInterval(intervalId);
          }
          return;
        }
        console.error('Error checking account status:', error);
      }
    };

    // Run immediately for fast detection
    checkAccountStatus();
    // Then poll every 60s (was 5 min) for quicker response
    intervalId = setInterval(checkAccountStatus, 60 * 1000);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isAuthenticated, user, logout]);
};

export default useAccountStatusCheck;
