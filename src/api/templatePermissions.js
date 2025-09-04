import { enhancedAPI } from './index.js';

export const templatePermissionsAPI = {
  list: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const url = `/api/permissions/template-permissions/${query ? `?${query}` : ''}`;
    // disable cache when custom params provided; keep cache only for vanilla request
    const useCache = Object.keys(params).length === 0;
    return enhancedAPI.get(url, { useCache, cacheKey: useCache ? 'template_permissions_list' : undefined });
  },
  choices: async () => enhancedAPI.get('/api/permissions/template-permissions/choices/', { useCache: true, cacheKey: 'template_permissions_choices' }),
  retrieve: async (id) => enhancedAPI.get(`/api/permissions/template-permissions/${id}/`, { useCache: true, cacheKey: `template_permission_${id}` }),
  create: async (data) => enhancedAPI.mutate('/api/permissions/template-permissions/', data, 'POST'),
  update: async (id, data, method = 'PATCH') => enhancedAPI.mutate(`/api/permissions/template-permissions/${id}/`, data, method),
  delete: async (id) => enhancedAPI.mutate(`/api/permissions/template-permissions/${id}/`, null, 'DELETE'),
  bulkCreate: async (items) => enhancedAPI.mutate('/api/permissions/template-permissions/bulk/create/', items, 'POST'),
  bulkDelete: async (ids) => enhancedAPI.mutate('/api/permissions/template-permissions/bulk/delete/', { ids }, 'POST'),
};

export default templatePermissionsAPI;
