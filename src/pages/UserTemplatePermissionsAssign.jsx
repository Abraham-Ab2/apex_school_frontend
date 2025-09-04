import React, { useState, useEffect, useCallback, useMemo } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { templatePermissionsAPI } from '../api/templatePermissions.js';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { userTemplatePermissionsAPI } from '../api/userTemplatePermissions.js';
import { accountsAPI } from '../api/accounts.js';
import { permissionsAPI } from '../api/permissions.js';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import InfoModal from '../components/ui/InfoModal.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { ROUTES } from '../routes/routeConfig.js';
import { useParams } from 'react-router-dom';
import { invalidatePermissions } from '../utils/permissionsEvents.js';
import UserAsyncSelect from '../components/users/UserAsyncSelect.jsx';

// Assignment page: pick a user (search async) then assign/revoke multiple template permissions
const UserTemplatePermissionsAssign = () => {
  const { id: routeUserId } = useParams();
  // Removed unused authUser after back button removal.

  // Selected profile (explicit) – if none yet and route param valid numeric, load that profile once.
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [preloadError, setPreloadError] = useState(null);

  // Permissions + categories
  const [categories, setCategories] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [groupDerivedPermissionIds, setGroupDerivedPermissionIds] = useState(new Set()); // permissions granted via groups
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all'); // all | assigned | not_assigned
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [selected, setSelected] = useState(new Set()); // permission ids
  const [confirmModal, setConfirmModal] = useState({ open: false, mode: null }); // assign / revoke
  const [infoModal, setInfoModal] = useState({ open: false, message: '', list: [] });
  const [error, setError] = useState(null);
  const [assigning, setAssigning] = useState(false);
  const [permPage, setPermPage] = useState(1);
  const [permPageSize, setPermPageSize] = useState(25);
  const [sortField, setSortField] = useState('category'); // category | label | url_name | status
  const [sortDirection, setSortDirection] = useState('asc'); // asc | desc

  // Preload profile if route param exists and not selected yet
  useEffect(() => {
    (async () => {
      if (!routeUserId || selectedProfile) return;
      if (routeUserId === ':id') return; // wait for proper id via selection or auth
      if (!/^[0-9]+$/.test(routeUserId)) return;
      try {
        const prof = await accountsAPI.getProfile(routeUserId);
        setSelectedProfile(prof);
      } catch (e) {
        setPreloadError(e?.response?.data?.detail || e.message || 'Failed to load user');
      }
    })();
  }, [routeUserId, selectedProfile]);

  // Categories once
  useEffect(() => { (async () => { try { const cats = await (templateCategoriesAPI.list?.() || templateCategoriesAPI.choices()); setCategories(Array.isArray(cats) ? cats : (cats.results || [])); } catch {/* ignore */} })(); }, []);

  // Fetch permissions when sort changes (server ordering except status)
  useEffect(() => { (async () => {
    if (sortField === 'status') return; // client sort only
    setPermissionsLoading(true);
    try {
      let ordering;
      if (sortField === 'category') ordering = (sortDirection === 'asc' ? 'category' : '-category');
      else if (sortField === 'label') ordering = (sortDirection === 'asc' ? 'label' : '-label');
      else if (sortField === 'url_name') ordering = (sortDirection === 'asc' ? 'url_name' : '-url_name');
      const perms = await templatePermissionsAPI.list(ordering ? { ordering } : {});
      const permsArr = Array.isArray(perms) ? perms : (perms.results || []);
      setPermissions(permsArr);
    } catch {/* ignore */}
    finally { setPermissionsLoading(false); }
  })(); }, [sortField, sortDirection]);

  const selectedProfileId = selectedProfile?.id; // profile PK
  const selectedUserId = selectedProfile?.user?.id; // underlying auth user PK

  // Fetch assignments when profile selected
  const fetchAssignments = useCallback(async (uid) => {
    if (!uid) { setAssignments([]); return; }
    setLoadingPerms(true); setError(null);
    try {
      const assigns = await userTemplatePermissionsAPI.list({ user_id: uid });
      const arr = Array.isArray(assigns) ? assigns : (assigns.results || []);
      setAssignments(arr);
      setSelected(new Set());
    } catch (e) { setError(e?.message || 'Failed to load user assignments'); }
    finally { setLoadingPerms(false); }
  }, []);
  useEffect(() => { if (selectedUserId) fetchAssignments(selectedUserId); }, [selectedUserId, fetchAssignments]);

  // Fetch combined (direct + group) permissions so group-inherited show as Assigned.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!selectedProfileId) { setGroupDerivedPermissionIds(new Set()); return; }
      try {
        // Backend aggregate endpoint expects the Django auth user id, not profile id
        const aggregateUserId = selectedProfile?.user?.id || selectedProfileId;
        const agg = await permissionsAPI.getUserPermissions(aggregateUserId);
        const byCat = agg?.permissions_by_category || {};
        const gSet = new Set();
  const srcMap = {}; // retained for potential future UI distinctions
        Object.values(byCat).forEach(list => {
          (list||[]).forEach(p => {
            if (!p || p.id == null) return;
            if (p.source === 'group' || p.source === 'user_group') gSet.add(p.id);
            srcMap[p.id] = p.source; // 'user' | 'group' | 'user_group'
          });
        });
  if (!cancelled) { setGroupDerivedPermissionIds(gSet); }
  } catch { /* silent 404 (wrong id) */ }
    })();
    return () => { cancelled = true; };
  }, [selectedProfileId, selectedProfile]);

  const assignedPermissionIds = useMemo(() => {
    const s = new Set(assignments.map(a => a.template_permission?.id));
    groupDerivedPermissionIds.forEach(id => s.add(id));
    return s;
  }, [assignments, groupDerivedPermissionIds]);
  // Direct only (used to determine label preference)
  const directAssignedIds = useMemo(() => new Set(assignments.map(a => a.template_permission?.id)), [assignments]);
  const filteredPermissions = useMemo(() => {
    if (!selectedProfileId) return [];
    return permissions.filter(p => {
      if (filterCategory !== 'all' && String(p.category?.id) !== String(filterCategory)) return false;
      const isAssigned = assignedPermissionIds.has(p.id);
      if (filterStatus === 'assigned' && !isAssigned) return false;
      if (filterStatus === 'not_assigned' && isAssigned) return false;
      return true;
    });
  }, [permissions, filterCategory, filterStatus, selectedProfileId, assignedPermissionIds]);

  // Reset pagination when filters or profile change
  useEffect(() => { setPermPage(1); }, [filterCategory, filterStatus, selectedProfileId, permPageSize]);

  // Sorting (status client-side)
  const sortedPermissions = useMemo(() => {
    if (sortField !== 'status') return filteredPermissions;
    const dir = sortDirection === 'asc' ? 1 : -1;
    return [...filteredPermissions].sort((a,b) => {
      const av = assignedPermissionIds.has(a.id) ? 1 : 0;
      const bv = assignedPermissionIds.has(b.id) ? 1 : 0;
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
  }, [filteredPermissions, sortField, sortDirection, assignedPermissionIds]);

  const totalPermPages = Math.max(1, Math.ceil(sortedPermissions.length / permPageSize));
  const pagePermissions = useMemo(() => {
    const start = (permPage - 1) * permPageSize;
    return sortedPermissions.slice(start, start + permPageSize);
  }, [sortedPermissions, permPage, permPageSize]);
  useEffect(() => { if (permPage > totalPermPages) setPermPage(1); }, [totalPermPages, permPage]);

  const handleSort = (field) => {
    setSortField(prev => {
      if (prev === field) {
        setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
        return prev;
      }
      setSortDirection('asc');
      return field;
    });
  };

  // Selection helpers
  const toggle = (pid) => setSelected(prev => { const n = new Set(prev); n.has(pid) ? n.delete(pid) : n.add(pid); return n; });
  const allSelected = filteredPermissions.length > 0 && selected.size === filteredPermissions.length;
  const toggleAll = () => setSelected(() => allSelected ? new Set() : new Set(filteredPermissions.map(i => i.id)));

  const requestAssignModal = () => setConfirmModal({ open: true, mode: 'assign' });
  const requestRevokeModal = () => {
    // Determine if selection contains ONLY inherited group permissions (no direct) or mixture.
    // We disallow revoking permissions that are only inherited (not directly assigned).
    const inheritedOnly = Array.from(selected).filter(id => !directAssignedIds.has(id));
    if (inheritedOnly.length) {
      // Show modal explaining cannot revoke inherited permissions; list a few names.
      const inheritedNames = permissions.filter(p => inheritedOnly.includes(p.id)).map(p => p.label);
      setInfoModal({
        open: true,
        message: 'Some selected permissions are inherited from the user\'s group membership and cannot be revoked here. To remove them, unassign the permission from the group or remove the user from that group.',
        list: inheritedNames
      });
      return;
    }
    setConfirmModal({ open: true, mode: 'revoke' });
  };

  const performAction = async () => {
    if (!selectedProfileId) { setConfirmModal({ open: false, mode: null }); return; }
    const ids = Array.from(selected);
    if (!ids.length) { setConfirmModal({ open: false, mode: null }); return; }
    setAssigning(true);
    try {
      if (confirmModal.mode === 'assign') {
        // Use the underlying auth user id (profile.user.id) if available; fallback to profile id
        const targetUserId = selectedUserId || selectedProfileId;
        // Only include permissions not already directly assigned (group-only inheritance is allowed to be directly assigned to upgrade to direct)
        const directAssignedSet = new Set(assignments.map(a => a.template_permission?.id));
        const payload = ids.filter(id => !directAssignedSet.has(id)).map(pid => ({ user_id: Number(targetUserId), template_permission_id: pid }));
        if (!payload.length) {
          console.debug('UserTemplatePermissionsAssign: no new direct assignments (all already direct)');
        } else {
          console.debug('UserTemplatePermissionsAssign: bulkCreate payload', payload);
          await userTemplatePermissionsAPI.bulkCreate(payload);
        }
      } else if (confirmModal.mode === 'revoke') {
        const mappingIds = assignments.filter(a => selected.has(a.template_permission?.id)).map(a => a.id);
        if (mappingIds.length) await userTemplatePermissionsAPI.bulkDelete(mappingIds);
      }
      await fetchAssignments(selectedUserId || selectedProfileId);
      invalidatePermissions({ source: 'user-template-assignment', user_id: Number(selectedUserId || selectedProfileId) });
    } catch (e) {
      const detailObj = e?.response?.data;
      console.error('Bulk user-template permission action error', detailObj || e);
      const detail = detailObj?.detail || detailObj || e?.message;
      alert(detail ? (typeof detail === 'string' ? detail : JSON.stringify(detail)) : 'Operation failed');
    }
    finally { setAssigning(false); setConfirmModal({ open: false, mode: null }); }
  };

  // Back button removed per request.

  return (
    <MainLayout title="User Permission Assignment">
      <div className="mx-auto w-full  space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100">Individual User Permissions Management</h1>
        </header>
        <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-4 space-y-4">
          <div className="flex flex-col md:flex-row flex-wrap gap-4 md:gap-6 items-start justify-center text-center md:text-left">
            <div className="min-w-[260px]">
              <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-1">Select User</label>
              <UserAsyncSelect
                value={selectedProfile}
                onChange={(p) => setSelectedProfile(p)}
                placeholder="Search & select user..."
                className="w-full"
              />
              {preloadError && <div className="mt-1 text-xs text-red-600 dark:text-red-400">{preloadError}</div>}
              {!selectedProfile && <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">Choose a user to view and assign template permissions.</div>}
            </div>
            <div className="flex flex-wrap gap-4 items-end justify-center">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-1">Category Filter</label>
                <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100">
                  <option value="all">All Categories</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.label || c.category || c.Category}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-1">Status Filter</label>
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100">
                  <option value="all">All</option>
                  <option value="assigned">Assigned</option>
                  <option value="not_assigned">Not Assigned</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500 dark:text-neutral-400">{selected.size} selected</span>
                <div className="flex gap-2">
                  <button onClick={() => setSelected(new Set())} disabled={!selected.size} className="px-3 py-1.5 rounded-md bg-neutral-200 dark:bg-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-100 disabled:opacity-40">Reset</button>
                </div>
              </div>
              {selectedProfileId && selected.size>0 && (
                <div className="flex gap-2">
                  <button onClick={requestAssignModal} disabled={assigning} className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium disabled:opacity-50">Assign</button>
                  <button onClick={requestRevokeModal} disabled={assigning} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50">Revoke</button>
                </div>
              )}
              {/* Back to User Permissions button removed */}
            </div>
          </div>
          {selectedProfileId && (
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Showing permissions for <span className="font-medium text-neutral-700 dark:text-neutral-200">{(() => { const fn = selectedProfile?.first_name || selectedProfile?.user?.first_name; const ln = selectedProfile?.last_name || selectedProfile?.user?.last_name; const full = [fn, ln].filter(Boolean).join(' ').trim(); return full || selectedProfile?.user?.username || selectedProfile?.username || `User #${selectedProfileId}`; })()}</span> ({filteredPermissions.length} total)</div>
          )}
          {error && <div className="mt-2 rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-900/20 dark:text-red-200">{error}</div>}
        </div>

        {/* Permissions table */}
        <div className="hidden md:block">
          <div className="relative overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm md:shadow lg:shadow-sm md:ring-1 ring-neutral-100/60 dark:ring-0 themed-scrollbar">
            <table className="min-w-full table-fixed align-middle text-[13px] lg:text-sm">
              <thead className="bg-gradient-to-b from-primary-50/90 to-primary-100/40 dark:from-neutral-700 dark:to-neutral-700/80 border-b border-primary-100/70 dark:border-neutral-600 sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-primary-50/80 dark:supports-[backdrop-filter]:bg-neutral-700/85">
                <tr>
                  <th className="w-10 min-w-[2.5rem] px-4 py-3 text-left align-middle">
                    <input
                      type="checkbox"
                      disabled={!selectedProfileId || !filteredPermissions.length}
                      checked={!!selectedProfileId && allSelected}
                      onChange={toggleAll}
                      className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
                    />
                  </th>
                  {['category','label','url_name','status'].map(col => {
                    const labelMap = { category: 'Category', label: 'Permission', url_name: 'URL Name', status: 'Status' };
                    const active = sortField === col;
                    const ariaSort = active ? (sortDirection === 'desc' ? 'descending' : 'ascending') : 'none';
                    const handleClick = () => handleSort(col);
                    return (
                      <th key={col} scope="col" aria-sort={ariaSort} className="px-4 xl:px-5 py-3 text-left text-[10px] tracking-wide font-semibold uppercase text-primary-700 dark:text-neutral-100 group select-none">
                        <span role="button" tabIndex={0} onClick={handleClick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); } }} aria-label={`Sort by ${labelMap[col]}`} className="inline-flex items-center gap-1.5 cursor-pointer">
                          <span className="flex items-center gap-1">
                            <span className="whitespace-nowrap">{labelMap[col]}</span>
                            <span className="flex flex-col text-[9px] leading-[9px] text-primary-500/70 group-hover:text-primary-600 dark:text-primary-300/70 dark:group-hover:text-primary-300">
                              <span className={`${active && sortDirection === 'asc' ? 'opacity-100 text-primary-600 dark:text-primary-300' : 'opacity-30'}`}>▲</span>
                              <span className={`${active && sortDirection === 'desc' ? 'opacity-100 text-primary-600 dark:text-primary-300' : 'opacity-30'}`}>▼</span>
                            </span>
                          </span>
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-700/80">
                {(!selectedProfileId) && (
                  <tr><td colSpan={5} className="text-center py-8 text-neutral-600 dark:text-neutral-300">Select a user to view permissions.</td></tr>
                )}
                {selectedProfileId && (loadingPerms || permissionsLoading) && (
                  <tr><td colSpan={5} className="text-center py-8"><span className="inline-block h-5 w-5 mr-2 align-[-0.125em] animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500 dark:border-t-primary-400" />Loading...</td></tr>
                )}
                {selectedProfileId && !loadingPerms && !permissionsLoading && filteredPermissions.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-8 text-neutral-600 dark:text-neutral-300">No permissions found.</td></tr>
                )}
                {selectedProfileId && !loadingPerms && !permissionsLoading && pagePermissions.map(p => {
                  const assigned = assignedPermissionIds.has(p.id);
                  const isDirect = directAssignedIds.has(p.id);
                  const badge = !assigned
                    ? <span className="inline-flex items-center rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-600 dark:text-neutral-200">Not Assigned</span>
                    : isDirect
                      ? <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-800/30 dark:text-green-200">Assigned (Direct)</span>
                      : <span className="inline-flex items-center rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800 dark:bg-indigo-800/30 dark:text-indigo-200" title="Inherited via group">Inherited (Group)</span>;
                  return (
                    <tr key={p.id} className={`align-middle transition-colors even:bg-neutral-50/70 dark:even:bg-neutral-800/40 hover:bg-primary-50/70 dark:hover:bg-neutral-700/60 ${assigned ? 'bg-green-50 dark:bg-green-900/20' : ''}`}>
                      <td className="px-4 py-3 text-left align-middle">
                        <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150" />
                      </td>
                      <td className="px-4 xl:px-5 py-3 text-left align-top text-neutral-700 dark:text-neutral-200 font-medium">{p.category?.label || p.category?.category}</td>
                      <td className="px-4 xl:px-5 py-3 text-left align-top text-neutral-900 dark:text-neutral-100 font-semibold">{p.label}</td>
                      <td className="px-4 xl:px-5 py-3 text-left align-top text-neutral-700 dark:text-neutral-200">{p.url_name}</td>
                      <td className="px-4 xl:px-5 py-3 text-left align-top">{badge}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile list */}
        <div className="md:hidden space-y-2">
          {!selectedProfileId && <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-600 dark:text-neutral-300">Select a user to view permissions.</div>}
          {selectedProfileId && (loadingPerms || permissionsLoading) && <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500 dark:border-t-primary-400"/> Loading...</div>}
          {selectedProfileId && !loadingPerms && !permissionsLoading && filteredPermissions.length === 0 && <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-600 dark:text-neutral-300">No permissions found.</div>}
          {selectedProfileId && !loadingPerms && !permissionsLoading && pagePermissions.map(p => {
            const assigned = assignedPermissionIds.has(p.id);
            const isDirect = directAssignedIds.has(p.id);
            const badge = !assigned
              ? <span className="inline-flex items-center rounded-full bg-neutral-200 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:bg-neutral-600 dark:text-neutral-200">Not Assigned</span>
              : isDirect
                ? <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-800 dark:bg-green-800/30 dark:text-green-200">Assigned (Direct)</span>
                : <span className="inline-flex items-center rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-800/30 dark:text-indigo-200" title="Inherited via group">Inherited (Group)</span>;
            return (
              <div key={p.id} className={`p-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 flex items-center justify-between ${assigned ? 'ring-1 ring-green-200 dark:ring-green-700/40' : ''}`}>
                <div className="flex items-start gap-3">
                  <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="mt-0.5 form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150" />
                  <div>
                    <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{p.label}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">{p.category?.label || p.category?.category}</div>
                    <div className="text-[11px] text-neutral-400 dark:text-neutral-500">{p.url_name}</div>
                  </div>
                </div>
                <div className="ml-3 shrink-0">{badge}</div>
              </div>
            );
          })}
        </div>

        {selectedProfileId && !loadingPerms && filteredPermissions.length > 0 && (
          <div className="mt-3 flex justify-end">
            <Pagination
              page={permPage}
              totalPages={totalPermPages}
              pageSize={permPageSize}
              pageSizeOptions={[10,25,50,100,200]}
              totalCount={filteredPermissions.length}
              itemCountOnPage={pagePermissions.length}
              onPageChange={setPermPage}
              onPageSizeChange={(sz) => { setPermPageSize(sz); setPermPage(1); }}
              className="shadow-none bg-transparent p-0"
            />
          </div>
        )}

      </div>
      <ConfirmationModal
        isOpen={confirmModal.open}
        onClose={() => setConfirmModal({ open: false, mode: null })}
        title={confirmModal.mode === 'assign' ? 'Assign Permissions' : 'Revoke Permissions'}
        message={confirmModal.mode === 'assign' ? `Assign ${selected.size} selected permissions to user?` : `Revoke ${selected.size} selected permissions from user?`}
        onConfirm={performAction}
        confirmText={confirmModal.mode === 'assign' ? 'Assign' : 'Revoke'}
        confirmButtonClass={confirmModal.mode === 'assign' ? 'bg-primary-600 hover:bg-primary-700' : 'bg-red-600 hover:bg-red-700'}
      />
      <InfoModal
        isOpen={infoModal.open}
        onClose={() => setInfoModal({ open: false, message: '', list: [] })}
        title="Inherited Permissions"
        message={infoModal.message}
        listItems={infoModal.list}
      />
    </MainLayout>
  );
};

export default UserTemplatePermissionsAssign;
