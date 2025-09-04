import { api } from './index.js';
import { offlineStorage } from '../utils/offlineStorage.js';

/**
 * Authentication API module
 * Handles user authentication, profile management, and offline storage
 */
export const authAPI = {
  /**
   * Authenticate user with username and password
   * @param {string} username - User's username
   * @param {string} password - User's password
   * @returns {Promise<Object>} Authentication response with user data and token
   */
  login: async (username, password) => {
    console.log('=== API LOGIN ===');
    console.log('Making POST request to:', '/api/accounts/auth/login/');
    console.log('With data:', { username, password: '***' });
    
    const response = await api.post('/api/accounts/auth/login/', {
      username,
      password,
    });
    
    console.log('Raw response:', response);
    console.log('Response data:', response.data);
    
    // Cache user data for offline access
    if (response.data.user) {
      await offlineStorage.auth.setItem('user', response.data.user);
    }
    
    return response.data;
  },

  /**
   * Request password reset email
   * @param {string} email - User's email address
   * @returns {Promise<Object>} Response with success message
   */
  requestPasswordReset: async (email) => {
    console.log('=== API PASSWORD RESET REQUEST ===');
    console.log('Making POST request to:', '/api/accounts/auth/password-reset/');
    console.log('With email:', email);
    
    const response = await api.post('/api/accounts/auth/password-reset/', {
      email,
    });
    
    console.log('Password reset request response:', response.data);
    return response.data;
  },

  /**
   * Validate password reset token
   * @param {string} uidb64 - Base64 encoded user ID
   * @param {string} token - Password reset token
   * @returns {Promise<Object>} Validation response
   */
  validatePasswordResetToken: async (uidb64, token) => {
    console.log('=== API VALIDATE PASSWORD RESET TOKEN ===');
    console.log('Making GET request to:', `/api/accounts/auth/password-reset-validate/${uidb64}/${token}/`);
    
    const response = await api.get(`/api/accounts/auth/password-reset-validate/${uidb64}/${token}/`);
    
    console.log('Token validation response:', response.data);
    return response.data;
  },

  /**
   * Confirm password reset with new password
   * @param {string} uidb64 - Base64 encoded user ID
   * @param {string} token - Password reset token
   * @param {string} newPassword - New password
   * @param {string} confirmPassword - Confirmation of new password
   * @returns {Promise<Object>} Response with success message
   */
  confirmPasswordReset: async (uidb64, token, newPassword, confirmPassword) => {
    console.log('=== API CONFIRM PASSWORD RESET ===');
    console.log('Making POST request to:', `/api/accounts/auth/password-reset-confirm/${uidb64}/${token}/`);
    
    const response = await api.post(`/api/accounts/auth/password-reset-confirm/${uidb64}/${token}/`, {
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
    
    console.log('Password reset confirm response:', response.data);
    return response.data;
  },

  /**
   * Log out the current user and clear stored data
   * @returns {Promise<void>}
   */
  logout: async () => {
    try {
      await api.post('/api/accounts/auth/logout/');
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      await offlineStorage.auth.clear();
    }
  },

  /**
   * Get current authenticated user data
   * Uses cache when offline for better user experience
   * @returns {Promise<Object>} Current user data
   */
  getCurrentUser: async () => {
    try {
      const response = await api.get('/api/accounts/auth/user/');
      
      // Cache user data
      await offlineStorage.auth.setItem('user', response.data);
      
      return response.data;
    } catch (error) {
      // Fallback to cached user data when offline
      if (!navigator.onLine || error.message === 'OFFLINE_ERROR') {
        const cachedUser = await offlineStorage.auth.getItem('user');
        if (cachedUser) {
          console.log('📱 Using cached user data');
          return cachedUser;
        }
      }
      throw error;
    }
  },

  /**
   * Get current user's profile data
   * Includes additional profile information beyond basic user data
   * Uses cache when offline for better user experience
   * @returns {Promise<Object>} Current user's profile data
   */
  getCurrentProfile: async () => {
    try {
      const response = await api.get('/api/accounts/profile/me/');
      
      // Cache profile data
      await offlineStorage.auth.setItem('profile', response.data);
      
      return response.data;
    } catch (error) {
      // Fallback to cached profile data when offline
      if (!navigator.onLine || error.message === 'OFFLINE_ERROR') {
        const cachedProfile = await offlineStorage.auth.getItem('profile');
        if (cachedProfile) {
          console.log('📱 Using cached profile data');
          return cachedProfile;
        }
      }
      throw error;
    }
  },
};

export default authAPI;
