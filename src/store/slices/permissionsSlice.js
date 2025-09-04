import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { permissionsAPI } from '../../api/permissions.js';

// Async thunks
export const fetchUserPermissions = createAsyncThunk(
  'permissions/fetchUserPermissions',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await permissionsAPI.getUserPermissions(userId);
      return response.permissions_by_category || {};
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch permissions');
    }
  }
);

// Initial state
const initialState = {
  userPermissions: {},
  permissionsList: [],
  loading: false,
  error: null,
  stale: false,
  lastVersion: 0,
  lastFetchedAt: null
};

const permissionsSlice = createSlice({
  name: 'permissions',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    // Mark permissions as stale when SSE invalidation arrives
    invalidated: (state, action) => {
      state.stale = true;
      if (action.payload && typeof action.payload.version !== 'undefined') {
        state.lastVersion = action.payload.version;
      }
    },
    // Allow manual clear after refetch
    markFresh: (state) => {
      state.stale = false;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserPermissions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserPermissions.fulfilled, (state, action) => {
        state.loading = false;
        state.userPermissions = action.payload;
        state.permissionsList = Object.values(action.payload).flat();
  state.stale = false; // fresh data
  state.lastFetchedAt = Date.now();
      })
      .addCase(fetchUserPermissions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { clearError } = permissionsSlice.actions;
export default permissionsSlice.reducer;
