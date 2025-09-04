import { enhancedAPI } from './index.js';

// POS-specific API calls with offline support
export const salesAPI = {
  // Products
  getProducts: async () => {
    return enhancedAPI.get('/products/', { 
      useCache: true, 
      cacheKey: 'products_list' 
    });
  },
  
  createProduct: async (productData) => {
    return enhancedAPI.mutate('/products/', productData, 'POST', {
      optimisticUpdate: true
    });
  },
  
  updateProduct: async (productId, productData) => {
    return enhancedAPI.mutate(`/products/${productId}/`, productData, 'PUT', {
      optimisticUpdate: true
    });
  },
  
  // Transactions
  getTransactions: async (filters = {}) => {
    return enhancedAPI.get('/transactions/', { 
      useCache: true, 
      cacheKey: 'transactions_list',
      params: filters
    });
  },
  
  createTransaction: async (transactionData) => {
    return enhancedAPI.mutate('/transactions/', transactionData, 'POST', {
      optimisticUpdate: true
    });
  },
  
  // Customers
  getCustomers: async () => {
    return enhancedAPI.get('/customers/', { 
      useCache: true, 
      cacheKey: 'customers_list' 
    });
  },
  
  createCustomer: async (customerData) => {
    return enhancedAPI.mutate('/customers/', customerData, 'POST', {
      optimisticUpdate: true
    });
  },
  
  // Sales specific endpoints
  getDailySalesSummary: async (date) => {
    const cacheKey = `daily_sales_${date}`;
    return enhancedAPI.get('/sales/daily-summary/', {
      useCache: true,
      cacheKey,
      params: { date }
    });
  },
  
  getRealTimeSalesMetrics: async () => {
    return enhancedAPI.get('/sales/real-time-metrics/', {
      useCache: false // Real-time data shouldn't be cached
    });
  },
  
  getTopSellingProducts: async (period = 'today') => {
    const cacheKey = `top_products_${period}`;
    return enhancedAPI.get('/sales/top-products/', {
      useCache: true,
      cacheKey,
      params: { period }
    });
  },
  
  getSalesTransactions: async (filters = {}) => {
    return enhancedAPI.get('/sales/transactions/', {
      useCache: true,
      cacheKey: `sales_transactions_${JSON.stringify(filters)}`,
      params: filters
    });
  },
  
  getTransaction: async (transactionId) => {
    return enhancedAPI.get(`/sales/transactions/${transactionId}/`, {
      useCache: true,
      cacheKey: `transaction_${transactionId}`
    });
  }
};

// Legacy alias for backward compatibility
export const posAPI = salesAPI;

export default salesAPI;
