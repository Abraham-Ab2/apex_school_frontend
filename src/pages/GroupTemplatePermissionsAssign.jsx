import React, { useState, useEffect, useCallback, useMemo } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { templatePermissionsAPI } from '../api/templatePermissions.js';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { groupTemplatePermissionsAPI } from '../api/groupTemplatePermissions.js';
import { accountsAPI } from '../api/accounts.js';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { ROUTES } from '../routes/routeConfig.js';
import { invalidatePermissions } from '../utils/permissionsEvents.js';

// Assignment page: pick a group (searchable) then assign/revoke multiple template permissions
const GroupTemplatePermissionsAssign = () => {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(''); // always require explicit selection
  const [groupLoading, setGroupLoading] = useState(false);

  const [categories, setCategories] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all'); // all | assigned | not_assigned
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [selected, setSelected] = useState(new Set()); // permission ids
  const [confirmModal, setConfirmModal] = useState({ open: false, mode: null }); // assign / revoke
  const [error, setError] = useState(null);
  const [assigning, setAssigning] = useState(false);
  const [permPage, setPermPage] = useState(1);
  const [permPageSize, setPermPageSize] = useState(25);
  const [sortField, setSortField] = useState('category'); // category | label | url_name | status
  const [sortDirection, setSortDirection] = useState('asc'); // asc | desc
  const [permissionsLoading, setPermissionsLoading] = useState(false);

  // Fetch groups (client-side search)
  const fetchGroups = useCallback(async () => {
    setGroupLoading(true); setError(null);
    try {
      const res = await accountsAPI.getGroups();
      const arr = Array.isArray(res) ? res : (res.results || []);
      setGroups(arr);
    } catch (e) { setError(e?.message || 'Failed to load groups'); }
    finally { setGroupLoading(false); }
  }, []);

  useEffect(() => { fetchGroups(); }, [fetchGroups]);

  // Fetch categories (once)
  useEffect(() => { (async () => {
    try {
      const cats = await (templateCategoriesAPI.list?.() || templateCategoriesAPI.choices());
      setCategories(Array.isArray(cats) ? cats : (cats.results || []));
    } catch { /* ignore */ }
  })(); }, []);

  // Fetch permissions whenever server-sortable field/direction changes (exclude 'status' which is client-only)
  useEffect(() => { (async () => {
    if (sortField === 'status') return; // handled client-side only
    setPermissionsLoading(true);
    try {
      let ordering;
      if (sortField === 'category') ordering = (sortDirection === 'asc' ? 'category' : '-category');
      else if (sortField === 'label') ordering = (sortDirection === 'asc' ? 'label' : '-label');
      else if (sortField === 'url_name') ordering = (sortDirection === 'asc' ? 'url_name' : '-url_name');
      const perms = await templatePermissionsAPI.list(ordering ? { ordering } : {});
      const permsArr = Array.isArray(perms) ? perms : (perms.results || []);
      setPermissions(permsArr);
    } catch { /* ignore */ }
    finally { setPermissionsLoading(false); }
  })(); }, [sortField, sortDirection]);

  // Fetch assignments when group selected
  const fetchAssignments = useCallback(async (gid) => {
    if (!gid) { setAssignments([]); return; }
    setLoadingPerms(true); setError(null);
    try {
      const assigns = await groupTemplatePermissionsAPI.list({ group_id: gid });
      const arr = Array.isArray(assigns) ? assigns : (assigns.results || []);
      setAssignments(arr);
      setSelected(new Set());
    } catch (e) { setError(e?.message || 'Failed to load group permissions'); }
    finally { setLoadingPerms(false); }
  }, []);
  useEffect(() => { if (selectedGroupId) fetchAssignments(selectedGroupId); }, [selectedGroupId, fetchAssignments]);

  const assignedPermissionIds = useMemo(() => new Set(assignments.map(a => a.template_permission?.id)), [assignments]);
  const filteredPermissions = useMemo(() => {
    if (!selectedGroupId) return [];
    return permissions.filter(p => {
      if (filterCategory !== 'all' && String(p.category?.id) !== String(filterCategory)) return false;
      const isAssigned = assignedPermissionIds.has(p.id);
      if (filterStatus === 'assigned' && !isAssigned) return false;
      if (filterStatus === 'not_assigned' && isAssigned) return false;
      return true;
    });
  }, [permissions, filterCategory, filterStatus, selectedGroupId, assignedPermissionIds]);

  // Reset pagination when filters or group change
  useEffect(() => { setPermPage(1); }, [filterCategory, filterStatus, selectedGroupId, permPageSize]);

  // Sorting
  const sortedPermissions = useMemo(() => {
    // For status sorting we need to sort client-side over already server-ordered list
    if (sortField !== 'status') return filteredPermissions;
    const dir = sortDirection === 'asc' ? 1 : -1;
    const arr = [...filteredPermissions].sort((a,b) => {
      const av = assignedPermissionIds.has(a.id) ? 1 : 0;
      const bv = assignedPermissionIds.has(b.id) ? 1 : 0;
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
    return arr;
  }, [filteredPermissions, sortField, sortDirection, assignedPermissionIds]);

  const totalPermPages = Math.max(1, Math.ceil(sortedPermissions.length / permPageSize));
  const pagePermissions = useMemo(() => {
    const start = (permPage - 1) * permPageSize;
    return sortedPermissions.slice(start, start + permPageSize);
  }, [sortedPermissions, permPage, permPageSize]);
  useEffect(() => { if (permPage > totalPermPages) setPermPage(1); }, [totalPermPages, permPage]);

  const selectedGroupObj = useMemo(() => groups.find(g => String(g.id) === String(selectedGroupId)), [groups, selectedGroupId]);

  const handleSort = (field) => {
    setSortField(prev => {
      if (prev === field) {
        setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
        return prev; // keep same field
      }
      setSortDirection('asc');
      return field;
    });
  };



  // Group search filter
  // Group dropdown replaces previous search-select; all groups shown once loaded.

  // Selection helpers
  const toggle = (pid) => setSelected(prev => { const n = new Set(prev); n.has(pid) ? n.delete(pid) : n.add(pid); return n; });
  const allSelected = filteredPermissions.length > 0 && selected.size === filteredPermissions.length;
  const toggleAll = () => setSelected(() => allSelected ? new Set() : new Set(filteredPermissions.map(i => i.id)));

  const requestAssign = () => setConfirmModal({ open: true, mode: 'assign' });
  const requestRevoke = () => setConfirmModal({ open: true, mode: 'revoke' });

  const performAction = async () => {
    if (!selectedGroupId) { setConfirmModal({ open: false, mode: null }); return; }
    const ids = Array.from(selected);
    if (!ids.length) { setConfirmModal({ open: false, mode: null }); return; }
    setAssigning(true);
    try {
      if (confirmModal.mode === 'assign') {
        const payload = ids.filter(id => !assignedPermissionIds.has(id)).map(pid => ({ group_id: Number(selectedGroupId), template_permission_id: pid }));
        if (payload.length) {
          console.debug('Submitting group-template bulk create payload', payload);
          await groupTemplatePermissionsAPI.bulkCreate(payload);
        } else {
          console.debug('No new mappings to create (all already assigned)');
        }
      } else if (confirmModal.mode === 'revoke') {
        // find mapping ids
        const mappingIds = assignments.filter(a => selected.has(a.template_permission?.id)).map(a => a.id);
        if (mappingIds.length) await groupTemplatePermissionsAPI.bulkDelete(mappingIds);
      }
      await fetchAssignments(selectedGroupId);
  // Invalidate permissions so sidebars (current session) refresh immediately
  invalidatePermissions({ source: 'group-template-assignment', group_id: Number(selectedGroupId) });
    } catch (e) {
      // Surface backend validation errors (e.response?.data) if available
      console.error('Bulk action error', e?.response?.data || e);
      const detail = e?.response?.data?.detail || e?.response?.data || e?.message;
      alert(detail ? (typeof detail === 'string' ? detail : JSON.stringify(detail)) : 'Operation failed');
    }
    finally { setAssigning(false); setConfirmModal({ open: false, mode: null }); }
  };

  return (
    <MainLayout title="Group Permission Assignment">
      <div className="mx-auto w-full max-w-7xl px-3 py-5 space-y-6">
        {/* Group selector */}
        <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-4 space-y-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:gap-4">
            <div className="flex-1 min-w-[240px]">
              <label className="block text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-1">Select Group</label>
              <select
                value={selectedGroupId}
                onChange={e => setSelectedGroupId(e.target.value)}
                disabled={groupLoading}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:text-neutral-100 disabled:opacity-50"
              >
                <option value="">-- Choose a Group --</option>
                {groups.map(g => (
                  <option key={g.id} value={g.id}>{g.name || `Group ${g.id}`}</option>
                ))}
              </select>
              {groupLoading && <div className="mt-1 text-xs text-neutral-500">Loading groups…</div>}
            </div>
            <div className="flex flex-wrap gap-2 items-center">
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
              <div className="flex flex-col gap-1 mt-4 md:mt-0">
                <span className="text-xs text-neutral-500 dark:text-neutral-400">{selected.size} selected</span>
                <div className="flex gap-2">
                  <button onClick={() => setSelected(new Set())} disabled={!selected.size} className="px-3 py-1.5 rounded-md bg-neutral-200 dark:bg-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-100 disabled:opacity-40">Reset</button>
                </div>
              </div>
              {selectedGroupId && selected.size>0 && (
                <div className="flex gap-2 mt-4 md:mt-6">
                  <button onClick={requestAssign} disabled={assigning} className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium disabled:opacity-50">Assign</button>
                  <button onClick={requestRevoke} disabled={assigning} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50">Revoke</button>
                </div>
              )}
            </div>
          </div>
          {selectedGroupId && (
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Showing permissions for <span className="font-medium text-neutral-700 dark:text-neutral-200">{selectedGroupObj?.name || `Group ${selectedGroupId}`}</span> ({filteredPermissions.length} total)</div>
          )}
          {error && <div className="mt-2 rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-900/20 dark:text-red-200">{error}</div>}
        </div>

        {/* Permissions table (styled like UserManagement DataTable) */}
        <div className="hidden md:block">
          <div className="relative overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm md:shadow lg:shadow-sm md:ring-1 ring-neutral-100/60 dark:ring-0 themed-scrollbar">
            <table className="min-w-full table-fixed align-middle text-[13px] lg:text-sm">
              <thead className="bg-gradient-to-b from-primary-50/90 to-primary-100/40 dark:from-neutral-700 dark:to-neutral-700/80 border-b border-primary-100/70 dark:border-neutral-600 sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-primary-50/80 dark:supports-[backdrop-filter]:bg-neutral-700/85">
                <tr>
                  <th className="w-10 min-w-[2.5rem] px-4 py-3 text-left align-middle">
                    <input
                      type="checkbox"
                      disabled={!selectedGroupId || !filteredPermissions.length}
                      checked={!!selectedGroupId && allSelected}
                      onChange={toggleAll}
                      className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
                    />
                  </th>
                  {['category','label','url_name','status'].map(col => {
                    const labelMap = { category: 'Category', label: 'Permission', url_name: 'URL Name', status: 'Status' };
                    const sortable = true;
                    const active = sortField === col;
                    const ariaSort = active ? (sortDirection === 'desc' ? 'descending' : 'ascending') : 'none';
                    const handleClick = () => handleSort(col);
                    return (
                      <th
                        key={col}
                        scope="col"
                        aria-sort={ariaSort}
                        className="px-4 xl:px-5 py-3 text-left text-[10px] tracking-wide font-semibold uppercase text-primary-700 dark:text-neutral-100 group select-none"
                      >
                        {sortable ? (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={handleClick}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); } }}
                            aria-label={`Sort by ${labelMap[col]}`}
                            className="inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span className="flex items-center gap-1">
                              <span className="whitespace-nowrap">{labelMap[col]}</span>
                              <span className="flex flex-col text-[9px] leading-[9px] text-primary-500/70 group-hover:text-primary-600 dark:text-primary-300/70 dark:group-hover:text-primary-300">
                                <span className={`${active && sortDirection === 'asc' ? 'opacity-100 text-primary-600 dark:text-primary-300' : 'opacity-30'}`}>▲</span>
                                <span className={`${active && sortDirection === 'desc' ? 'opacity-100 text-primary-600 dark:text-primary-300' : 'opacity-30'}`}>▼</span>
                              </span>
                            </span>
                          </span>
                        ) : (
                          labelMap[col]
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-700/80">
                {(!selectedGroupId) && (
                  <tr><td colSpan={5} className="text-center py-8 text-neutral-600 dark:text-neutral-300">Select a group to view permissions.</td></tr>
                )}
                {selectedGroupId && (loadingPerms || permissionsLoading) && (
                  <tr><td colSpan={5} className="text-center py-8"><span className="inline-block h-5 w-5 mr-2 align-[-0.125em] animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500 dark:border-t-primary-400" />Loading...</td></tr>
                )}
                {selectedGroupId && !loadingPerms && !permissionsLoading && filteredPermissions.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-8 text-neutral-600 dark:text-neutral-300">No permissions found.</td></tr>
                )}
                {selectedGroupId && !loadingPerms && !permissionsLoading && pagePermissions.map(p => {
                  const assigned = assignedPermissionIds.has(p.id);
                  return (
                    <tr key={p.id} className={`align-middle transition-colors even:bg-neutral-50/70 dark:even:bg-neutral-800/40 hover:bg-primary-50/70 dark:hover:bg-neutral-700/60 ${assigned ? 'bg-green-50 dark:bg-green-900/20' : ''}`}>
                      <td className="px-4 py-3 text-left align-middle">
                        <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150" />
                      </td>
                      <td className="px-4 xl:px-5 py-3 text-left align-top text-neutral-700 dark:text-neutral-200 font-medium">{p.category?.label || p.category?.category}</td>
                      <td className="px-4 xl:px-5 py-3 text-left align-top text-neutral-900 dark:text-neutral-100 font-semibold">{p.label}</td>
                      <td className="px-4 xl:px-5 py-3 text-left align-top text-neutral-700 dark:text-neutral-200">{p.url_name}</td>
                      <td className="px-4 xl:px-5 py-3 text-left align-top">{assigned ? <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-800/30 dark:text-green-200">Assigned</span> : <span className="inline-flex items-center rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-600 dark:text-neutral-200">Not Assigned</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile simple list (fallback) */}
        <div className="md:hidden space-y-2">
          {!selectedGroupId && <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-600 dark:text-neutral-300">Select a group to view permissions.</div>}
          {selectedGroupId && (loadingPerms || permissionsLoading) && <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500 dark:border-t-primary-400"/> Loading...</div>}
          {selectedGroupId && !loadingPerms && !permissionsLoading && filteredPermissions.length === 0 && <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-600 dark:text-neutral-300">No permissions found.</div>}
          {selectedGroupId && !loadingPerms && !permissionsLoading && pagePermissions.map(p => {
            const assigned = assignedPermissionIds.has(p.id);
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
                <div className="ml-3 shrink-0">{assigned ? <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-800 dark:bg-green-800/30 dark:text-green-200">Assigned</span> : <span className="inline-flex items-center rounded-full bg-neutral-200 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:bg-neutral-600 dark:text-neutral-200">Not Assigned</span>}</div>
              </div>
            );
          })}
        </div>

  {selectedGroupId && !loadingPerms && filteredPermissions.length > 0 && (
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
        message={confirmModal.mode === 'assign' ? `Assign ${selected.size} selected permissions to group?` : `Revoke ${selected.size} selected permissions from group?`}
        onConfirm={performAction}
        confirmText={confirmModal.mode === 'assign' ? 'Assign' : 'Revoke'}
        confirmButtonClass={confirmModal.mode === 'assign' ? 'bg-primary-600 hover:bg-primary-700' : 'bg-red-600 hover:bg-red-700'}
      />
    </MainLayout>
  );
};

export default GroupTemplatePermissionsAssign;
