import { enhancedAPI } from './index.js';

export const userTemplatePermissionsAPI = {
  list: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const url = `/api/permissions/user-template-permissions/${query ? `?${query}` : ''}`;
    return enhancedAPI.get(url, { useCache: false });
  },
  create: async (data) => enhancedAPI.mutate('/api/permissions/user-template-permissions/', data, 'POST'),
  bulkCreate: async (items) => enhancedAPI.mutate('/api/permissions/user-template-permissions/bulk/create/', items, 'POST'),
  delete: async (id) => enhancedAPI.mutate(`/api/permissions/user-template-permissions/${id}/`, null, 'DELETE'),
  bulkDelete: async (ids) => enhancedAPI.mutate('/api/permissions/user-template-permissions/bulk/delete/', { ids }, 'POST'),
};

export default userTemplatePermissionsAPI;
