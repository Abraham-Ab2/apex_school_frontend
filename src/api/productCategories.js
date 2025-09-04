import { enhancedAPI } from './index.js';
import { offlineStorage } from '../utils/offlineStorage.js';
import { syncManager } from '../utils/syncManager.js';

// Helpers to keep offline caches in sync for categories
const categoryCache = {
  // Read cached payload by key (unwrap enhanced cache envelope)
  get: async (key) => {
    const val = await offlineStorage.api.getItem(key);
    return val?.data ?? val ?? null;
  },
  set: async (key, data) => {
    await syncManager.cacheData('api', key, data);
  },
  remove: async (key) => offlineStorage.api.removeItem(key),
  // Visit all cached list-like entries for categories
  visitLists: async (visitor) => {
    const keys = await offlineStorage.api.keys();
    for (const key of keys) {
      if (key === 'product_categories_all' || key.startsWith('product_categories_list_')) {
        const payload = await categoryCache.get(key);
        if (!payload) continue;
        const isArray = Array.isArray(payload);
        const arr = isArray ? payload : (Array.isArray(payload.results) ? payload.results : null);
        if (!arr) continue;
        const updatedArr = await visitor(arr, key, isArray ? null : payload);
        if (updatedArr) {
          if (isArray) {
            await categoryCache.set(key, updatedArr);
          } else {
            const newPayload = { ...payload, results: updatedArr, count: typeof payload.count === 'number' ? updatedArr.length : payload.count };
            await categoryCache.set(key, newPayload);
          }
        }
      }
    }
  },
  upsert: async (cat) => {
    // Update per-id cache
    if (cat?.id) {
      await categoryCache.set(`product_category_${cat.id}`, cat);
    }
    // Update in list caches
    await categoryCache.visitLists((arr) => {
      const idx = arr.findIndex((c) => String(c.id) === String(cat.id));
      if (idx >= 0) {
        const next = arr.slice();
        next[idx] = { ...arr[idx], ...cat };
        return next;
      }
      // Not found, add to start
      return [cat, ...arr];
    });
  },
  removeById: async (id) => {
    await categoryCache.remove(`product_category_${id}`);
    await categoryCache.visitLists((arr) => {
      const next = arr.filter((c) => String(c.id) !== String(id));
      return next;
    });
  }
};

// Product Categories API
export const productCategoriesAPI = {
  // List categories with optional params: search, parent, ordering, page, page_size
  list: async (params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') sp.append(k, v);
    });
    const qs = sp.toString();
    return enhancedAPI.get(`/api/product-categories/categories/${qs ? `?${qs}` : ''}`, {
      useCache: true,
      // Include params in cache key to avoid mixing results
      cacheKey: `product_categories_list_${qs || 'default'}`,
    });
  },

  // Retrieve single category by id
  retrieve: async (id) => {
    return enhancedAPI.get(`/api/product-categories/categories/${id}/`, {
      useCache: true,
      cacheKey: `product_category_${id}`,
    });
  },

  // Create a category
  create: async (data) => {
    // expects { name, description?, parent_id? }
    // Use optimistic update to allow offline creation UX
    const created = await enhancedAPI.mutate('/api/product-categories/categories/', data, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    // Optimistically update caches when offline/optimistic
    try {
      // Ensure id exists (might be temporary string when offline)
      const id = created?.id;
      const optimisticCat = { id: id || Date.now(), ...data };
      await categoryCache.upsert(optimisticCat);
    } catch (err) {
      // non-fatal cache update failure
      if (import.meta?.env?.DEV) console.warn('Category cache upsert failed (create):', err);
    }
    return created;
  },

  // Update a category (PUT or PATCH)
  update: async (id, data, method = 'PUT') => {
    const res = await enhancedAPI.mutate(`/api/product-categories/categories/${id}/`, data, method, {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    // Update caches with new values (works offline too)
    try { await categoryCache.upsert({ id, ...data }); } catch (err) {
      if (import.meta?.env?.DEV) console.warn('Category cache upsert failed (update):', err);
    }
    return res;
  },

  // Delete a category
  delete: async (id) => {
    const res = await enhancedAPI.mutate(`/api/product-categories/categories/${id}/`, null, 'DELETE', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try { await categoryCache.removeById(id); } catch (err) {
      if (import.meta?.env?.DEV) console.warn('Category cache remove failed (delete):', err);
    }
    return res;
  },

  // Bulk delete categories
  bulkDelete: async (ids) => {
    const res = await enhancedAPI.mutate('/api/product-categories/categories/bulk-delete/', { ids }, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try { await Promise.all(ids.map((id) => categoryCache.removeById(id))); } catch (err) {
      if (import.meta?.env?.DEV) console.warn('Category cache remove failed (bulkDelete):', err);
    }
    return res;
  },

  // Bulk reparent categories
  bulkReparent: async (ids, parent_id) => {
    const res = await enhancedAPI.mutate('/api/product-categories/categories/bulk-reparent/', { ids, parent_id }, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    // Update parent locally
    try {
      const parentObj = parent_id == null ? null : { id: parent_id, name: undefined };
      await Promise.all(ids.map((id) => categoryCache.upsert({ id, parent: parentObj })));
    } catch (err) {
      if (import.meta?.env?.DEV) console.warn('Category cache upsert failed (bulkReparent):', err);
    }
    return res;
  },

  // Helper: fetch all categories (limited to max page size of backend)
  all: async () => {
    // backend max_page_size is 200
    return enhancedAPI.get('/api/product-categories/categories/?page_size=200', {
      useCache: true,
      cacheKey: 'product_categories_all',
    });
  },

  // Get all IDs matching current filters (no pagination)
  idList: async (params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') sp.append(k, v);
    });
    const qs = sp.toString();
    return enhancedAPI.get(`/api/product-categories/categories/id-list/${qs ? `?${qs}` : ''}`, {
      useCache: true,
      cacheKey: `product_categories_idlist_${qs || 'default'}`,
    });
  },
};

export default productCategoriesAPI;
