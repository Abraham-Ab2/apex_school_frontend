import { enhancedAPI } from './index.js';
import { syncManager } from '../utils/syncManager.js';
import { offlineStorage } from '../utils/offlineStorage.js';

const base = '/api/schools/academic-years';
const listCacheKey = 'academic_years_list';
const choiceCacheKey = 'academic_years_choices';
const key = (id) => `academic_year_${id}`;

async function upsertInList(item) {
  try {
    const payload = await offlineStorage.api.getItem(listCacheKey);
    const data = payload?.data;
    const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
    if (!Array.isArray(list)) return;
    const next = list.some(x => String(x.id) === String(item.id))
      ? list.map(x => (String(x.id) === String(item.id) ? { ...x, ...item } : x))
      : [item, ...list];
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

export const academicYearsAPI = {
  list: async (params) => enhancedAPI.get(`${base}/`, { useCache: true, cacheKey: listCacheKey, params }),
  retrieve: async (id) => enhancedAPI.get(`${base}/${id}/`, { useCache: true, cacheKey: key(id) }),
  choices: async (params) => enhancedAPI.get(`${base}/choices/`, { useCache: true, cacheKey: choiceCacheKey, params }),
  create: async (data) => {
    const created = await enhancedAPI.mutate(`${base}/`, data, 'POST', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'academic_year', action: 'create' } });
    const result = created || { ...data, id: created?.id };
    try { if (result?.id) await syncManager.cacheData('api', key(result.id), result); } catch {}
    await upsertInList(result || data);
    return created;
  },
  update: async (id, data) => {
    const updated = await enhancedAPI.mutate(`${base}/${id}/`, data, 'PUT', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'academic_year', action: 'update', id } });
    await upsertInList({ id, ...data, ...(updated || {}) });
    return updated;
  },
  delete: async (id) => {
    await enhancedAPI.mutate(`${base}/${id}/`, null, 'DELETE', { queueWhenOffline: true, optimisticUpdate: true, meta: { entity: 'academic_year', action: 'delete', id } });
    await removeFromList([id]);
    return true;
  }
};
