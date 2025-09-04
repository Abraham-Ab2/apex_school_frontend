import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { queryKeys, staleTimeConfig } from '../lib/queryClient';
import { api } from '../api/index.js';

// ============================================================================
// SALES REPORTS
// ============================================================================

/**
 * Fetch daily sales report
 */
export const useDailySalesReport = (date = new Date().toISOString().split('T')[0]) => {
  return useQuery({
    queryKey: queryKeys.reports.dailySales(date),
    queryFn: async () => {
      const response = await api.get(`/reports/daily-sales/`, {
        params: { date }
      });
      return response.data;
    },
    staleTime: staleTimeConfig.static, // Reports are relatively static
    refetchOnWindowFocus: false,
  });
};

/**
 * Fetch weekly sales report
 */
export const useWeeklySalesReport = (startDate, endDate) => {
  return useQuery({
    queryKey: queryKeys.reports.weeklySales(startDate, endDate),
    queryFn: async () => {
      const response = await api.get(`/reports/weekly-sales/`, {
        params: { start_date: startDate, end_date: endDate }
      });
      return response.data;
    },
    enabled: !!(startDate && endDate),
    staleTime: staleTimeConfig.static,
    refetchOnWindowFocus: false,
  });
};

/**
 * Fetch monthly sales report
 */
export const useMonthlySalesReport = (year, month) => {
  return useQuery({
    queryKey: queryKeys.reports.monthlySales(year, month),
    queryFn: async () => {
      const response = await api.get(`/reports/monthly-sales/`, {
        params: { year, month }
      });
      return response.data;
    },
    enabled: !!(year && month),
    staleTime: staleTimeConfig.static,
    refetchOnWindowFocus: false,
  });
};

/**
 * Fetch sales by category report
 */
export const useSalesByCategory = (startDate, endDate) => {
  return useQuery({
    queryKey: queryKeys.reports.salesByCategory(startDate, endDate),
    queryFn: async () => {
      const response = await api.get(`/reports/sales-by-category/`, {
        params: { start_date: startDate, end_date: endDate }
      });
      return response.data;
    },
    enabled: !!(startDate && endDate),
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch top selling products
 */
export const useTopSellingProducts = (limit = 10, timeRange = '30d') => {
  return useQuery({
    queryKey: queryKeys.reports.topProducts(limit, timeRange),
    queryFn: async () => {
      const response = await api.get(`/reports/top-selling-products/`, {
        params: { limit, time_range: timeRange }
      });
      return response.data;
    },
    staleTime: staleTimeConfig.normal,
  });
};

// ============================================================================
// INVENTORY REPORTS
// ============================================================================

/**
 * Fetch inventory summary report
 */
export const useInventorySummary = () => {
  return useQuery({
    queryKey: queryKeys.reports.inventorySummary(),
    queryFn: async () => {
      const response = await api.get('/reports/inventory-summary/');
      return response.data;
    },
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch low stock alert report
 */
export const useLowStockAlert = () => {
  return useQuery({
    queryKey: queryKeys.reports.lowStock(),
    queryFn: async () => {
      const response = await api.get('/reports/low-stock/');
      return response.data;
    },
    staleTime: staleTimeConfig.frequent, // Check frequently for alerts
    refetchInterval: 1000 * 60 * 5, // Check every 5 minutes
  });
};

/**
 * Fetch inventory valuation report
 */
export const useInventoryValuation = () => {
  return useQuery({
    queryKey: queryKeys.reports.inventoryValuation(),
    queryFn: async () => {
      const response = await api.get('/reports/inventory-valuation/');
      return response.data;
    },
    staleTime: staleTimeConfig.normal,
    refetchOnWindowFocus: false,
  });
};

/**
 * Fetch stock movement report
 */
export const useStockMovementReport = (productId, startDate, endDate) => {
  return useQuery({
    queryKey: queryKeys.reports.stockMovement(productId, startDate, endDate),
    queryFn: async () => {
      const response = await api.get(`/reports/stock-movement/`, {
        params: { product_id: productId, start_date: startDate, end_date: endDate }
      });
      return response.data;
    },
    enabled: !!(productId && startDate && endDate),
    staleTime: staleTimeConfig.static,
  });
};

// ============================================================================
// FINANCIAL REPORTS
// ============================================================================

/**
 * Fetch profit and loss report
 */
export const useProfitLossReport = (startDate, endDate) => {
  return useQuery({
    queryKey: queryKeys.reports.profitLoss(startDate, endDate),
    queryFn: async () => {
      const response = await api.get(`/reports/profit-loss/`, {
        params: { start_date: startDate, end_date: endDate }
      });
      return response.data;
    },
    enabled: !!(startDate && endDate),
    staleTime: staleTimeConfig.static,
    refetchOnWindowFocus: false,
  });
};

/**
 * Fetch payment methods report
 */
export const usePaymentMethodsReport = (startDate, endDate) => {
  return useQuery({
    queryKey: queryKeys.reports.paymentMethods(startDate, endDate),
    queryFn: async () => {
      const response = await api.get(`/reports/payment-methods/`, {
        params: { start_date: startDate, end_date: endDate }
      });
      return response.data;
    },
    enabled: !!(startDate && endDate),
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch taxes report
 */
export const useTaxesReport = (startDate, endDate) => {
  return useQuery({
    queryKey: queryKeys.reports.taxes(startDate, endDate),
    queryFn: async () => {
      const response = await api.get(`/reports/taxes/`, {
        params: { start_date: startDate, end_date: endDate }
      });
      return response.data;
    },
    enabled: !!(startDate && endDate),
    staleTime: staleTimeConfig.static,
  });
};

// ============================================================================
// BUSINESS ANALYTICS
// ============================================================================

/**
 * Fetch customer analytics
 */
export const useCustomerAnalytics = (timeRange = '30d') => {
  return useQuery({
    queryKey: queryKeys.reports.customerAnalytics(timeRange),
    queryFn: async () => {
      const response = await api.get(`/reports/customer-analytics/`, {
        params: { time_range: timeRange }
      });
      return response.data;
    },
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch sales trends
 */
export const useSalesTrends = (period = 'daily', timeRange = '30d') => {
  return useQuery({
    queryKey: queryKeys.reports.salesTrends(period, timeRange),
    queryFn: async () => {
      const response = await api.get(`/reports/sales-trends/`, {
        params: { period, time_range: timeRange }
      });
      return response.data;
    },
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch peak hours analysis
 */
export const usePeakHoursAnalysis = () => {
  return useQuery({
    queryKey: queryKeys.reports.peakHours(),
    queryFn: async () => {
      const response = await api.get('/reports/peak-hours/');
      return response.data;
    },
    staleTime: staleTimeConfig.static,
    refetchOnWindowFocus: false,
  });
};

// ============================================================================
// STAFF PERFORMANCE
// ============================================================================

/**
 * Fetch staff performance report
 */
export const useStaffPerformance = (startDate, endDate) => {
  return useQuery({
    queryKey: queryKeys.reports.staffPerformance(startDate, endDate),
    queryFn: async () => {
      const response = await api.get(`/reports/staff-performance/`, {
        params: { start_date: startDate, end_date: endDate }
      });
      return response.data;
    },
    enabled: !!(startDate && endDate),
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch user activity log
 */
export const useUserActivityLog = (userId, startDate, endDate) => {
  return useQuery({
    queryKey: queryKeys.reports.userActivity(userId, startDate, endDate),
    queryFn: async () => {
      const response = await api.get(`/reports/user-activity/`, {
        params: { user_id: userId, start_date: startDate, end_date: endDate }
      });
      return response.data;
    },
    enabled: !!(userId && startDate && endDate),
    staleTime: staleTimeConfig.static,
  });
};

// ============================================================================
// REPORT EXPORT MUTATIONS
// ============================================================================

/**
 * Export report to PDF
 */
export const useExportReportPDF = () => {
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async ({ reportType, params, fileName }) => {
      const response = await api.post('/reports/export/pdf/', {
        report_type: reportType,
        params,
        file_name: fileName,
      }, {
        responseType: 'blob'
      });
      return { blob: response.data, fileName };
    },
    
    onSuccess: ({ blob, fileName }) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || 'report.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      dispatch({
        type: 'ui/showNotification',
        payload: {
          type: 'success',
          message: 'Report exported successfully',
        }
      });
    },
    
    onError: (error) => {
      console.error('Failed to export report:', error);
      dispatch({
        type: 'ui/showNotification',
        payload: {
          type: 'error',
          message: 'Failed to export report',
        }
      });
    },
  });
};

/**
 * Export report to Excel
 */
export const useExportReportExcel = () => {
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async ({ reportType, params, fileName }) => {
      const response = await api.post('/reports/export/excel/', {
        report_type: reportType,
        params,
        file_name: fileName,
      }, {
        responseType: 'blob'
      });
      return { blob: response.data, fileName };
    },
    
    onSuccess: ({ blob, fileName }) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || 'report.xlsx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      dispatch({
        type: 'ui/showNotification',
        payload: {
          type: 'success',
          message: 'Report exported successfully',
        }
      });
    },
    
    onError: (error) => {
      console.error('Failed to export report:', error);
      dispatch({
        type: 'ui/showNotification',
        payload: {
          type: 'error',
          message: 'Failed to export report',
        }
      });
    },
  });
};

/**
 * Schedule automatic report generation
 */
export const useScheduleReport = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  
  return useMutation({
    mutationFn: async (scheduleData) => {
      const response = await api.post('/reports/schedule/', scheduleData);
      return response.data;
    },
    
    onSuccess: (scheduledReport) => {
      // Invalidate scheduled reports list
      queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled'] });
      
      dispatch({
        type: 'ui/showNotification',
        payload: {
          type: 'success',
          message: 'Report scheduled successfully',
        }
      });
      
      console.log('Report scheduled:', scheduledReport);
    },
    
    onError: (error) => {
      console.error('Failed to schedule report:', error);
      dispatch({
        type: 'ui/showNotification',
        payload: {
          type: 'error',
          message: 'Failed to schedule report',
        }
      });
    },
  });
};

// ============================================================================
// ADVANCED ANALYTICS
// ============================================================================

/**
 * Fetch real-time dashboard data
 */
export const useRealTimeDashboard = () => {
  return useQuery({
    queryKey: queryKeys.reports.realTimeDashboard(),
    queryFn: async () => {
      const response = await api.get('/reports/real-time-dashboard/');
      return response.data;
    },
    staleTime: staleTimeConfig.realTime,
    refetchInterval: 1000 * 30, // Update every 30 seconds
    refetchOnWindowFocus: true,
  });
};

/**
 * Fetch comparative analysis
 */
export const useComparativeAnalysis = (currentPeriod, comparisonPeriod) => {
  return useQuery({
    queryKey: queryKeys.reports.comparative(currentPeriod, comparisonPeriod),
    queryFn: async () => {
      const response = await api.get('/reports/comparative-analysis/', {
        params: {
          current_period: currentPeriod,
          comparison_period: comparisonPeriod,
        }
      });
      return response.data;
    },
    enabled: !!(currentPeriod && comparisonPeriod),
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Fetch forecasting data
 */
export const useSalesForecasting = (forecastPeriod = '30d') => {
  return useQuery({
    queryKey: queryKeys.reports.forecasting(forecastPeriod),
    queryFn: async () => {
      const response = await api.get('/reports/sales-forecasting/', {
        params: { forecast_period: forecastPeriod }
      });
      return response.data;
    },
    staleTime: staleTimeConfig.static, // Forecasts don't change frequently
    refetchOnWindowFocus: false,
  });
};

// ============================================================================
// REPORT UTILITIES
// ============================================================================

/**
 * Fetch available report templates
 */
export const useReportTemplates = () => {
  return useQuery({
    queryKey: ['reports', 'templates'],
    queryFn: async () => {
      const response = await api.get('/reports/templates/');
      return response.data;
    },
    staleTime: staleTimeConfig.static,
    refetchOnWindowFocus: false,
  });
};

/**
 * Fetch scheduled reports
 */
export const useScheduledReports = () => {
  return useQuery({
    queryKey: ['reports', 'scheduled'],
    queryFn: async () => {
      const response = await api.get('/reports/scheduled/');
      return response.data;
    },
    staleTime: staleTimeConfig.normal,
  });
};

/**
 * Custom hook for report date range validation
 */
export const useReportDateRange = (startDate, endDate) => {
  const isValidRange = startDate && endDate && new Date(startDate) <= new Date(endDate);
  const daysDifference = isValidRange 
    ? Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24))
    : 0;
  
  return {
    isValidRange,
    daysDifference,
    isLongRange: daysDifference > 365, // Flag for performance considerations
  };
};
