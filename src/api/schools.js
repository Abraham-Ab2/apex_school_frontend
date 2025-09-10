import { enhancedAPI } from './index.js';
import { syncManager } from '../utils/syncManager.js';
import { offlineStorage } from '../utils/offlineStorage.js';

const listCacheKey = 'schools_list';
const choiceCacheKey = 'schools_choices';
const schoolKey = (id) => `school_${id}`;

async function upsertInList(school) {
  try {
    const payload = await offlineStorage.api.getItem(listCacheKey);
    const data = payload?.data;
    const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
    if (!Array.isArray(list)) return;
    const next = list.some(x => String(x.id) === String(school.id))
      ? list.map(x => (String(x.id) === String(school.id) ? { ...x, ...school } : x))
      : [school, ...list];
    if (Array.isArray(data?.results)) {
      await syncManager.cacheData('api', listCacheKey, { ...data, results: next });
    } else {
      await syncManager.cacheData('api', listCacheKey, next);
    }
  } catch {}
}

async function removeFromList(ids) {
  try {
    const idSet = new Set(ids.map(String));
    const payload = await offlineStorage.api.getItem(listCacheKey);
    const data = payload?.data;
    const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
    if (!Array.isArray(list)) return;
    const next = list.filter(x => !idSet.has(String(x.id)));
    if (Array.isArray(data?.results)) {
      await syncManager.cacheData('api', listCacheKey, { ...data, results: next, count: (data.count ?? next.length) });
    } else {
      await syncManager.cacheData('api', listCacheKey, next);
    }
  } catch {}
}

export const schoolsAPI = {
  list: async (params) => enhancedAPI.get('/api/schools/', { useCache: true, cacheKey: listCacheKey, params }),
  retrieve: async (id) => enhancedAPI.get(`/api/schools/${id}/`, { useCache: true, cacheKey: schoolKey(id) }),
  choices: async () => enhancedAPI.get('/api/schools/choices/', { useCache: true, cacheKey: choiceCacheKey }),
  create: async (data) => {
    const created = await enhancedAPI.mutate('/api/schools/', data, 'POST', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'school', action: 'create' } });
    const result = created || { ...data, id: created?.id };
    try { if (result?.id) await syncManager.cacheData('api', schoolKey(result.id), result); } catch {}
    await upsertInList(result || data);
    return created;
  },
  update: async (id, data) => {
    const updated = await enhancedAPI.mutate(`/api/schools/${id}/`, data, 'PUT', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'school', action: 'update', schoolId: id } });
    await upsertInList({ id, ...data, ...(updated || {}) });
    return updated;
  },
  delete: async (id) => {
    await enhancedAPI.mutate(`/api/schools/${id}/`, null, 'DELETE', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'school', action: 'delete', schoolId: id } });
    await removeFromList([id]);
    return true;
  }
};
