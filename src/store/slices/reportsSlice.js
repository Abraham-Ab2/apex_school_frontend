import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { salesAPI as posAPI } from '../../api/sales.js';

// Async thunks for reports
export const generateReport = createAsyncThunk(
  'reports/generateReport',
  async ({ reportType, parameters }, { rejectWithValue }) => {
    try {
      const response = await posAPI.generateReport(reportType, parameters);
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to generate report');
    }
  }
);

// Initial state
const initialState = {
  reports: {},
  loading: false,
  error: null,
  salesReports: [],
  inventoryReports: [],
  userReports: []
};

const reportsSlice = createSlice({
  name: 'reports',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(generateReport.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(generateReport.fulfilled, (state, action) => {
        state.loading = false;
        const report = action.payload;
        state.reports[report.id] = report;
        
        // Categorize reports
        switch (report.type) {
          case 'sales':
            state.salesReports.unshift(report);
            break;
          case 'inventory':
            state.inventoryReports.unshift(report);
            break;
          case 'user':
            state.userReports.unshift(report);
            break;
        }
      })
      .addCase(generateReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { clearError } = reportsSlice.actions;
export default reportsSlice.reducer;
