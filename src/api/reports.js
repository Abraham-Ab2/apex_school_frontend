import { enhancedAPI } from './index.js';

// Reports API
export const reportsAPI = {
  // Sales Reports
  getSalesReport: async (startDate, endDate) => {
    const cacheKey = `sales_report_${startDate}_${endDate}`;
    return enhancedAPI.get(`/reports/sales/`, { 
      useCache: true, 
      cacheKey,
      params: { start_date: startDate, end_date: endDate }
    });
  },

  getDailySalesReport: async (date) => {
    const cacheKey = `daily_sales_report_${date}`;
    return enhancedAPI.get(`/reports/daily-sales/`, {
      useCache: true,
      cacheKey,
      params: { date }
    });
  },

  getWeeklySalesReport: async (startDate, endDate) => {
    const cacheKey = `weekly_sales_${startDate}_${endDate}`;
    return enhancedAPI.get(`/reports/weekly-sales/`, {
      useCache: true,
      cacheKey,
      params: { start_date: startDate, end_date: endDate }
    });
  },

  getMonthlySalesReport: async (year, month) => {
    const cacheKey = `monthly_sales_${year}_${month}`;
    return enhancedAPI.get(`/reports/monthly-sales/`, {
      useCache: true,
      cacheKey,
      params: { year, month }
    });
  },

  getSalesByCategory: async (startDate, endDate) => {
    const cacheKey = `sales_by_category_${startDate}_${endDate}`;
    return enhancedAPI.get(`/reports/sales-by-category/`, {
      useCache: true,
      cacheKey,
      params: { start_date: startDate, end_date: endDate }
    });
  },

  getTopSellingProducts: async (limit = 10, timeRange = '30d') => {
    const cacheKey = `top_products_${limit}_${timeRange}`;
    return enhancedAPI.get(`/reports/top-selling-products/`, {
      useCache: true,
      cacheKey,
      params: { limit, time_range: timeRange }
    });
  },

  // Inventory Reports
  getInventorySummary: async () => {
    return enhancedAPI.get('/reports/inventory-summary/', {
      useCache: true,
      cacheKey: 'inventory_summary'
    });
  },

  getLowStockAlert: async () => {
    return enhancedAPI.get('/reports/low-stock/', {
      useCache: true,
      cacheKey: 'low_stock_alert'
    });
  },

  getInventoryValuation: async () => {
    return enhancedAPI.get('/reports/inventory-valuation/', {
      useCache: true,
      cacheKey: 'inventory_valuation'
    });
  },

  getStockMovement: async (productId, startDate, endDate) => {
    const cacheKey = `stock_movement_${productId}_${startDate}_${endDate}`;
    return enhancedAPI.get(`/reports/stock-movement/`, {
      useCache: true,
      cacheKey,
      params: { product_id: productId, start_date: startDate, end_date: endDate }
    });
  },

  // Financial Reports
  getProfitLossReport: async (startDate, endDate) => {
    const cacheKey = `profit_loss_${startDate}_${endDate}`;
    return enhancedAPI.get(`/reports/profit-loss/`, {
      useCache: true,
      cacheKey,
      params: { start_date: startDate, end_date: endDate }
    });
  },

  getPaymentMethodsReport: async (startDate, endDate) => {
    const cacheKey = `payment_methods_${startDate}_${endDate}`;
    return enhancedAPI.get(`/reports/payment-methods/`, {
      useCache: true,
      cacheKey,
      params: { start_date: startDate, end_date: endDate }
    });
  },

  getTaxesReport: async (startDate, endDate) => {
    const cacheKey = `taxes_report_${startDate}_${endDate}`;
    return enhancedAPI.get(`/reports/taxes/`, {
      useCache: true,
      cacheKey,
      params: { start_date: startDate, end_date: endDate }
    });
  },

  // Analytics Reports
  getCustomerAnalytics: async (timeRange) => {
    const cacheKey = `customer_analytics_${timeRange}`;
    return enhancedAPI.get('/reports/customer-analytics/', {
      useCache: true,
      cacheKey,
      params: { time_range: timeRange }
    });
  },

  getSalesTrends: async (period, timeRange) => {
    const cacheKey = `sales_trends_${period}_${timeRange}`;
    return enhancedAPI.get('/reports/sales-trends/', {
      useCache: true,
      cacheKey,
      params: { period, time_range: timeRange }
    });
  },

  getPeakHoursAnalysis: async () => {
    return enhancedAPI.get('/reports/peak-hours/', {
      useCache: true,
      cacheKey: 'peak_hours_analysis'
    });
  },

  // Staff Performance
  getStaffPerformance: async (startDate, endDate) => {
    const cacheKey = `staff_performance_${startDate}_${endDate}`;
    return enhancedAPI.get(`/reports/staff-performance/`, {
      useCache: true,
      cacheKey,
      params: { start_date: startDate, end_date: endDate }
    });
  },

  getUserActivityLog: async (userId, startDate, endDate) => {
    const cacheKey = `user_activity_${userId}_${startDate}_${endDate}`;
    return enhancedAPI.get(`/reports/user-activity/`, {
      useCache: true,
      cacheKey,
      params: { user_id: userId, start_date: startDate, end_date: endDate }
    });
  },

  // Real-time Reports
  getRealTimeDashboard: async () => {
    return enhancedAPI.get('/reports/real-time-dashboard/', {
      useCache: false // Real-time data shouldn't be cached
    });
  },

  // Comparative Analysis
  getComparativeAnalysis: async (currentPeriod, comparisonPeriod) => {
    const cacheKey = `comparative_${currentPeriod}_${comparisonPeriod}`;
    return enhancedAPI.get('/reports/comparative-analysis/', {
      useCache: true,
      cacheKey,
      params: {
        current_period: currentPeriod,
        comparison_period: comparisonPeriod,
      }
    });
  },

  // Forecasting
  getSalesForecasting: async (forecastPeriod = '30d') => {
    const cacheKey = `sales_forecast_${forecastPeriod}`;
    return enhancedAPI.get('/reports/sales-forecasting/', {
      useCache: true,
      cacheKey,
      params: { forecast_period: forecastPeriod }
    });
  }
};

export default reportsAPI;
