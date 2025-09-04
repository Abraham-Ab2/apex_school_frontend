import { enhancedAPI } from './index.js';

export const groupTemplatePermissionsAPI = {
  list: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const url = `/api/permissions/group-template-permissions/${query ? `?${query}` : ''}`;
    return enhancedAPI.get(url, { useCache: false });
  },
  create: async (data) => enhancedAPI.mutate('/api/permissions/group-template-permissions/', data, 'POST'),
  bulkCreate: async (items) => {
    const normalized = Array.isArray(items) ? items : (items ? [items] : []);
    return enhancedAPI.mutate('/api/permissions/group-template-permissions/bulk/create/', normalized, 'POST');
  },
  delete: async (id) => enhancedAPI.mutate(`/api/permissions/group-template-permissions/${id}/`, null, 'DELETE'),
  bulkDelete: async (ids) => enhancedAPI.mutate('/api/permissions/group-template-permissions/bulk/delete/', { ids }, 'POST'),
};

export default groupTemplatePermissionsAPI;
