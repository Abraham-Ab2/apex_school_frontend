import { offlineStorage } from './offlineStorage.js';
import { getApiBaseUrl } from './url.js';

class SyncManager {
  constructor() {
    this.isOnline = navigator.onLine;
    this.syncInProgress = false;
    this.syncCallbacks = [];
    
    // Listen for online/offline events
    window.addEventListener('online', this.handleOnline.bind(this));
    window.addEventListener('offline', this.handleOffline.bind(this));
    
    // Start periodic sync when online
    if (this.isOnline) {
      this.startPeriodicSync();
    }

    // If service worker background sync finishes, we refresh caches
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (evt) => {
        if (evt.data && evt.data.type === 'BG_SYNC_COMPLETE') {
          console.log('📨 Received BG_SYNC_COMPLETE message; refreshing pending data');
          this.syncAllPendingData();
        }
      });
    }
  }
  
  // Network status handlers
  handleOnline() {
    console.log('🌐 SyncManager: App is online - starting sync');
    console.log('🌐 SyncManager: navigator.onLine =', navigator.onLine);
    this.isOnline = true;
    this.notifyCallbacks('online');
    this.syncAllPendingData();
    this.startPeriodicSync();
  }
  
  handleOffline() {
    console.log('📱 SyncManager: App is offline - queuing operations');
    console.log('📱 SyncManager: navigator.onLine =', navigator.onLine);
    this.isOnline = false;
    this.notifyCallbacks('offline');
    this.stopPeriodicSync();
  }
  
  // Callback management
  onNetworkChange(callback) {
    this.syncCallbacks.push(callback);
  }
  
  notifyCallbacks(status) {
    this.syncCallbacks.forEach(callback => callback(status));
  }
  
  // Sync operations
  async syncAllPendingData() {
    if (!this.isOnline || this.syncInProgress) {
      console.log('🔄 Sync skipped: online =', this.isOnline, 'syncInProgress =', this.syncInProgress);
      return;
    }
    
    console.log('🔄 Starting sync of pending data');
    this.syncInProgress = true;
    
    // Set a timeout to prevent infinite sync
    const syncTimeout = setTimeout(() => {
      console.warn('⚠️ Sync timeout reached, forcing completion');
      this.syncInProgress = false;
      this.notifyCallbacks('syncError', new Error('Sync timeout'));
    }, 30000); // 30 seconds timeout
    
    try {
      // Get all pending operations from sync queue
      const pendingOps = await this.getPendingOperations();
      
      if (pendingOps.length === 0) {
        console.log('✅ No pending operations to sync');
        clearTimeout(syncTimeout);
        this.notifyCallbacks('syncComplete');
        return;
      }
      
      console.log(`📤 Syncing ${pendingOps.length} pending operations`);
      
      let successCount = 0;
      let failCount = 0;
      
      // Process each operation
      for (const operation of pendingOps) {
        try {
          await this.executeOperation(operation);
          await this.removeFromQueue(operation.id);
          console.log(`✅ Synced operation: ${operation.type}`);
          successCount++;
        } catch (error) {
          console.error(`❌ Failed to sync operation ${operation.id}:`, error);
          failCount++;
          // Keep failed operations in queue for retry
        }
      }
      
      console.log(`🎉 Sync completed: ${successCount} success, ${failCount} failed`);
      
      // Clear timeout and notify completion
      clearTimeout(syncTimeout);
      this.notifyCallbacks('syncComplete');
      
    } catch (error) {
      console.error('❌ Sync failed:', error);
      clearTimeout(syncTimeout);
      this.notifyCallbacks('syncError', error);
    } finally {
      this.syncInProgress = false;
      console.log('🔄 Sync process finished, syncInProgress set to false');
    }
  }
  
  // Queue operations when offline
  async queueOperation(operation) {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const queueItem = {
      id,
      ...operation,
      timestamp: new Date().toISOString(),
      retryCount: 0
    };

  // Collapse create->delete: if we are queueing a delete for a placeholder ID that was created offline and not yet synced, remove the create instead
    try {
      if (queueItem.meta?.action === 'delete' && queueItem.meta?.profileId) {
        const keys = await offlineStorage.syncQueue.keys();
        for (const k of keys) {
          const op = await offlineStorage.syncQueue.getItem(k);
          if (op?.meta?.action === 'create' && op.id === queueItem.meta.profileId) {
            // Remove create and skip enqueueing delete (net effect: nothing created)
            await offlineStorage.syncQueue.removeItem(k);
            console.log('🧹 Collapsed create+delete for placeholder profile', queueItem.meta.profileId);
            return queueItem.id; // Skip adding delete
          }
        }
      }
      // Same logic for groups
      if (queueItem.meta?.entity === 'group' && queueItem.meta?.action === 'delete' && queueItem.meta?.groupId) {
        const keys = await offlineStorage.syncQueue.keys();
        for (const k of keys) {
          const op = await offlineStorage.syncQueue.getItem(k);
          if (op?.meta?.entity === 'group' && op?.meta?.action === 'create' && op.id === queueItem.meta.groupId) {
            await offlineStorage.syncQueue.removeItem(k);
            console.log('🧹 Collapsed create+delete for placeholder group', queueItem.meta.groupId);
            return queueItem.id;
          }
        }
      }
      // Same logic for churches
      if (queueItem.meta?.entity === 'church' && queueItem.meta?.action === 'delete' && queueItem.meta?.churchId) {
        const keys = await offlineStorage.syncQueue.keys();
        for (const k of keys) {
          const op = await offlineStorage.syncQueue.getItem(k);
          if (op?.meta?.entity === 'church' && op?.meta?.action === 'create' && op.id === queueItem.meta.churchId) {
            await offlineStorage.syncQueue.removeItem(k);
            console.log('🧹 Collapsed create+delete for placeholder church', queueItem.meta.churchId);
            return queueItem.id;
          }
        }
      }
      // Same logic for households
      if (queueItem.meta?.entity === 'household' && queueItem.meta?.action === 'delete' && queueItem.meta?.householdId) {
        const keys = await offlineStorage.syncQueue.keys();
        for (const k of keys) {
          const op = await offlineStorage.syncQueue.getItem(k);
          if (op?.meta?.entity === 'household' && op?.meta?.action === 'create' && op.id === queueItem.meta.householdId) {
            await offlineStorage.syncQueue.removeItem(k);
            console.log('🧹 Collapsed create+delete for placeholder household', queueItem.meta.householdId);
            return queueItem.id;
          }
        }
      }
  } catch { /* non-fatal */ }
    
    await offlineStorage.syncQueue.setItem(id, queueItem);
    console.log(`📝 Queued operation: ${operation.type}`);
    
    // Try to sync immediately if online
    if (this.isOnline) {
      this.syncAllPendingData();
    }
    
    return id;
  }
  
  // Get all pending operations
  async getPendingOperations() {
    const keys = await offlineStorage.syncQueue.keys();
    const operations = [];
    
    for (const key of keys) {
      const operation = await offlineStorage.syncQueue.getItem(key);
      operations.push(operation);
    }
    
    // Sort by timestamp
    return operations.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }
  
  // Execute a queued operation
  async executeOperation(operation) {
  const { type, endpoint, method, data, headers, isFormData, meta } = operation;
    
    console.log(`🔄 Executing operation: ${type} on ${endpoint}`);
    
  // Perform real API call (previous simulation removed to support actual CRUD offline sync)
    try {
      // Add auth token if available
      const token = localStorage.getItem('token') || localStorage.getItem('auth_token');
      const authHeaders = token ? { Authorization: `Token ${token}` } : {};
      
  // Use the endpoint as provided (it should already be a full path like '/api/...')
      const body = (() => {
        if (isFormData && data && typeof data === 'object') {
          const fd = new FormData();
          Object.entries(data).forEach(([k, v]) => {
            // v can be a primitive, or an object describing a file: { __fileBase64, name, type }
            if (v && typeof v === 'object' && v.__fileBase64) {
              try {
                const byteString = atob(v.__fileBase64.split(',')[1] || v.__fileBase64);
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
                const blob = new Blob([ab], { type: v.type || 'application/octet-stream' });
                fd.append(k, new File([blob], v.name || 'file'));
              } catch {
                // Fallback: append raw base64 string
                fd.append(k, v.__fileBase64);
              }
            } else {
              fd.append(k, v);
            }
          });
          return fd;
        }
        return data ? JSON.stringify(data) : undefined;
      })();

      // Ensure endpoint is absolute by prefixing API base when needed
      const url = (() => {
        try {
          // If endpoint is already absolute, URL(...) will succeed
          return new URL(endpoint).href;
        } catch {
          // Treat as relative to API base
          const base = getApiBaseUrl().replace(/\/?$/, '');
          const path = String(endpoint || '').startsWith('/') ? endpoint : `/${endpoint || ''}`;
          return `${base}${path}`;
        }
      })();

  const response = await fetch(url, {
        method: method || 'POST',
        headers: {
          ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
          ...authHeaders,
          ...headers
        },
        body
      });
      
      if (!response.ok) {
        // If it's a 404, handle as offline operation
        if (response.status === 404) {
          console.log(`📝 API endpoint ${endpoint} not found, handling offline`);
          return { success: true, message: `${type} completed offline (404 endpoint)` };
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const json = await response.json();

  // Reconciliation for creates (Profile) to update placeholder IDs and subsequent queued ops
      try {
  if (meta?.entity === 'profile' && meta?.action === 'create' && json?.id) {
          const realId = json.id;
          const placeholderId = operation.id; // queued op id used as temp id in caches
          if (placeholderId && String(realId) !== String(placeholderId)) {
            console.log('🔁 Reconciling profile ID placeholder', placeholderId, '->', realId);
            // Update detail cache key: move data
            try {
              const cached = await offlineStorage.api.getItem(`profile_${placeholderId}`);
              if (cached?.data) {
                await offlineStorage.api.removeItem(`profile_${placeholderId}`);
                await offlineStorage.api.setItem(`profile_${realId}`, { ...cached, data: { ...cached.data, id: realId } });
              }
            } catch { /* ignore */ }
            // Update any list caches containing placeholder
            try {
              const keys = await offlineStorage.api.keys();
              const listKeys = keys.filter(k => k.startsWith('profiles_list_'));
              for (const lk of listKeys) {
                const payload = await offlineStorage.api.getItem(lk);
                const dataObj = payload?.data;
                const arr = Array.isArray(dataObj) ? dataObj : dataObj?.results;
                if (Array.isArray(arr)) {
                  const modified = arr.map(p => String(p.id) === String(placeholderId) ? { ...p, ...json } : p);
                  if (Array.isArray(dataObj?.results)) {
                    await offlineStorage.api.setItem(lk, { ...payload, data: { ...dataObj, results: modified } });
                  } else {
                    await offlineStorage.api.setItem(lk, { ...payload, data: modified });
                  }
                }
              }
            } catch { /* ignore */ }
            // Rewrite subsequent queued operations referencing placeholder
            try {
              const qkeys = await offlineStorage.syncQueue.keys();
              for (const qk of qkeys) {
                const op = await offlineStorage.syncQueue.getItem(qk);
                if (!op || op.id === operation.id) continue;
                // Replace endpoint path segment /profiles/<placeholder>/ with real id
                if (op.endpoint && String(op.endpoint).includes(`/profiles/${placeholderId}`)) {
                  op.endpoint = op.endpoint.replace(`/profiles/${placeholderId}`, `/profiles/${realId}`);
                  if (op.meta && op.meta.profileId === placeholderId) op.meta.profileId = realId;
                  await offlineStorage.syncQueue.setItem(qk, op);
                  console.log('🔁 Rewrote queued op endpoint to real profile id', op.type);
                }
              }
            } catch { /* ignore */ }
          }
        }
        // Reconciliation for group creates
        if (meta?.entity === 'group' && meta?.action === 'create' && json?.id) {
          const realId = json.id;
          const placeholderId = operation.id;
          if (placeholderId && String(realId) !== String(placeholderId)) {
            console.log('🔁 Reconciling group ID placeholder', placeholderId, '->', realId);
            try {
              const cached = await offlineStorage.api.getItem(`group_${placeholderId}`);
              if (cached?.data) {
                await offlineStorage.api.removeItem(`group_${placeholderId}`);
                await offlineStorage.api.setItem(`group_${realId}`, { ...cached, data: { ...cached.data, id: realId } });
              }
            } catch { /* ignore */ }
            try {
              const payload = await offlineStorage.api.getItem('groups_list');
              const dataObj = payload?.data;
              const arr = Array.isArray(dataObj) ? dataObj : dataObj?.results;
              if (Array.isArray(arr)) {
                const modified = arr.map(g => String(g.id) === String(placeholderId) ? { ...g, ...json } : g);
                if (Array.isArray(dataObj?.results)) {
                  await offlineStorage.api.setItem('groups_list', { ...payload, data: { ...dataObj, results: modified } });
                } else {
                  await offlineStorage.api.setItem('groups_list', { ...payload, data: modified });
                }
              }
            } catch { /* ignore */ }
            try {
              const qkeys = await offlineStorage.syncQueue.keys();
              for (const qk of qkeys) {
                const op = await offlineStorage.syncQueue.getItem(qk);
                if (!op || op.id === operation.id) continue;
                if (op.endpoint && String(op.endpoint).includes(`/groups/${placeholderId}`)) {
                  op.endpoint = op.endpoint.replace(`/groups/${placeholderId}`, `/groups/${realId}`);
                  if (op.meta && op.meta.groupId === placeholderId) op.meta.groupId = realId;
                  await offlineStorage.syncQueue.setItem(qk, op);
                  console.log('🔁 Rewrote queued op endpoint to real group id', op.type);
                }
              }
            } catch { /* ignore */ }
          }
        }
  // Reconciliation for church creates
        if (meta?.entity === 'church' && meta?.action === 'create' && json?.id) {
          const realId = json.id;
          const placeholderId = operation.id;
          if (placeholderId && String(realId) !== String(placeholderId)) {
            console.log('🔁 Reconciling church ID placeholder', placeholderId, '->', realId);
            try {
              const cached = await offlineStorage.api.getItem(`church_${placeholderId}`);
              if (cached?.data) {
                await offlineStorage.api.removeItem(`church_${placeholderId}`);
                await offlineStorage.api.setItem(`church_${realId}`, { ...cached, data: { ...cached.data, id: realId } });
              }
            } catch { /* ignore */ }
            try {
              const payload = await offlineStorage.api.getItem('churches_list');
              const dataObj = payload?.data;
              const arr = Array.isArray(dataObj) ? dataObj : Array.isArray(dataObj?.results) ? dataObj.results : null;
              if (Array.isArray(arr)) {
                const modified = arr.map(ch => String(ch.id) === String(placeholderId) ? { ...ch, ...json } : ch);
                if (Array.isArray(dataObj?.results)) {
                  await offlineStorage.api.setItem('churches_list', { ...payload, data: { ...dataObj, results: modified } });
                } else {
                  await offlineStorage.api.setItem('churches_list', { ...payload, data: modified });
                }
              }
            } catch { /* ignore */ }
            try {
              const qkeys = await offlineStorage.syncQueue.keys();
              for (const qk of qkeys) {
                const op = await offlineStorage.syncQueue.getItem(qk);
                if (!op || op.id === operation.id) continue;
                if (op.endpoint && String(op.endpoint).includes(`/churches/${placeholderId}`)) {
                  op.endpoint = op.endpoint.replace(`/churches/${placeholderId}`, `/churches/${realId}`);
                  if (op.meta && op.meta.churchId === placeholderId) op.meta.churchId = realId;
                  await offlineStorage.syncQueue.setItem(qk, op);
                  console.log('🔁 Rewrote queued op endpoint to real church id', op.type);
                }
              }
            } catch { /* ignore */ }
          }
        }
        // Reconciliation for household creates
        if (meta?.entity === 'household' && meta?.action === 'create' && json?.id) {
          const realId = json.id;
          const placeholderId = operation.id;
          if (placeholderId && String(realId) !== String(placeholderId)) {
            console.log('🔁 Reconciling household ID placeholder', placeholderId, '->', realId);
            // Detail cache migration
            try {
              const cached = await offlineStorage.api.getItem(`household_${placeholderId}`);
              if (cached?.data) {
                await offlineStorage.api.removeItem(`household_${placeholderId}`);
                await offlineStorage.api.setItem(`household_${realId}`, { ...cached, data: { ...cached.data, id: realId } });
              }
            } catch { /* ignore */ }
            // List cache update
            try {
              const payload = await offlineStorage.api.getItem('households_list');
              const dataObj = payload?.data;
              const arr = Array.isArray(dataObj) ? dataObj : Array.isArray(dataObj?.results) ? dataObj.results : null;
              if (Array.isArray(arr)) {
                const modified = arr.map(h => String(h.id) === String(placeholderId) ? { ...h, ...json } : h);
                if (Array.isArray(dataObj?.results)) {
                  await offlineStorage.api.setItem('households_list', { ...payload, data: { ...dataObj, results: modified } });
                } else {
                  await offlineStorage.api.setItem('households_list', { ...payload, data: modified });
                }
              }
            } catch { /* ignore */ }
            // Rewrite subsequent queued operations referencing placeholder
            try {
              const qkeys = await offlineStorage.syncQueue.keys();
              for (const qk of qkeys) {
                const op = await offlineStorage.syncQueue.getItem(qk);
                if (!op || op.id === operation.id) continue;
                if (op.endpoint && String(op.endpoint).includes(`/households/${placeholderId}`)) {
                  op.endpoint = op.endpoint.replace(`/households/${placeholderId}`, `/households/${realId}`);
                  if (op.meta && op.meta.householdId === placeholderId) op.meta.householdId = realId;
                  await offlineStorage.syncQueue.setItem(qk, op);
                  console.log('🔁 Rewrote queued op endpoint to real household id', op.type);
                }
              }
            } catch { /* ignore */ }
          }
        }
      } catch (e) { console.warn('Reconciliation error', e); }
      return json;
    } catch (error) {
      // If it's a network error and we're dealing with offline data, handle gracefully
      if (error.message.includes('fetch') && type.includes('OFFLINE')) {
        console.log(`📝 Network error for offline operation, handling gracefully`);
        return { success: true, message: `${type} completed offline (network error)` };
      }
      throw error;
    }
  }
  
  // Remove operation from queue
  async removeFromQueue(operationId) {
    await offlineStorage.syncQueue.removeItem(operationId);
    // If we removed a create that never synced, optionally prune its optimistic caches
    try {
      const detail = await offlineStorage.api.getItem(`profile_${operationId}`);
      if (detail?.data?._pendingCreate) {
        await offlineStorage.api.removeItem(`profile_${operationId}`);
        const keys = await offlineStorage.api.keys();
        for (const k of keys.filter(k => k.startsWith('profiles_list_'))) {
          const payload = await offlineStorage.api.getItem(k);
          const dataObj = payload?.data;
            const arr = Array.isArray(dataObj) ? dataObj : dataObj?.results;
            if (Array.isArray(arr)) {
              const filtered = arr.filter(p => String(p.id) !== String(operationId));
              if (Array.isArray(dataObj?.results)) {
                await offlineStorage.api.setItem(k, { ...payload, data: { ...dataObj, results: filtered } });
              } else {
                await offlineStorage.api.setItem(k, { ...payload, data: filtered });
              }
            }
        }
        console.log('🧹 Pruned optimistic profile caches for removed placeholder', operationId);
      }
    } catch { /* ignore */ }
  }
  
  // Clear all pending operations
  async clearQueue() {
    await offlineStorage.syncQueue.clear();
    console.log('🗑️ Cleared sync queue');
  }
  
  // Reset sync status (for debugging)
  resetSyncStatus() {
    console.log('🔄 Manually resetting sync status');
    this.syncInProgress = false;
    this.notifyCallbacks('syncComplete');
  }
  
  // Periodic sync
  startPeriodicSync() {
    // Sync every 5 minutes when online
    this.periodicSyncInterval = setInterval(() => {
      this.syncAllPendingData();
    }, 5 * 60 * 1000);
  }
  
  stopPeriodicSync() {
    if (this.periodicSyncInterval) {
      clearInterval(this.periodicSyncInterval);
      this.periodicSyncInterval = null;
    }
  }
  
  // Cache management for offline data
  async cacheData(storeName, key, data) {
    const storage = offlineStorage[storeName];
    if (storage) {
      await storage.setItem(key, {
        data,
        timestamp: new Date().toISOString(),
        synced: this.isOnline
      });
    }
  }
  
  async getCachedData(storeName, key) {
    const storage = offlineStorage[storeName];
    if (storage) {
      const cached = await storage.getItem(key);
      return cached ? cached.data : null;
    }
    return null;
  }
  
  // Helper methods for common operations
  async saveTransaction(transaction) {
    // Save locally first
    await this.cacheData('transactions', transaction.id || Date.now().toString(), transaction);
    
    // Queue for sync
    await this.queueOperation({
      type: 'CREATE_TRANSACTION',
      endpoint: '/transactions/',
      method: 'POST',
      data: transaction
    });
  }
  
  async updateProduct(productId, productData) {
    // Save locally first
    await this.cacheData('products', productId, productData);
    
    // Queue for sync
    await this.queueOperation({
      type: 'UPDATE_PRODUCT',
      endpoint: `/products/${productId}/`,
      method: 'PUT',
      data: productData
    });
  }
  
  async saveCustomer(customer) {
    // Save locally first
    await this.cacheData('customers', customer.id || Date.now().toString(), customer);
    
    // Queue for sync
    await this.queueOperation({
      type: 'CREATE_CUSTOMER',
      endpoint: '/customers/',
      method: 'POST',
      data: customer
    });
  }
  
  // Get sync status
  getSyncStatus() {
    // Always check the current browser online status
    const browserOnline = navigator.onLine;
    if (this.isOnline !== browserOnline) {
      console.log('🔄 SyncManager: Sync status mismatch detected. Updating...');
      console.log('🔄 SyncManager: this.isOnline =', this.isOnline, 'navigator.onLine =', browserOnline);
      this.isOnline = browserOnline;
    }
    
    return {
      isOnline: this.isOnline,
      syncInProgress: this.syncInProgress,
      hasPeriodicSync: !!this.periodicSyncInterval
    };
  }
}

// Create singleton instance
export const syncManager = new SyncManager();

// Export for use in components
export default syncManager;
