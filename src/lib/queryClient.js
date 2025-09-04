import { QueryClient } from '@tanstack/react-query';

// Create a client with POS-specific configuration
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Stale time - how long data is considered fresh
      staleTime: 1000 * 60 * 5, // 5 minutes for most data
      
      // Cache time - how long unused data stays in cache
      gcTime: 1000 * 60 * 30, // 30 minutes
      
      // Retry configuration for failed requests
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors (client errors)
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      
      // Retry delay with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      
      // Refetch on window focus for critical data
      refetchOnWindowFocus: true,
      
      // Refetch on reconnect for real-time data
      refetchOnReconnect: true,
      
      // Background refetch interval (disabled by default, enabled per query as needed)
      refetchInterval: false,
    },
    mutations: {
      // Retry mutations once on failure
      retry: 1,
      
      // Retry delay for mutations
      retryDelay: 1000,
    },
  },
});

// Query key factory for consistent key generation
export const queryKeys = {
  // Authentication & Users
  auth: {
    all: ['auth'],
    currentUser: () => [...queryKeys.auth.all, 'current-user'],
    permissions: () => [...queryKeys.auth.all, 'permissions'],
    validateSession: () => [...queryKeys.auth.all, 'validate-session'],
  },
  
  users: {
    all: ['users'],
    list: (filters) => [...queryKeys.users.all, 'list', filters],
    profile: (id) => [...queryKeys.users.all, 'profile', id],
    permissions: (id) => [...queryKeys.users.all, 'permissions', id],
    sessions: () => [...queryKeys.users.all, 'sessions'],
  },
  
  // Inventory Management
  inventory: {
    all: ['inventory'],
    products: (filters) => [...queryKeys.inventory.all, 'products', filters],
    product: (id) => [...queryKeys.inventory.all, 'product', id],
    categories: () => [...queryKeys.inventory.all, 'categories'],
    lowStock: () => [...queryKeys.inventory.all, 'low-stock'],
    movements: (productId) => [...queryKeys.inventory.all, 'movements', productId],
    search: (query) => [...queryKeys.inventory.all, 'search', query],
  },
  
  // Sales & Transactions
  sales: {
    all: ['sales'],
    transactions: (filters) => [...queryKeys.sales.all, 'transactions', filters],
    transaction: (id) => [...queryKeys.sales.all, 'transaction', id],
    dailySummary: (date) => [...queryKeys.sales.all, 'daily-summary', date],
    cart: () => [...queryKeys.sales.all, 'cart'],
    recentTransactions: (limit) => [...queryKeys.sales.all, 'recent', limit],
  },
  
  // Reports & Analytics
  reports: {
    all: ['reports'],
    // Sales Reports
    dailySales: (date) => [...queryKeys.reports.all, 'daily-sales', date],
    weeklySales: (startDate, endDate) => [...queryKeys.reports.all, 'weekly-sales', startDate, endDate],
    monthlySales: (year, month) => [...queryKeys.reports.all, 'monthly-sales', year, month],
    salesByCategory: (startDate, endDate) => [...queryKeys.reports.all, 'sales-by-category', startDate, endDate],
    topProducts: (limit, timeRange) => [...queryKeys.reports.all, 'top-products', limit, timeRange],
    
    // Inventory Reports
    inventorySummary: () => [...queryKeys.reports.all, 'inventory-summary'],
    lowStock: () => [...queryKeys.reports.all, 'low-stock'],
    inventoryValuation: () => [...queryKeys.reports.all, 'inventory-valuation'],
    stockMovement: (productId, startDate, endDate) => [...queryKeys.reports.all, 'stock-movement', productId, startDate, endDate],
    
    // Financial Reports
    profitLoss: (startDate, endDate) => [...queryKeys.reports.all, 'profit-loss', startDate, endDate],
    paymentMethods: (startDate, endDate) => [...queryKeys.reports.all, 'payment-methods', startDate, endDate],
    taxes: (startDate, endDate) => [...queryKeys.reports.all, 'taxes', startDate, endDate],
    
    // Analytics
    customerAnalytics: (timeRange) => [...queryKeys.reports.all, 'customer-analytics', timeRange],
    salesTrends: (period, timeRange) => [...queryKeys.reports.all, 'sales-trends', period, timeRange],
    peakHours: () => [...queryKeys.reports.all, 'peak-hours'],
    realTimeDashboard: () => [...queryKeys.reports.all, 'real-time-dashboard'],
    comparative: (currentPeriod, comparisonPeriod) => [...queryKeys.reports.all, 'comparative', currentPeriod, comparisonPeriod],
    forecasting: (forecastPeriod) => [...queryKeys.reports.all, 'forecasting', forecastPeriod],
    
    // Staff Performance
    staffPerformance: (startDate, endDate) => [...queryKeys.reports.all, 'staff-performance', startDate, endDate],
    userActivity: (userId, startDate, endDate) => [...queryKeys.reports.all, 'user-activity', userId, startDate, endDate],
  },
};

// Stale time configurations for different data types
export const staleTimeConfig = {
  // Real-time data (inventory levels, active sessions) - very short stale time
  realTime: 1000 * 30, // 30 seconds
  
  // Frequently changing data (sales data, reports) - short stale time
  frequent: 1000 * 60 * 2, // 2 minutes
  
  // Normal data (product catalog, user profiles) - medium stale time
  normal: 1000 * 60 * 5, // 5 minutes
  
  // Static data (categories, permissions) - long stale time
  static: 1000 * 60 * 15, // 15 minutes
  
  // Very static data (settings, configurations) - very long stale time
  veryStatic: 1000 * 60 * 60, // 1 hour
};

// Background refetch intervals for different data types
export const refetchIntervals = {
  // Critical real-time data (inventory, active sessions)
  critical: 1000 * 30, // 30 seconds
  
  // Important data (sales summaries, alerts)
  important: 1000 * 60 * 2, // 2 minutes
  
  // Normal monitoring (reports, analytics)
  normal: 1000 * 60 * 5, // 5 minutes
  
  // Disabled for most queries
  disabled: false,
};

// Error handling utilities
export const queryErrorHandler = (error) => {
  console.error('Query Error:', error);
  
  // You can integrate with your notification system here
  // For example, dispatch a Redux action to show error notification
  if (error?.response?.status === 401) {
    // Handle unauthorized errors
    console.warn('Unauthorized access - redirecting to login');
    // You could dispatch a logout action here
  } else if (error?.response?.status >= 500) {
    // Handle server errors
    console.error('Server error occurred');
    // You could show a global error message here
  }
};

// Mutation error handler
export const mutationErrorHandler = (error) => {
  console.error('Mutation Error:', error);
  
  // Handle specific mutation errors
  if (error?.response?.status === 409) {
    // Handle conflict errors (e.g., concurrent updates)
    console.warn('Conflict detected - data may have been updated by another user');
  }
};

// Offline detection and handling
export const isOnline = () => {
  return navigator.onLine;
};

// Custom query client for offline scenarios
export const offlineQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Longer stale time when offline
      staleTime: isOnline() ? staleTimeConfig.normal : 1000 * 60 * 60, // 1 hour when offline
      
      // Disable network requests when offline
      networkMode: isOnline() ? 'online' : 'offlineFirst',
      
      // Retry less aggressively when offline
      retry: isOnline() ? 3 : 1,
    },
    mutations: {
      // Be more conservative with mutations when offline
      networkMode: isOnline() ? 'online' : 'offlineFirst',
      retry: isOnline() ? 1 : 0,
    },
  },
});

// Invalidation helpers for common scenarios
export const invalidationHelpers = {
  // Invalidate all inventory data
  invalidateInventory: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all });
  },
  
  // Invalidate specific product
  invalidateProduct: (productId) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.inventory.product(productId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.inventory.products() });
  },
  
  // Invalidate sales data
  invalidateSales: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.sales.all });
  },
  
  // Invalidate user sessions
  invalidateUserSessions: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.users.sessions() });
  },
  
  // Invalidate all cache (useful for logout)
  invalidateAll: () => {
    queryClient.invalidateQueries();
  },
  
  // Clear all cache
  clearAll: () => {
    queryClient.clear();
  },
};

export default queryClient;
