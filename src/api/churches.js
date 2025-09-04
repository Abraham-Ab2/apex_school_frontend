import { enhancedAPI } from './index.js';
import { offlineStorage } from '../utils/offlineStorage.js';
import { syncManager } from '../utils/syncManager.js';

// Cache key helpers
const listCacheKey = 'churches_list';
const choiceCacheKey = 'churches_choices';
const churchKey = (id) => `church_${id}`;

// Update cached list helpers (mirrors style used in accounts)
async function updateChurchInLists(church) {
  try {
    const payload = await offlineStorage.api.getItem(listCacheKey);
    const data = payload?.data;
    const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
    if (!Array.isArray(list)) return;
    const exists = list.some(c => String(c.id) === String(church.id));
    const next = exists ? list.map(c => (String(c.id) === String(church.id) ? { ...c, ...church } : c)) : [church, ...list];
    if (Array.isArray(data?.results)) {
      await syncManager.cacheData('api', listCacheKey, { ...data, results: next });
    } else {
      await syncManager.cacheData('api', listCacheKey, next);
    }
  } catch { /* ignore */ }
}

async function removeChurchesFromLists(ids) {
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

// Helper to build FormData if photo present
function toFormDataIfNeeded(data) {
  if (!data) return data;
  const hasFile = data.photo instanceof File || data.photo instanceof Blob;
  if (!hasFile) return data;
  const fd = new FormData();
  Object.entries(data).forEach(([k, v]) => {
    if (v === undefined) return;
    if (v === null) return; // omit nulls to reduce payload noise; server will keep existing
    fd.append(k, v);
  });
  return fd;
}

export const churchesAPI = {
  list: async (params) => enhancedAPI.get('/api/churches/', { useCache: true, cacheKey: listCacheKey, params }),
  retrieve: async (id) => enhancedAPI.get(`/api/churches/${id}/`, { useCache: true, cacheKey: churchKey(id) }),
  choices: async () => enhancedAPI.get('/api/churches/choices/', { useCache: true, cacheKey: choiceCacheKey }),
  validateName: async (name, excludeId) => enhancedAPI.get('/api/churches/validate-name/', { params: { name, ...(excludeId ? { exclude_id: excludeId } : {}) } }),
  create: async (data) => {
    const payload = toFormDataIfNeeded(data);
    const created = await enhancedAPI.mutate('/api/churches/', payload, 'POST', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'church', action: 'create' } });
    const result = created || { ...data, id: created?.id };
    // Cache detail immediately for offline detail view (use placeholder ID if offline)
    try {
      const id = result?.id;
      if (id) await syncManager.cacheData('api', churchKey(id), result);
    } catch { /* ignore */ }
    await updateChurchInLists(result || data);
    return created;
  },
  update: async (id, data) => {
    const payload = toFormDataIfNeeded(data);
    const updated = await enhancedAPI.mutate(`/api/churches/${id}/`, payload, 'PUT', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'church', action: 'update', churchId: id } });
    await updateChurchInLists({ id, ...data, ...(updated || {}) });
    return updated;
  },
  delete: async (id) => {
    await enhancedAPI.mutate(`/api/churches/${id}/`, null, 'DELETE', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'church', action: 'delete', churchId: id } });
    await removeChurchesFromLists([id]);
    return true;
  },
  bulkCreate: async (items) => {
    const created = await enhancedAPI.mutate('/api/churches/bulk-create/', items, 'POST', { queueWhenOffline: true, optimisticUpdate: false, meta: { entity: 'church', action: 'bulk-create', count: Array.isArray(items) ? items.length : 0 } });
    try {
      if (Array.isArray(created)) {
        for (const c of created) await updateChurchInLists(c);
      }
    } catch { /* ignore */ }
    return created;
  },
  bulkDelete: async (ids) => {
    await enhancedAPI.mutate('/api/churches/bulk-delete/', { ids }, 'POST', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'church', action: 'bulk-delete', ids } });
    await removeChurchesFromLists(ids);
    return true;
  }
};
