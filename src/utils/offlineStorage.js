import localforage from 'localforage';

// Configure localforage for different data types
const configureStorage = (name, storeName) => {
  return localforage.createInstance({
  name: 'EXALT_CHRIST_APP',
    storeName: storeName,
  description: `Apex School ${name} Storage`
  });
};

// Different stores for different types of data
export const offlineStorage = {
  // User data and authentication
  auth: configureStorage('Auth', 'auth_data'),
  
  // Transaction data (sales, purchases)
  transactions: configureStorage('Transactions', 'transaction_data'),
  
  // Product/inventory data
  products: configureStorage('Products', 'product_data'),
  
  // Customer data
  customers: configureStorage('Customers', 'customer_data'),
  
  // Binary files (e.g., profile pictures) to be uploaded when online
  files: configureStorage('Files', 'binary_files'),

  // Generic API response cache (used by enhancedAPI for GET offline fallback)
  api: configureStorage('API', 'api_cache'),
  
  // Sync queue for pending operations
  syncQueue: configureStorage('SyncQueue', 'sync_queue'),
  
  // App settings and preferences
  settings: configureStorage('Settings', 'app_settings')
};

// Utility functions for offline storage management
export const storageUtils = {
  // Clear all offline data
  clearAll: async () => {
    const stores = Object.values(offlineStorage);
    await Promise.all(stores.map(store => store.clear()));
  },
  
  // Get storage usage info
  getStorageInfo: async () => {
    const stores = Object.entries(offlineStorage);
    const info = {};
    
    for (const [name, store] of stores) {
      try {
        const keys = await store.keys();
        info[name] = {
          itemCount: keys.length,
          keys: keys
        };
      } catch (error) {
        info[name] = { error: error.message };
      }
    }
    
    return info;
  },
  
  // Export all data for backup
  exportData: async () => {
    const stores = Object.entries(offlineStorage);
    const data = {};
    
    for (const [name, store] of stores) {
      try {
        const keys = await store.keys();
        const storeData = {};
        
        for (const key of keys) {
          storeData[key] = await store.getItem(key);
        }
        
        data[name] = storeData;
      } catch (error) {
        data[name] = { error: error.message };
      }
    }
    
    return data;
  },
  
  // Import data from backup
  importData: async (data) => {
    const stores = Object.entries(offlineStorage);
    
    for (const [name, store] of stores) {
      if (data[name] && !data[name].error) {
        await store.clear();
        
        for (const [key, value] of Object.entries(data[name])) {
          await store.setItem(key, value);
        }
      }
    }
  }
};

export default offlineStorage;
