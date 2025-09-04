import { enhancedAPI } from './index.js';

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    if (Array.isArray(v)) v.forEach(val => searchParams.append(k, val));
    else searchParams.set(k, v);
  });
  return searchParams.toString();
};

export const auditAPI = {
  getAuditLogs: async (params = {}) => {
    const qs = buildQueryString(params);
    return enhancedAPI.get(`/api/accounts/auth/audit-logs/${qs ? `?${qs}` : ''}`, {
      useCache: true,
      cacheKey: `audit_logs_${qs || 'default'}`
    });
  },
  getSessionsSummary: async () => {
    return enhancedAPI.get('/api/accounts/auth/sessions-summary/', {
      useCache: true,
      cacheKey: 'sessions_summary'
    });
  }
};

export default auditAPI;
