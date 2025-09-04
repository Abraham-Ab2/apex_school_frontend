import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { queryKeys, staleTimeConfig, invalidationHelpers } from '../lib/queryClient';
import { api } from '../api/index.js';

// ============================================================================
// AUTHENTICATION QUERIES
// ============================================================================

/**
 * Fetch current user data with automatic token refresh
 */
export const useCurrentUser = () => {
  return useQuery({
    queryKey: queryKeys.auth.currentUser(),
    queryFn: async () => {
      const response = await api.get('/auth/current-user/');
      return response.data;
    },
    staleTime: staleTimeConfig.normal,
    refetchOnWindowFocus: true,
    retry: (failureCount, error) => {
      // Don't retry on 401 errors
      if (error?.response?.status === 401) {
        return false;
      }
      return failureCount < 3;
    },
  });
};

/**
 * Fetch user permissions
 */
export const useUserPermissions = () => {
  return useQuery({
    queryKey: queryKeys.auth.permissions(),
    queryFn: async () => {
      const response = await api.get('/auth/permissions/');
      return response.data;
    },
    staleTime: staleTimeConfig.static, // Permissions don't change frequently
    refetchOnWindowFocus: false,
  });
};

/**
 * Validate current session
 */
export const useValidateSession = () => {
  return useQuery({
    queryKey: ['auth', 'validate-session'],
    queryFn: async () => {
      const response = await api.get('/auth/validate-session/');
      return response.data;
    },
    staleTime: staleTimeConfig.frequent,
    refetchInterval: 1000 * 60 * 5, // Check every 5 minutes
    refetchOnWindowFocus: true,
    retry: false, // Don't retry session validation
  });
};

// ============================================================================
// AUTHENTICATION MUTATIONS
// ============================================================================

/**
 * Login mutation with automatic data sync
 */
export const useLogin = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async (credentials) => {
      const response = await api.post('/auth/login/', credentials);
      return response.data;
    },
    
    onSuccess: (loginData) => {
      // Store token
      if (loginData.token) {
        localStorage.setItem('token', loginData.token);
      }
      
      // Set user data in cache
      queryClient.setQueryData(queryKeys.auth.currentUser(), loginData.user);
      
      // Prefetch user permissions
      queryClient.prefetchQuery({
        queryKey: queryKeys.auth.permissions(),
        queryFn: async () => {
          const response = await api.get('/auth/permissions/');
          return response.data;
        },
      });
      
      // Update Redux store
      dispatch({
        type: 'auth/loginSuccess',
        payload: {
          user: loginData.user,
          token: loginData.token,
        }
      });
      
      // Prefetch critical data after login
      queryClient.prefetchQuery({
        queryKey: queryKeys.inventory.products(),
        queryFn: async () => {
          const response = await api.get('/inventory/products/');
          return response.data;
        },
      });
      
      console.log('Login successful');
    },
    
    onError: (error) => {
      console.error('Login failed:', error);
      dispatch({
        type: 'auth/loginFailure',
        payload: error.response?.data?.message || 'Login failed',
      });
    },
  });
};

/**
 * Logout mutation with cache cleanup
 */
export const useLogout = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async () => {
      await api.post('/auth/logout/');
    },
    
    onSuccess: () => {
      // Clear all cached data
      queryClient.clear();
      invalidationHelpers.clearAll();
      
      // Clear token
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Update Redux store
      dispatch({ type: 'auth/logout' });
      
      console.log('Logout successful');
    },
    
    onError: (error) => {
      // Even if logout API fails, clear local data
      queryClient.clear();
      invalidationHelpers.clearAll();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      dispatch({ type: 'auth/logout' });
      
      console.warn('Logout API failed, but local data cleared:', error);
    },
  });
};

/**
 * Refresh token mutation
 */
export const useRefreshToken = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async () => {
      const response = await api.post('/auth/refresh-token/');
      return response.data;
    },
    
    onSuccess: (tokenData) => {
      // Update token
      if (tokenData.token) {
        localStorage.setItem('token', tokenData.token);
      }
      
      // Update Redux
      dispatch({
        type: 'auth/tokenRefreshed',
        payload: tokenData,
      });
      
      // Optionally refetch user data
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.currentUser() });
    },
    
    onError: (error) => {
      console.error('Token refresh failed:', error);
      
      // If refresh fails, user needs to login again
      dispatch({ type: 'auth/logout' });
      invalidationHelpers.clearAll();
    },
  });
};

/**
 * Update user profile
 */
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async (profileData) => {
      const response = await api.patch('/auth/profile/', profileData);
      return response.data;
    },
    
    onSuccess: (updatedProfile) => {
      // Update user data in cache
      queryClient.setQueryData(queryKeys.auth.currentUser(), updatedProfile);
      
      // Update Redux
      dispatch({
        type: 'auth/profileUpdated',
        payload: updatedProfile,
      });
      
      console.log('Profile updated successfully');
    },
    
    onError: (error) => {
      console.error('Profile update failed:', error);
      dispatch({
        type: 'ui/showNotification',
        payload: {
          type: 'error',
          message: 'Failed to update profile',
        }
      });
    },
  });
};

/**
 * Change password
 */
export const useChangePassword = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (passwordData) => {
      const response = await api.post('/api/accounts/auth/change-password/', passwordData);
      return response.data; // { message, token }
    },
    
    onSuccess: (data) => {
      // Consume new token (token rotation)
      if (data?.token) {
        localStorage.setItem('token', data.token);
      }
      // Invalidate auth-related caches so fresh data is fetched under new token
      try {
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.currentUser() });
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.permissions() });
      } catch (e) {
        console.warn('Cache invalidation after password change failed:', e);
      }
      // Notify user
      dispatch({
        type: 'ui/showNotification',
        payload: {
          type: 'success',
          message: data?.message || 'Password changed successfully',
        }
      });
    },
    
    onError: (error) => {
      console.error('Password change failed:', error);
      let msg = error?.response?.data?.message || error?.response?.data?.error;
      // Rate limit specific message
      if (error?.response?.status === 429) {
        msg = msg || 'Too many attempts. Please wait and try again.';
      }
      dispatch({
        type: 'ui/showNotification',
        payload: {
          type: 'error',
          message: msg || 'Failed to change password',
        }
      });
    },
  });
};

// ============================================================================
// USER MANAGEMENT QUERIES (for admins)
// ============================================================================

/**
 * Fetch all users (admin only)
 */
export const useUsers = (filters = {}) => {
  return useQuery({
    queryKey: queryKeys.users.list(filters),
    queryFn: async () => {
      const response = await api.get('/users/', { params: filters });
      return response.data;
    },
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch user profile by ID (admin only)
 */
export const useUserProfile = (userId) => {
  return useQuery({
    queryKey: queryKeys.users.profile(userId),
    queryFn: async () => {
      const response = await api.get(`/users/${userId}/`);
      return response.data;
    },
    enabled: !!userId,
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch user permissions by ID (admin only)
 */
export const useUserPermissionsById = (userId) => {
  return useQuery({
    queryKey: queryKeys.users.permissions(userId),
    queryFn: async () => {
      const response = await api.get(`/users/${userId}/permissions/`);
      return response.data;
    },
    enabled: !!userId,
    staleTime: staleTimeConfig.static,
  });
};

/**
 * Fetch active user sessions
 */
export const useActiveSessions = () => {
  return useQuery({
    queryKey: queryKeys.users.sessions(),
    queryFn: async () => {
      const response = await api.get('/auth/active-sessions/');
      return response.data;
    },
    staleTime: staleTimeConfig.realTime,
    refetchInterval: 1000 * 60, // Update every minute
    refetchOnWindowFocus: true,
  });
};

// ============================================================================
// USER MANAGEMENT MUTATIONS (for admins)
// ============================================================================

/**
 * Create new user (admin only)
 */
export const useCreateUser = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async (userData) => {
      const response = await api.post('/users/', userData);
      return response.data;
    },
    
    onSuccess: (newUser) => {
      // Invalidate users list
      queryClient.invalidateQueries({ queryKey: queryKeys.users.list() });
      
      dispatch({
        type: 'users/userCreated',
        payload: newUser,
      });
      
      console.log('User created successfully:', newUser);
    },
    
    onError: (error) => {
      console.error('Failed to create user:', error);
    },
  });
};

/**
 * Update user permissions (admin only)
 */
export const useUpdateUserPermissions = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, permissions }) => {
      const response = await api.patch(`/users/${userId}/permissions/`, { permissions });
      return response.data;
    },
    
    onSuccess: (data, { userId }) => {
      // Invalidate user's permissions cache
      queryClient.invalidateQueries({ queryKey: queryKeys.users.permissions(userId) });
      
      // If updating current user, invalidate their permissions too
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.permissions() });
    },
    
    onError: (error) => {
      console.error('Failed to update user permissions:', error);
    },
  });
};

/**
 * Terminate user session (admin only)
 */
export const useTerminateSession = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (sessionId) => {
      await api.delete(`/auth/sessions/${sessionId}/`);
      return sessionId;
    },
    
    onSuccess: () => {
      // Refresh active sessions
      queryClient.invalidateQueries({ queryKey: queryKeys.users.sessions() });
    },
    
    onError: (error) => {
      console.error('Failed to terminate session:', error);
    },
  });
};

// ============================================================================
// AUTH UTILITIES
// ============================================================================

/**
 * Check if user has specific permission
 */
export const useHasPermission = (permission) => {
  const { data: permissions } = useUserPermissions();
  
  const hasPermission = permissions?.permissions?.includes(permission) || false;
  
  return hasPermission;
};

/**
 * Auto-refresh token before expiry
 */
export const useAutoTokenRefresh = () => {
  const refreshToken = useRefreshToken();
  
  // This would typically check token expiry and refresh automatically
  const scheduleTokenRefresh = () => {
    // Implementation would depend on your JWT structure
    console.log('Token refresh scheduled');
  };
  
  return { scheduleTokenRefresh, refreshToken };
};
