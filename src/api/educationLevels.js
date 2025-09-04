import { enhancedAPI } from './index.js';
import { offlineStorage } from '../utils/offlineStorage.js';
import { syncManager } from '../utils/syncManager.js';

// Cache keys
const listCacheKey = 'education_levels_list';
const levelKey = (id) => `education_level_${id}`;

async function upsertInList(level) {
  try {
    const payload = await offlineStorage.api.getItem(listCacheKey);
    const data = payload?.data;
    const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
    if (!Array.isArray(list)) return;
    const exists = list.some(l => String(l.id) === String(level.id));
    const next = exists ? list.map(l => (String(l.id) === String(level.id) ? { ...l, ...level } : l)) : [level, ...list];
    if (Array.isArray(data?.results)) {
      await syncManager.cacheData('api', listCacheKey, { ...data, results: next });
    } else {
      await syncManager.cacheData('api', listCacheKey, next);
    }
  } catch { /* ignore */ }
}

async function removeFromList(ids) {
  try {
    const idSet = new Set(ids.map(String));
    const payload = await offlineStorage.api.getItem(listCacheKey);
    const data = payload?.data;
    const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
    if (!Array.isArray(list)) return;
    const next = list.filter(l => !idSet.has(String(l.id)));
    if (Array.isArray(data?.results)) {
      await syncManager.cacheData('api', listCacheKey, { ...data, results: next, count: data.count ?? next.length });
    } else {
      await syncManager.cacheData('api', listCacheKey, next);
    }
  } catch { /* ignore */ }
}

export const educationLevelsAPI = {
  list: (params) => enhancedAPI.get('/api/members/education-levels/', { useCache: true, cacheKey: listCacheKey, params }),
  retrieve: (id) => enhancedAPI.get(`/api/members/education-levels/${id}/`, { useCache: true, cacheKey: levelKey(id) }),
  create: async (data) => {
    const created = await enhancedAPI.mutate('/api/members/education-levels/', data, 'POST', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'education_level', action: 'create' } });
    const result = created || { ...data, id: created?.id };
    try { if (result?.id) await syncManager.cacheData('api', levelKey(result.id), result); } catch { /* ignore */ }
    await upsertInList(result || data);
    return created;
  },
  update: async (id, data) => {
    const updated = await enhancedAPI.mutate(`/api/members/education-levels/${id}/`, data, 'PUT', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'education_level', action: 'update', id } });
    await upsertInList({ id, ...data, ...(updated || {}) });
    return updated;
  },
  delete: async (id) => {
    await enhancedAPI.mutate(`/api/members/education-levels/${id}/`, null, 'DELETE', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'education_level', action: 'delete', id } });
    await removeFromList([id]);
    return true;
  },
  bulkDelete: async (ids) => {
    await enhancedAPI.mutate('/api/members/education-levels/bulk-delete/', { ids }, 'POST', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'education_level', action: 'bulk-delete', ids } });
    await removeFromList(ids);
    return true;
  },
  downloadTemplate: async () => {
    const res = await enhancedAPI.get('/api/members/education-levels/bulk-import-template/', { raw: true });
    return res; // raw CSV string
  },
  bulkImport: async (file) => {
    const form = new FormData();
    form.append('file', file);
    const result = await enhancedAPI.mutate('/api/members/education-levels/bulk-import/', form, 'POST', { queueWhenOffline: false, optimisticUpdate: false, meta: { entity: 'education_level', action: 'bulk-import' }, headers: { 'Content-Type': 'multipart/form-data' } });
    // Invalidate list cache; server handles duplicates
    try { await offlineStorage.api.removeItem('education_levels_list'); } catch { /* ignore */ }
    return result;
  }
};
