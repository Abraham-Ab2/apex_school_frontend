import axios from 'axios';
import { getApiBaseUrl } from '../utils/url.js';
import { syncManager } from '../utils/syncManager.js';
import { offlineStorage } from '../utils/offlineStorage.js';

// Create axios instance with base configuration
export const api = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token and handle FormData
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Token ${token}`;
    }
    
    // If we're sending FormData, remove the Content-Type header
    // to let the browser set it automatically with boundary
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle authentication errors
api.interceptors.response.use(
  (response) => {
    try {
      const ts = response?.headers?.['x-server-timestamp'] || response?.headers?.['X-Server-Timestamp'];
      if (ts && response?.data && typeof response.data === 'object') {
        // Non-enumerable to avoid polluting UI loops but still accessible
        Object.defineProperty(response.data, '_serverTimestamp', {
          value: ts,
          enumerable: false,
        });
      }
  } catch {
      // ignore
    }
    return response;
  },
  async (error) => {
    // Handle network errors when offline
    if (!navigator.onLine && error.code === 'ERR_NETWORK') {
      console.warn('🔌 Network error while offline - using cached data if available');
      throw new Error('OFFLINE_ERROR');
    }
    
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      await offlineStorage.auth.clear();
      window.location.href = '/';
    }
    // Enforce change-password redirect on server flag
    if (error.response?.status === 403 && error.response?.data?.detail === 'password_change_required') {
      // Keep token so the user can call change-password; just route them
      const url = new URL(window.location.href);
      // Avoid infinite loops if already on change-password
      if (!url.pathname.startsWith('/change-password')) {
        window.location.href = '/change-password';
      }
    }
    return Promise.reject(error);
  }
);

// Enhanced API calls with offline support
export const enhancedAPI = {
  // Generic method for GET requests with offline fallback
  get: async (endpoint, options = {}) => {
    const { useCache = true, cacheKey, params, headers } = options;
    
    try {
  // Try network request first
  const response = await api.get(endpoint, { params, headers });
      
      // Cache successful response using last-write-wins _serverTimestamp
      if (useCache && cacheKey) {
        try {
          const incoming = response.data;
          const incomingTs = incoming?._serverTimestamp ? Date.parse(incoming._serverTimestamp) : Date.now();
          const existing = await syncManager.getCachedData('api', cacheKey);
          const existingTs = existing?._serverTimestamp ? Date.parse(existing._serverTimestamp) : 0;
          if (!existing || incomingTs >= existingTs) {
            await syncManager.cacheData('api', cacheKey, incoming);
          }
        } catch { /* ignore timestamp issues */ }
      }
      
  return response.data;
    } catch (error) {
      // Fallback to cache if offline or network error
      if ((error.message === 'OFFLINE_ERROR' || !navigator.onLine) && useCache && cacheKey) {
        console.log(`📱 Using cached data for ${endpoint}`);
        const cached = await syncManager.getCachedData('api', cacheKey);
        if (cached) {
          return cached;
        }
      }
      throw error;
    }
  },
  
  // Generic method for POST/PUT/DELETE with offline queuing
  mutate: async (endpoint, data, method = 'POST', options = {}) => {
    const { queueWhenOffline = true, optimisticUpdate, headers, meta } = options;
    
  if (!navigator.onLine && queueWhenOffline) {
      // Queue for later sync
      const operationId = await syncManager.queueOperation({
        type: `${method}_${endpoint.replace(/\//g, '_')}`,
        endpoint,
        method,
    data,
    meta: meta || undefined
      });
      
      // Return optimistic response
      if (optimisticUpdate) {
        return { ...data, id: operationId, _offline: true };
      }
      
      throw new Error('QUEUED_FOR_SYNC');
    }
    
    // Execute immediately if online
    const response = await api.request({
      url: endpoint,
      method,
      data,
      headers
    });
    const result = response.data;
    // If there is a cache key convention passed via meta, reconcile timestamps
    try {
      const cacheKey = options.cacheKey;
      if (cacheKey) {
        const incomingTs = result?._serverTimestamp ? Date.parse(result._serverTimestamp) : Date.now();
        const existing = await syncManager.getCachedData('api', cacheKey);
        const existingTs = existing?._serverTimestamp ? Date.parse(existing._serverTimestamp) : 0;
        if (!existing || incomingTs >= existingTs) {
          await syncManager.cacheData('api', cacheKey, result);
        }
      }
    } catch { /* ignore */ }
  return result;
  }
};

// Utility functions for token management
export const tokenUtils = {
  getToken: () => localStorage.getItem('token'),
  setToken: (token) => localStorage.setItem('token', token),
  removeToken: () => localStorage.removeItem('token'),
  isAuthenticated: () => !!localStorage.getItem('token'),
};

// Export the main api instance as default
export default api;
