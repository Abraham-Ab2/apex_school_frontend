import { enhancedAPI } from './index.js';

export const operationalTimesAPI = {
  create: async (data) => enhancedAPI.mutate('/api/permissions/operational-times/', data, 'POST'),
  retrieve: async (id) => enhancedAPI.get(`/api/permissions/operational-times/${id}/`, { useCache: false }),
  update: async (id, data, method = 'PATCH') => enhancedAPI.mutate(`/api/permissions/operational-times/${id}/`, data, method),
  delete: async (id) => enhancedAPI.mutate(`/api/permissions/operational-times/${id}/`, null, 'DELETE'),
  byPermission: async (permissionId) => enhancedAPI.get(`/api/permissions/operational-times/by-permission/${permissionId}/`, { useCache: false }),
};

export default operationalTimesAPI;
