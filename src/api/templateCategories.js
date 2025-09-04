import { enhancedAPI } from './index.js';

// Basic cache helpers (simpler than product categories for now)
const tcCacheKey = (suffix) => `template_categories_${suffix}`;

export const templateCategoriesAPI = {
	// List (no pagination on backend currently, but implement future proof query params)
	list: async () => {
		return enhancedAPI.get('/api/permissions/template-categories/', {
			useCache: true,
			cacheKey: tcCacheKey('list'),
		});
	},

	choices: async () => {
		return enhancedAPI.get('/api/permissions/template-categories/choices/', {
			useCache: true,
			cacheKey: tcCacheKey('choices'),
		});
	},

	retrieve: async (id) => {
		return enhancedAPI.get(`/api/permissions/template-categories/${id}/`, {
			useCache: true,
			cacheKey: tcCacheKey(`detail_${id}`),
		});
	},

	create: async (data) => {
		// expects { category, description, icon_class }
		return enhancedAPI.mutate('/api/permissions/template-categories/', data, 'POST');
	},

	update: async (id, data, method = 'PATCH') => {
		return enhancedAPI.mutate(`/api/permissions/template-categories/${id}/`, data, method);
	},

	delete: async (id) => {
		return enhancedAPI.mutate(`/api/permissions/template-categories/${id}/`, null, 'DELETE');
	},

	bulkCreate: async (items) => {
		return enhancedAPI.mutate('/api/permissions/template-categories/bulk/create/', items, 'POST');
	},

	bulkDelete: async (ids) => {
		return enhancedAPI.mutate('/api/permissions/template-categories/bulk/delete/', { ids }, 'POST');
	},
};

export default templateCategoriesAPI;

