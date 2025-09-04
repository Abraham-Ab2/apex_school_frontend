import { useState, useEffect } from 'react';
import { authAPI } from '../api/auth.js';
import { tokenUtils } from '../api/index.js';
import { AuthContext } from './AuthContextDefinition';

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(tokenUtils.isAuthenticated());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      console.log('=== AUTH INITIALIZATION ===');
      console.log('Initializing auth...');
      const token = tokenUtils.getToken();
      console.log('Token found:', !!token);
      
      if (token) {
        try {
          // Try to get user info from localStorage first
          const storedUser = localStorage.getItem('user');
          if (storedUser) {
            console.log('Found stored user in localStorage');
            const parsedUser = JSON.parse(storedUser);
            console.log('Parsed stored user:', parsedUser);
            setUser(parsedUser);
            setIsAuthenticated(true);
          }

          // Verify token and get fresh user info
          console.log('Verifying token with server...');
          const response = await authAPI.getCurrentUser();
          console.log('getCurrentUser response:', response);
          
          // Handle the response structure properly
          let userData = response.user || response;
          let profileData = response.profile || userData.profile;
          
          // If no profile data, try to fetch it separately
          if (!profileData) {
            try {
              console.log('No profile in user response, fetching profile separately...');
              const profileResponse = await authAPI.getCurrentProfile();
              console.log('Profile response:', profileResponse);
              profileData = profileResponse;
            } catch (profileError) {
              console.log('Profile fetch failed:', profileError);
              // If 404, user has no profile - this is expected for some users
              if (profileError.response?.status === 404) {
                console.log('User has no profile, continuing without profile data');
                profileData = null;
              } else {
                console.log('Profile fetch error (not 404), continuing without profile:', profileError);
                profileData = null;
              }
            }
          }
          
          // Check if user is suspended
          if (profileData && profileData.status === 'suspended') {
            console.log('User is suspended, logging out...');
            logout();
            return;
          }
          
          // Normalize the user object to ensure consistent structure
          const normalizedUserData = {
            id: userData.id || userData.user_id,
            user_id: userData.user_id || userData.id,
            username: userData.username,
            email: userData.email,
            first_name: userData.first_name,
            last_name: userData.last_name,
            is_superuser: userData.is_superuser ?? false,
            is_staff: userData.is_staff ?? false,
            profile: profileData
          };
          
          console.log('Normalized user data:', normalizedUserData);
          console.log('Profile data:', normalizedUserData.profile);
          setUser(normalizedUserData);
          localStorage.setItem('user', JSON.stringify(normalizedUserData));
          setIsAuthenticated(true);
          console.log('Token verified, user authenticated with fresh data');
        } catch (error) {
          console.error('Token verification failed:', error);
          // Token is invalid, clear everything
          logout();
        }
      } else {
        console.log('No token found, user not authenticated');
        setIsAuthenticated(false);
        setUser(null);
      }
      setLoading(false);
      console.log('=== AUTH INITIALIZATION COMPLETE ===');
    };

    initializeAuth();
  }, []);

  const login = async (username, password) => {
    console.log('=== LOGIN ATTEMPT ===');
    console.log('Username:', username);
    console.log('Password length:', password?.length);
    
    try {
      console.log('Calling authAPI.login...');
      const response = await authAPI.login(username, password);
      console.log('Login response:', response);
      
      // Store token
      console.log('Storing token...');
      tokenUtils.setToken(response.token);
      
      // Create user object from response
      const userData = {
        id: response.user_id,
        user_id: response.user_id,
        username: response.username,
        email: response.email,
        first_name: response.first_name,
        last_name: response.last_name,
  is_superuser: response.is_superuser ?? false,
  is_staff: response.is_staff ?? false,
        profile: response.profile
      };
      
      console.log('Storing user data:', userData);
      localStorage.setItem('user', JSON.stringify(userData));
      
      setIsAuthenticated(true);
      setUser(userData);
      
      console.log('Login successful!');
      return response;
    } catch (error) {
      console.error('=== LOGIN ERROR ===');
      console.error('Error object:', error);
      console.error('Error response:', error.response);
      console.error('Error response data:', error.response?.data);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout API error:', error);
      // Continue with logout even if API fails
    } finally {
      // Clear everything
      tokenUtils.removeToken();
      localStorage.removeItem('user');
      setIsAuthenticated(false);
      setUser(null);
    }
  };

  const value = {
    isAuthenticated,
    user,
    loading,
    login,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
