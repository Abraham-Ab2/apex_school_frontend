import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI } from '../../api/auth.js';
import { tokenUtils } from '../../api/index.js';

// Async thunks for auth operations
export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async ({ username, password }, { rejectWithValue }) => {
    try {
      const response = await authAPI.login(username, password);
      
      // Store token
      tokenUtils.setToken(response.token);
      
      // Create user object
      const userData = {
        user_id: response.user_id,
        username: response.username,
        email: response.email,
        profile: response.profile
      };
      
      // Store in localStorage for persistence
      localStorage.setItem('user', JSON.stringify(userData));
      
      return {
        user: userData,
        token: response.token,
        loginTime: new Date().toISOString()
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail || 
        error.response?.data?.message || 
        'Login failed'
      );
    }
  }
);

export const getCurrentUser = createAsyncThunk(
  'auth/getCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authAPI.getCurrentUser();
      const userData = response.user || response;
      localStorage.setItem('user', JSON.stringify(userData));
      return userData;
    } catch (error) {
      console.error('Failed to get current user:', error);
      return rejectWithValue('Failed to get current user');
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      // Continue with logout even if API fails
      console.warn('Logout API failed:', error);
    } finally {
      // Always clear local storage
      tokenUtils.removeToken();
      localStorage.removeItem('user');
    }
    return null;
  }
);

// Initial state
const initialState = {
  user: null,
  token: null,
  isAuthenticated: false,
  loading: false,
  error: null,
  loginTime: null,
  sessionExpiry: null,
  refreshToken: null,
  lastActivity: new Date().toISOString(),
};

// Auth slice
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Sync actions
    clearError: (state) => {
      state.error = null;
    },
    updateLastActivity: (state) => {
      state.lastActivity = new Date().toISOString();
    },
    setSessionExpiry: (state, action) => {
      state.sessionExpiry = action.payload;
    },
    // For handling token refresh
    updateToken: (state, action) => {
      state.token = action.payload;
      tokenUtils.setToken(action.payload);
    },
    // Initialize from localStorage
    initializeAuth: (state) => {
      const token = tokenUtils.getToken();
      const storedUser = localStorage.getItem('user');
      
      if (token && storedUser) {
        state.token = token;
        state.user = JSON.parse(storedUser);
        state.isAuthenticated = true;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Login cases
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.loginTime = action.payload.loginTime;
        state.lastActivity = new Date().toISOString();
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
      })
      
      // Get current user cases
      .addCase(getCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(getCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(getCurrentUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        // Don't clear auth state on getCurrentUser failure
      })
      
      // Logout cases
      .addCase(logoutUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(logoutUser.fulfilled, () => {
        return initialState; // Reset to initial state
      })
      .addCase(logoutUser.rejected, () => {
        return initialState; // Reset anyway
      });
  },
});

// Export actions
export const { 
  clearError, 
  updateLastActivity, 
  setSessionExpiry, 
  updateToken, 
  initializeAuth 
} = authSlice.actions;

// Selectors
export const selectAuth = (state) => state.auth;
export const selectUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectAuthLoading = (state) => state.auth.loading;
export const selectAuthError = (state) => state.auth.error;

export default authSlice.reducer;
