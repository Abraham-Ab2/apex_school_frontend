import { enhancedAPI } from './index.js';
import { offlineStorage } from '../utils/offlineStorage.js';
import { syncManager } from '../utils/syncManager.js';

// Cache key helpers
const listCacheKey = 'households_list';
const choiceCacheKey = 'households_choices';
const hhKey = (id) => `household_${id}`;

async function updateHouseHoldInLists(hh) {
  try {
    const payload = await offlineStorage.api.getItem(listCacheKey);
    const data = payload?.data;
    const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
    if (!Array.isArray(list)) return;
    const exists = list.some(c => String(c.id) === String(hh.id));
    const next = exists ? list.map(c => (String(c.id) === String(hh.id) ? { ...c, ...hh } : c)) : [hh, ...list];
    if (Array.isArray(data?.results)) {
      await syncManager.cacheData('api', listCacheKey, { ...data, results: next });
    } else {
      await syncManager.cacheData('api', listCacheKey, next);
    }
  } catch { /* ignore */ }
}

async function removeHouseHoldsFromLists(ids) {
  try {
    const idSet = new Set(ids.map(String));
    const payload = await offlineStorage.api.getItem(listCacheKey);
    const data = payload?.data;
    const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
    if (!Array.isArray(list)) return;
    const next = list.filter(c => !idSet.has(String(c.id)));
    if (Array.isArray(data?.results)) {
      await syncManager.cacheData('api', listCacheKey, { ...data, results: next, count: (data.count ?? next.length) });
    } else {
      await syncManager.cacheData('api', listCacheKey, next);
    }
  } catch { /* ignore */ }
}

export const householdsAPI = {
  list: async (params) => enhancedAPI.get('/api/churches/households/', { useCache: true, cacheKey: listCacheKey, params }),
  retrieve: async (id) => enhancedAPI.get(`/api/churches/households/${id}/`, { useCache: true, cacheKey: hhKey(id) }),
  choices: async (params) => enhancedAPI.get('/api/churches/households/choices/', { useCache: true, cacheKey: choiceCacheKey, params }),
  create: async (data) => {
    const created = await enhancedAPI.mutate('/api/churches/households/', data, 'POST', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'household', action: 'create' } });
    const result = created || { ...data, id: created?.id };
  try { const id = result?.id; if (id) await syncManager.cacheData('api', hhKey(id), result); } catch { /* ignore cache error */ }
    await updateHouseHoldInLists(result || data);
    return created;
  },
  update: async (id, data) => {
    const updated = await enhancedAPI.mutate(`/api/churches/households/${id}/`, data, 'PUT', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'household', action: 'update', householdId: id } });
    await updateHouseHoldInLists({ id, ...data, ...(updated || {}) });
    return updated;
  },
  delete: async (id) => {
    await enhancedAPI.mutate(`/api/churches/households/${id}/`, null, 'DELETE', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'household', action: 'delete', householdId: id } });
    await removeHouseHoldsFromLists([id]);
    // Remove detail cache (best-effort)
    try { await offlineStorage.api.removeItem(hhKey(id)); } catch { /* ignore */ }
    return true;
  },
  // Backwards compatibility (some pages referenced deleteHouseHold)
  deleteHouseHold: async (id) => householdsAPI.delete(id),
  bulkCreate: async (items) => {
    const created = await enhancedAPI.mutate('/api/churches/households/bulk-create/', items, 'POST', { queueWhenOffline: true, optimisticUpdate: false, meta: { entity: 'household', action: 'bulk-create', count: Array.isArray(items) ? items.length : 0 } });
  try { if (Array.isArray(created)) { for (const c of created) await updateHouseHoldInLists(c); } } catch { /* ignore cache error */ }
    return created;
  },
  bulkDelete: async (ids) => {
    await enhancedAPI.mutate('/api/churches/households/bulk-delete/', { ids }, 'POST', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'household', action: 'bulk-delete', ids } });
    await removeHouseHoldsFromLists(ids);
    // Remove individual detail caches (best-effort)
    try { for (const id of ids) await offlineStorage.api.removeItem(hhKey(id)); } catch { /* ignore */ }
    return true;
  }
};
