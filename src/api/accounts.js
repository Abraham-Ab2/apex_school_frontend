import { api, enhancedAPI } from './index.js';
import { offlineStorage } from '../utils/offlineStorage.js';
import { syncManager } from '../utils/syncManager.js';

// Helpers to keep profiles list caches coherent across updates
const listCacheKeys = async () => {
  try {
    const keys = await offlineStorage.api.keys();
    return keys.filter(k => k.startsWith('profiles_list_'));
  } catch {
    return [];
  }
};

const writeListPayload = async (key, original, nextArr) => {
  const data = original?.data;
  if (Array.isArray(data)) {
    await syncManager.cacheData('api', key, nextArr);
  } else if (data && Array.isArray(data.results)) {
    const next = { ...data, results: nextArr, count: data.count ?? nextArr.length };
    await syncManager.cacheData('api', key, next);
  }
};

const upsertProfileInLists = async (profile) => {
  const id = profile?.id;
  if (id == null) return;
  const keys = await listCacheKeys();
  for (const key of keys) {
    const payload = await offlineStorage.api.getItem(key);
    const data = payload?.data;
    const arr = Array.isArray(data) ? data : data?.results;
    if (Array.isArray(arr)) {
      const exists = arr.some(p => String(p.id) === String(id));
      const next = exists
        ? arr.map(p => (String(p.id) === String(id) ? { ...p, ...profile } : p))
        : [profile, ...arr];
      await writeListPayload(key, payload, next);
    }
  }
};

const updateProfileFieldsInLists = async (id, patch) => {
  const keys = await listCacheKeys();
  for (const key of keys) {
    const payload = await offlineStorage.api.getItem(key);
    const data = payload?.data;
    const arr = Array.isArray(data) ? data : data?.results;
    if (Array.isArray(arr)) {
      const next = arr.map(p => (String(p.id) === String(id) ? { ...p, ...patch } : p));
      await writeListPayload(key, payload, next);
    }
  }
};

const removeProfilesFromLists = async (ids) => {
  const idSet = new Set((ids || []).map(String));
  const keys = await listCacheKeys();
  for (const key of keys) {
    const payload = await offlineStorage.api.getItem(key);
    const data = payload?.data;
    const arr = Array.isArray(data) ? data : data?.results;
    if (Array.isArray(arr)) {
      const next = arr.filter(p => !idSet.has(String(p.id)));
      await writeListPayload(key, payload, next);
    }
  }
};

// Simple pluralization helper shared between role->group auto create/delete
const derivePluralGroupName = (baseName) => {
  if (!baseName) return null;
  const name = String(baseName).trim();
  if (!name) return null;
  if (/[^aeiou]y$/i.test(name)) return name.replace(/y$/i, 'ies');
  if (/(s|x|z|ch|sh)$/i.test(name)) return name + 'es';
  if (/man$/i.test(name)) return name.replace(/man$/i, 'men');
  return name + 's';
};

// Accounts API
export const accountsAPI = {
  // Roles
  getRoles: async () => {
    return enhancedAPI.get('/api/accounts/roles/', {
      useCache: true,
      cacheKey: 'roles_list'
    });
  },
  getRole: async (roleId) => {
    return enhancedAPI.get(`/api/accounts/roles/${roleId}/`, {
      useCache: true,
      cacheKey: `role_${roleId}`
    });
  },
  getRoleChoices: async () => {
    return enhancedAPI.get('/api/accounts/roles/choices/', {
      useCache: true,
      cacheKey: 'roles_choices'
    });
  },
  
  createRole: async (roleData) => {
    const created = await enhancedAPI.mutate('/api/accounts/roles/', roleData, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try {
      // Update cached list (prepend)
      const payload = await offlineStorage.api.getItem('roles_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
      if (Array.isArray(list)) {
  const optimistic = { id: created?.id || Date.now(), ...roleData, _offline: created?._offline || undefined, _pendingCreate: created?._offline || undefined };
        const next = [optimistic, ...list];
        if (Array.isArray(data?.results)) {
          await syncManager.cacheData('api', 'roles_list', { ...data, results: next, count: (data.count ?? next.length) });
        } else {
          await syncManager.cacheData('api', 'roles_list', next);
        }
      }
      // Attempt to auto-create matching plural group (e.g., 'Manager' -> 'Managers')
      try {
        const baseName = (roleData.role || created?.role || '').trim();
        if (baseName) {
          // Naive pluralization: add 's' or 'es' for words ending with s/x/z/ch/sh, handle trailing 'y'
          let plural;
          if (/[^aeiou]y$/i.test(baseName)) plural = baseName.replace(/y$/i, 'ies');
          else if (/(s|x|z|ch|sh)$/i.test(baseName)) plural = baseName + 'es';
          else if (/man$/i.test(baseName)) plural = baseName.replace(/man$/i, 'men'); // simple irregular example
          else plural = baseName + 's';
          // Check if group already exists in cache to avoid duplicate optimistic creation
          const groupsPayload = await offlineStorage.api.getItem('groups_list');
          const gData = groupsPayload?.data;
          const gList = Array.isArray(gData?.results) ? gData.results : Array.isArray(gData) ? gData : [];
            const exists = gList.some(g => (g.name || '').toLowerCase() === plural.toLowerCase());
          if (!exists) {
            // Fire and forget; if offline, will queue
            enhancedAPI.mutate('/api/accounts/groups/', { name: plural }, 'POST', {
              queueWhenOffline: true,
              optimisticUpdate: true,
              meta: { entity: 'group', action: 'create', autoFromRole: true }
            }).catch(()=>{});
          }
        }
      } catch { /* swallow pluralization/group creation errors */ }
  } catch { /* non-fatal */ }
    return created;
  },
  
  updateRole: async (roleId, roleData) => {
    const updated = await enhancedAPI.mutate(`/api/accounts/roles/${roleId}/`, roleData, 'PUT', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try {
      const payload = await offlineStorage.api.getItem('roles_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
      if (Array.isArray(list)) {
        const next = list.map(r => String(r.id) === String(roleId)
          ? { ...r, ...roleData, _pendingUpdate: updated?._offline ? true : undefined }
          : r);
        if (Array.isArray(data?.results)) {
          await syncManager.cacheData('api', 'roles_list', { ...data, results: next });
        } else {
          await syncManager.cacheData('api', 'roles_list', next);
        }
      }
      await syncManager.cacheData('api', `role_${roleId}`, { ...(updated || {}), ...roleData, _pendingUpdate: updated?._offline ? true : undefined });
  } catch { /* ignore */ }
    return updated;
  },
  
  deleteRole: async (roleId) => {
    // Capture role name before deletion from cache (if available)
    let roleName = '';
    try {
      const payload = await offlineStorage.api.getItem('roles_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
      const match = list.find(r => String(r.id) === String(roleId));
      roleName = match?.role || '';
    } catch { /* ignore */ }
    const res = await enhancedAPI.mutate(`/api/accounts/roles/${roleId}/`, null, 'DELETE', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try {
      const payload = await offlineStorage.api.getItem('roles_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
      if (Array.isArray(list)) {
        const next = list.filter(r => String(r.id) !== String(roleId));
        if (Array.isArray(data?.results)) {
          await syncManager.cacheData('api', 'roles_list', { ...data, results: next, count: (data.count ? data.count - 1 : next.length) });
        } else {
          await syncManager.cacheData('api', 'roles_list', next);
        }
      }
      await offlineStorage.api.removeItem(`role_${roleId}`);

      // Attempt to delete corresponding plural group (best-effort)
      if (roleName) {
        const plural = derivePluralGroupName(roleName);
        if (plural) {
          try {
            const gPayload = await offlineStorage.api.getItem('groups_list');
            const gData = gPayload?.data;
            const gList = Array.isArray(gData?.results) ? gData.results : Array.isArray(gData) ? gData : [];
            const groupMatch = gList.find(g => (g.name || '').toLowerCase() === plural.toLowerCase());
            if (groupMatch?.id != null) {
              // Delete group (optimistic & offline capable)
              const gId = groupMatch.id;
              await enhancedAPI.mutate(`/api/accounts/groups/${gId}/`, null, 'DELETE', {
                queueWhenOffline: true,
                optimisticUpdate: true,
                meta: { entity: 'group', action: 'delete', groupId: gId, autoFromRole: true }
              });
              // Update groups cache manually (mirror deleteGroup logic succinctly)
              const newList = gList.filter(g => String(g.id) !== String(gId));
              if (Array.isArray(gData?.results)) {
                await syncManager.cacheData('api', 'groups_list', { ...gData, results: newList, count: (gData.count ? gData.count - 1 : newList.length) });
              } else {
                await syncManager.cacheData('api', 'groups_list', newList);
              }
              await offlineStorage.api.removeItem(`group_${gId}`);
            }
          } catch { /* ignore group delete errors */ }
        }
      }
    } catch { /* ignore */ }
    return res;
  },
  // Precomputed delete impact (single role)
  getRoleDeleteImpact: async (roleId) => {
    return enhancedAPI.get(`/api/accounts/roles/${roleId}/delete-impact/`, { useCache: false });
  },
  // Bulk role delete impact
  getBulkRoleDeleteImpact: async (ids) => {
    return enhancedAPI.mutate('/api/accounts/roles/delete-impact/bulk/', { ids }, 'POST', { queueWhenOffline: false, optimisticUpdate: false });
  },
  // Bulk assign users (profile IDs) to a role
  bulkAssignRole: async (roleId, profileIds) => {
    return enhancedAPI.mutate(`/api/accounts/roles/${roleId}/assign/`, { profile_ids: profileIds }, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: false,
    });
  },
  // Bulk unassign users (profile IDs) from a role
  bulkUnassignRole: async (roleId, profileIds, targetRoleId) => {
    return enhancedAPI.mutate(`/api/accounts/roles/${roleId}/unassign/`, { profile_ids: profileIds, target_role_id: targetRoleId }, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: false,
    });
  },
  bulkCreateRoles: async (rolesArray) => {
    const res = await enhancedAPI.mutate('/api/accounts/roles/bulk/create/', rolesArray, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try {
      const payload = await offlineStorage.api.getItem('roles_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
      let created = Array.isArray(res) ? res : (res?.results || res?.data || []);
      // Offline optimistic case: mutate returns placeholder object not an array
      if (res?._offline && (!Array.isArray(created) || created.length === 0)) {
        created = rolesArray.map(r => ({ id: Date.now()+Math.random(), ...r, _offline: true, _pendingCreate: true }));
      }
      if (Array.isArray(list) && Array.isArray(created)) {
        const next = [...created.map(r => ({ id: r.id || Date.now()+Math.random(), ...r, _offline: r._offline || undefined, _pendingCreate: r._pendingCreate || undefined })), ...list];
        if (Array.isArray(data?.results)) {
          await syncManager.cacheData('api', 'roles_list', { ...data, results: next, count: (data.count ?? next.length) });
        } else {
          await syncManager.cacheData('api', 'roles_list', next);
        }
      }
  } catch { /* ignore */ }
    return res;
  },
  bulkDeleteRoles: async (ids, force = false) => {
    // Capture role names before deletion
    let roleNames = [];
    try {
      const payload = await offlineStorage.api.getItem('roles_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
      const idSet = new Set((ids||[]).map(String));
      roleNames = list.filter(r => idSet.has(String(r.id))).map(r => r.role).filter(Boolean);
    } catch { /* ignore */ }
    const res = await enhancedAPI.mutate('/api/accounts/roles/bulk/delete/', { ids, force }, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try {
      const idSet = new Set((ids||[]).map(String));
      const payload = await offlineStorage.api.getItem('roles_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
      const next = list.filter(r => !idSet.has(String(r.id)));
      if (Array.isArray(data?.results)) {
        await syncManager.cacheData('api', 'roles_list', { ...data, results: next, count: (data.count ? data.count - (list.length - next.length) : next.length) });
      } else {
        await syncManager.cacheData('api', 'roles_list', next);
      }
      ids.forEach(id => offlineStorage.api.removeItem(`role_${id}`));

      // Attempt to delete plural groups for each removed role
      if (roleNames.length) {
        try {
          const gPayload = await offlineStorage.api.getItem('groups_list');
          const gData = gPayload?.data;
          const gList = Array.isArray(gData?.results) ? gData.results : Array.isArray(gData) ? gData : [];
          const toDelete = [];
          const pluralSet = new Set(roleNames.map(derivePluralGroupName).filter(Boolean).map(n => n.toLowerCase()));
          gList.forEach(g => { if (pluralSet.has((g.name||'').toLowerCase())) toDelete.push(g); });
          for (const grp of toDelete) {
            try {
              await enhancedAPI.mutate(`/api/accounts/groups/${grp.id}/`, null, 'DELETE', {
                queueWhenOffline: true,
                optimisticUpdate: true,
                meta: { entity: 'group', action: 'delete', groupId: grp.id, autoFromRole: true }
              });
            } catch { /* ignore individual group delete issues */ }
          }
          if (toDelete.length) {
            const remaining = gList.filter(g => !toDelete.some(td => String(td.id) === String(g.id)));
            if (Array.isArray(gData?.results)) {
              await syncManager.cacheData('api', 'groups_list', { ...gData, results: remaining, count: (gData.count ? gData.count - toDelete.length : remaining.length) });
            } else {
              await syncManager.cacheData('api', 'groups_list', remaining);
            }
            toDelete.forEach(td => offlineStorage.api.removeItem(`group_${td.id}`));
          }
        } catch { /* ignore group bulk delete sync errors */ }
      }
  } catch { /* ignore */ }
    return res;
  },

  // Groups (Django auth groups)
  getGroups: async () => {
    return enhancedAPI.get('/api/accounts/groups/', {
      useCache: true,
      cacheKey: 'groups_list'
    });
  },
  getGroup: async (groupId) => {
    return enhancedAPI.get(`/api/accounts/groups/${groupId}/`, {
      useCache: true,
      cacheKey: `group_${groupId}`
    });
  },
  createGroup: async (groupData) => {
    const created = await enhancedAPI.mutate('/api/accounts/groups/', groupData, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
      meta: { entity: 'group', action: 'create' }
    });
    // If offline placeholder, seed detail cache for quick access
    try {
      if (created?._offline && created?.id) {
        await syncManager.cacheData('api', `group_${created.id}`, { id: created.id, ...groupData, users_count: 0, _pendingCreate: true });
      }
    } catch { /* ignore */ }
    // Update cached list
    try {
      const payload = await offlineStorage.api.getItem('groups_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
      if (Array.isArray(list)) {
        const optimistic = { id: created?.id || Date.now(), ...groupData, _offline: created?._offline || undefined, _pendingCreate: created?._offline || undefined, users_count: 0 };
        const next = [optimistic, ...list];
        if (Array.isArray(data?.results)) {
          await syncManager.cacheData('api', 'groups_list', { ...data, results: next, count: (data.count ?? next.length) });
        } else {
          await syncManager.cacheData('api', 'groups_list', next);
        }
      }
    } catch { /* ignore */ }
    return created;
  },
  updateGroup: async (groupId, groupData) => {
    const updated = await enhancedAPI.mutate(`/api/accounts/groups/${groupId}/`, groupData, 'PUT', {
      queueWhenOffline: true,
      optimisticUpdate: true,
      meta: { entity: 'group', action: 'update', groupId }
    });
    try {
      const payload = await offlineStorage.api.getItem('groups_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
      if (Array.isArray(list)) {
        const next = list.map(g => String(g.id) === String(groupId) ? { ...g, ...groupData, _pendingUpdate: updated?._offline ? true : undefined } : g);
        if (Array.isArray(data?.results)) {
          await syncManager.cacheData('api', 'groups_list', { ...data, results: next });
        } else {
          await syncManager.cacheData('api', 'groups_list', next);
        }
      }
      await syncManager.cacheData('api', `group_${groupId}`, { ...(updated || {}), ...groupData, _pendingUpdate: updated?._offline ? true : undefined });
    } catch { /* ignore */ }
    return updated;
  },
  deleteGroup: async (groupId) => {
    const res = await enhancedAPI.mutate(`/api/accounts/groups/${groupId}/`, null, 'DELETE', {
      queueWhenOffline: true,
      optimisticUpdate: true,
      meta: { entity: 'group', action: 'delete', groupId }
    });
    try {
      const payload = await offlineStorage.api.getItem('groups_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : null;
      if (Array.isArray(list)) {
        const next = list.filter(g => String(g.id) !== String(groupId));
        if (Array.isArray(data?.results)) {
          await syncManager.cacheData('api', 'groups_list', { ...data, results: next, count: (data.count ? data.count - 1 : next.length) });
        } else {
          await syncManager.cacheData('api', 'groups_list', next);
        }
      }
      await offlineStorage.api.removeItem(`group_${groupId}`);
    } catch { /* ignore */ }
    return res;
  },
  // Precomputed delete impact (single group)
  getGroupDeleteImpact: async (groupId) => {
    return enhancedAPI.get(`/api/accounts/groups/${groupId}/delete-impact/`, { useCache: false });
  },
  // Bulk group delete impact
  getBulkGroupDeleteImpact: async (ids) => {
    return enhancedAPI.mutate('/api/accounts/groups/delete-impact/bulk/', { ids }, 'POST', { queueWhenOffline: false, optimisticUpdate: false });
  },
  bulkCreateGroups: async (groupsArray) => {
    const res = await enhancedAPI.mutate('/api/accounts/groups/bulk/create/', groupsArray, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
      meta: { entity: 'group', action: 'bulk_create', names: groupsArray.map(g => g.name) }
    });
    try {
      const payload = await offlineStorage.api.getItem('groups_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
      let created = Array.isArray(res) ? res : (res?.results || res?.data || []);
      if (res?._offline && (!Array.isArray(created) || created.length === 0)) {
        created = groupsArray.map(g => ({ id: Date.now()+Math.random(), ...g, _offline: true, _pendingCreate: true }));
      }
      if (Array.isArray(list) && Array.isArray(created)) {
        const next = [...created.map(g => ({ id: g.id || Date.now()+Math.random(), ...g, _offline: g._offline || undefined, _pendingCreate: g._pendingCreate || undefined })), ...list];
        if (Array.isArray(data?.results)) {
          await syncManager.cacheData('api', 'groups_list', { ...data, results: next, count: (data.count ?? next.length) });
        } else {
          await syncManager.cacheData('api', 'groups_list', next);
        }
      }
    } catch { /* ignore */ }
    return res;
  },
  bulkDeleteGroups: async (ids, force = false) => {
    const res = await enhancedAPI.mutate('/api/accounts/groups/bulk/delete/', { ids, force }, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
      meta: { entity: 'group', action: 'bulk_delete', ids }
    });
    try {
      const idSet = new Set((ids||[]).map(String));
      const payload = await offlineStorage.api.getItem('groups_list');
      const data = payload?.data;
      const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
      const next = list.filter(g => !idSet.has(String(g.id)));
      if (Array.isArray(data?.results)) {
        await syncManager.cacheData('api', 'groups_list', { ...data, results: next, count: (data.count ? data.count - (list.length - next.length) : next.length) });
      } else {
        await syncManager.cacheData('api', 'groups_list', next);
      }
      ids.forEach(id => offlineStorage.api.removeItem(`group_${id}`));
    } catch { /* ignore */ }
    return res;
  },
  
  // Profiles
  getProfiles: async (params = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([k,v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') searchParams.append(k, v);
    });
    const qs = searchParams.toString();
    return enhancedAPI.get(`/api/accounts/profiles/${qs ? `?${qs}` : ''}`, {
      useCache: true,
      cacheKey: `profiles_list_${qs || 'default'}`
    });
  },
  
  createProfile: async (profileData) => {
    // Normalized helper to enrich optimistic profile object (adds nested user & role)
    const enrichOptimisticProfile = async (optimistic, source) => {
      const base = { ...(optimistic || {}), ...(source || {}) };
      const username = base.username || base.user?.username;
      const email = base.email || base.user?.email;
      const first_name = base.first_name || base.user?.first_name || '';
      const last_name = base.last_name || base.user?.last_name || '';
      const role_id = base.role_id || base.role?.id || base.roleId;
      let roleObj = base.role;
      if (!roleObj && role_id != null) {
        try {
          const rolesCache = await offlineStorage.api.getItem('roles_list');
          const data = rolesCache?.data;
          const list = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
          roleObj = list.find(r => String(r.id) === String(role_id));
        } catch { /* ignore */ }
      }
      return {
        id: base.id,
        bio: base.bio || '',
        phone1: base.phone1,
        phone2: base.phone2 || null,
        address: base.address || '',
        status: base.status || 'active',
        role: roleObj ? { id: roleObj.id, role: roleObj.role, role_abbr: roleObj.role_abbr } : undefined,
        role_id: role_id,
        user: {
          id: base.user?.id || null,
            username,
            email,
            first_name,
            last_name,
            full_name: `${first_name} ${last_name}`.trim() || username
        },
        _offline: base._offline || undefined,
        _pendingCreate: base._offline ? true : undefined,
        created_at: base.created_at || new Date().toISOString(),
        updated_at: base.updated_at || new Date().toISOString(),
      };
    };

    // If FormData
    if (profileData instanceof FormData) {
      const isOffline = !navigator.onLine;
      if (isOffline) {
        // Convert to plain object with potential base64 file(s) then queue manually
        const data = {};
        for (let [k,v] of profileData.entries()) {
          if (v instanceof File) {
            const base64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(v); });
            data[k] = { __fileBase64: String(base64), name: v.name, type: v.type };
          } else {
            data[k] = v;
          }
        }
        const opId = await syncManager.queueOperation({
          type: 'POST_/api/accounts/profiles/create/',
          endpoint: '/api/accounts/profiles/create/',
          method: 'POST',
          data,
          isFormData: true,
          // Mark for reconciliation logic
          meta: { entity: 'profile', action: 'create' }
        });
        const optimistic = await enrichOptimisticProfile({ id: opId, _offline: true }, data);
        try {
          await syncManager.cacheData('api', `profile_${opId}`, optimistic);
          await upsertProfileInLists(optimistic);
        } catch (e) { console.warn('offline createProfile (FormData) cache failed', e); }
        return optimistic;
      }
      // Online path (unchanged logic but add list/detail caching)
      try {
        const response = await api.post('/api/accounts/profiles/create/', profileData);
        const created = response.data;
        try {
          await syncManager.cacheData('api', `profile_${created.id}`, created);
          await upsertProfileInLists(created);
        } catch { /* ignore */ }
        return created;
      } catch (error) {
        console.error('API Error details:', { status: error.response?.status, statusText: error.response?.statusText, data: error.response?.data, headers: error.response?.headers });
        throw error;
      }
    }

    // JSON path
    const created = await enhancedAPI.mutate('/api/accounts/profiles/create/', profileData, 'POST', { queueWhenOffline: true, optimisticUpdate: true });
    const enriched = await enrichOptimisticProfile(created, profileData);
    try {
      await syncManager.cacheData('api', `profile_${enriched.id}`, enriched);
      await upsertProfileInLists(enriched);
    } catch (e) { console.warn('createProfile cache update failed', e); }
    return enriched;
  },
  
  getProfile: async (profileId) => {
    return enhancedAPI.get(`/api/accounts/profiles/${profileId}/`, {
      useCache: true,
      cacheKey: `profile_${profileId}`
    });
  },
  
  updateProfile: async (profileId, profileData) => {
    // Convert to FormData since backend expects multipart/form-data
    const formData = new FormData();
    
    // Add all fields to FormData
    Object.keys(profileData).forEach(key => {
      if (profileData[key] !== null && profileData[key] !== undefined) {
        formData.append(key, profileData[key]);
      }
    });
    
    // Debug logging
    console.log('=== UPDATE PROFILE DEBUG ===');
    console.log('Profile ID:', profileId);
    console.log('Original data:', profileData);
    console.log('FormData entries:');
    for (let [key, value] of formData.entries()) {
      console.log(`  ${key}: ${value}`);
    }
    
    // FormData Content-Type is now handled automatically by the interceptor
    if (!navigator.onLine) {
      // Queue as form-data upload for later
      const data = {};
      for (let [k, v] of formData.entries()) {
        if (v instanceof File || (v && typeof v === 'object' && 'name' in v)) {
          // Convert to base64 for queue
          const base64 = await new Promise((res, rej) => {
            const fr = new FileReader();
            fr.onload = () => res(fr.result);
            fr.onerror = rej;
            fr.readAsDataURL(v);
          });
          data[k] = { __fileBase64: String(base64), name: v.name, type: v.type };
        } else {
          data[k] = v;
        }
      }
      await syncManager.queueOperation({
        type: 'PUT_/api/accounts/profiles/:id',
        endpoint: `/api/accounts/profiles/${profileId}/`,
        method: 'PUT',
        data,
        isFormData: true,
  meta: { entity: 'profile', action: 'update', profileId }
      });
      // Optimistic cache update
      try {
        const current = await offlineStorage.api.getItem(`profile_${profileId}`);
        const merged = { ...(current?.data || {}), ...Object.fromEntries(formData.entries()) };
        await syncManager.cacheData('api', `profile_${profileId}`, merged);
  await updateProfileFieldsInLists(profileId, Object.fromEntries(formData.entries()));
      } catch (e) {
        console.warn('updateProfile optimistic cache failed (offline)', e);
      }
      return { queued: true };
    }
    const response = await api.put(`/api/accounts/profiles/${profileId}/`, formData);
    // Update cache
    try {
      await syncManager.cacheData('api', `profile_${profileId}`, response.data);
      await upsertProfileInLists(response.data);
    } catch (e) {
      console.warn('updateProfile cache write failed', e);
    }
    console.log('Update response:', response.data);
    return response.data;
  },
  
  deleteProfile: async (profileId, deleteUser = false) => {
    const res = await enhancedAPI.mutate(`/api/accounts/profiles/${profileId}/delete/`, { delete_user: deleteUser }, 'DELETE', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try {
      await offlineStorage.api.removeItem(`profile_${profileId}`);
      await removeProfilesFromLists([profileId]);
    } catch (e) {
      console.warn('deleteProfile cache update failed', e);
    }
    return res;
  },
  
  // Bulk operations
  bulkUpdateProfileStatus: async (ids, status) => {
    const res = await enhancedAPI.mutate('/api/accounts/profiles/bulk/status/', { ids, status }, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    // Optimistic cache updates (works both online & offline; offline especially)
    try {
      await Promise.all(ids.map(async id => {
        const current = await offlineStorage.api.getItem(`profile_${id}`);
        if (current?.data) {
          await syncManager.cacheData('api', `profile_${id}`, { ...current.data, status });
        }
      }));
      await updateProfileFieldsInLists(null, {}); // no-op to ensure function loaded
      // Reuse updateProfileFieldsInLists for each id for clarity
      for (const id of ids) await updateProfileFieldsInLists(id, { status });
    } catch (e) { console.warn('bulkUpdateProfileStatus optimistic cache failed', e); }
    return res;
  },
  bulkDeleteProfiles: async (ids, deleteUser = false) => {
    const res = await enhancedAPI.mutate('/api/accounts/profiles/bulk/delete/', { ids, delete_user: deleteUser }, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try {
      await Promise.all(ids.map(id => offlineStorage.api.removeItem(`profile_${id}`)));
      await removeProfilesFromLists(ids);
    } catch (e) {
      console.warn('bulkDeleteProfiles cache update failed', e);
    }
    return res;
  },
  profileIds: async (params = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([k,v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') searchParams.append(k, v);
    });
    const qs = searchParams.toString();
    return enhancedAPI.get(`/api/accounts/profiles/ids/${qs ? `?${qs}` : ''}`, {
      useCache: true,
      cacheKey: `profiles_ids_${qs || 'default'}`
    });
  },
  
  // Profile utilities
  updateProfileStatus: async (profileId, status) => {
    const res = await enhancedAPI.mutate(`/api/accounts/profiles/${profileId}/status/`, { status }, 'POST', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try {
      const current = await offlineStorage.api.getItem(`profile_${profileId}`);
      const merged = { ...(current?.data || {}), status };
      await syncManager.cacheData('api', `profile_${profileId}`, merged);
  await updateProfileFieldsInLists(profileId, { status });
    } catch (e) {
      console.warn('updateProfileStatus cache update failed', e);
    }
    return res;
  },
  
  uploadProfilePicture: async (profileId, file) => {
    if (!navigator.onLine) {
      // Convert file to base64 and queue
      const base64 = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = rej;
        fr.readAsDataURL(file);
      });
      await syncManager.queueOperation({
        type: 'POST_/api/accounts/profiles/:id/picture',
        endpoint: `/api/accounts/profiles/${profileId}/picture/`,
        method: 'POST',
        data: { profile_pic: { __fileBase64: String(base64), name: file.name, type: file.type } },
        isFormData: true,
      });
      // Optimistic cache: set preview URL
      try {
        const url = typeof base64 === 'string' ? base64 : undefined;
        const current = await offlineStorage.api.getItem(`profile_${profileId}`);
        const merged = { ...(current?.data || {}), profile_pic: url };
        await syncManager.cacheData('api', `profile_${profileId}`, merged);
        await updateProfileFieldsInLists(profileId, { profile_pic: url });
      } catch (e) {
        console.warn('uploadProfilePicture optimistic cache failed (offline)', e);
      }
      return { queued: true };
    }
    const formData = new FormData();
    formData.append('profile_pic', file);
    const res = await api.post(`/api/accounts/profiles/${profileId}/picture/`, formData);
    try {
      await syncManager.cacheData('api', `profile_${profileId}`, res.data);
      await upsertProfileInLists(res.data);
    } catch (e) {
      console.warn('uploadProfilePicture cache write failed', e);
    }
    return res;
  },
  
  deleteProfilePicture: async (profileId) => {
    const res = await enhancedAPI.mutate(`/api/accounts/profiles/${profileId}/picture/delete/`, null, 'DELETE', {
      queueWhenOffline: true,
      optimisticUpdate: true,
    });
    try {
      const current = await offlineStorage.api.getItem(`profile_${profileId}`);
      const merged = { ...(current?.data || {}), profile_pic: null };
      await syncManager.cacheData('api', `profile_${profileId}`, merged);
      await updateProfileFieldsInLists(profileId, { profile_pic: null });
    } catch (e) {
      console.warn('deleteProfilePicture cache update failed', e);
    }
    return res;
  },
  
  // Send generated credentials to a newly created user via email
  // Backend should generate a temporary password, set a "must change on first login" flag, and email details
  sendGeneratedCredentials: async (profileId) => {
    // Using direct api to allow non-JSON payloads in future if needed
    const response = await api.post(`/api/accounts/profiles/${profileId}/send-credentials/`, {});
    return response.data;
  },
  
  searchUsers: async (query) => {
    return api.get(`/api/accounts/api/users/search/?q=${encodeURIComponent(query)}`);
  },
  
  // Django permissions
  checkDjangoPermissions: async (permissions) => {
    const permissionParams = permissions.map(p => `permissions=${encodeURIComponent(p)}`).join('&');
    return api.get(`/api/accounts/api/check-permissions/?${permissionParams}`);
  },
  
  getUserDjangoPermissions: async () => {
    return api.get('/api/accounts/api/user-permissions/');
  },
  
  getProfileStats: async () => {
    return enhancedAPI.get('/api/accounts/api/stats/', {
      useCache: true,
      cacheKey: 'profile_stats'
    });
  }
};

export default accountsAPI;
