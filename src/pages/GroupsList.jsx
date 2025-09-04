import React, { useEffect, useMemo, useState, useRef } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { accountsAPI } from '../api/accounts.js';
import DataTable from '../components/ui/DataTable.jsx';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import InfoModal from '../components/ui/InfoModal.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';
import { syncManager } from '../utils/syncManager.js';
import { singularizeGroupName } from '../utils/roleGroupNaming.js';

// Groups management similar to RolesList (CRUD + bulk)
const GroupsList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'name');
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));
  const [pageSize, setPageSize] = useState(() => { try { return parseInt(localStorage.getItem('groups_page_size') || '20', 10) || 20; } catch { return 20; }});
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [deleteModal, setDeleteModal] = useState({ open: false, id: null, name: '' });
  const [deleteImpact, setDeleteImpact] = useState('');
  const [blockedModal, setBlockedModal] = useState({ open: false, name: '', members: 0 });
  const [bulkModal, setBulkModal] = useState(false);
  const [bulkImpact, setBulkImpact] = useState('');
  const [bulkImpactLoading, setBulkImpactLoading] = useState(false);
  // Bulk blocked (contains groups with members) modal
  const [bulkBlockedModal, setBulkBlockedModal] = useState({ open: false, items: [] }); // items: [{name, members}]
  const [creating, setCreating] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: '' });
  const [creatingError, setCreatingError] = useState(null);
  const [creatingLoading, setCreatingLoading] = useState(false);
  const [impactLoading, setImpactLoading] = useState(false);
  // Caches to avoid re-fetching same impact repeatedly
  const singleImpactCacheRef = useRef(new Map()); // key: groupId -> message
  const bulkImpactCacheRef = useRef(new Map()); // key: sorted ids key -> message

  useEffect(() => {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (ordering !== 'name') sp.set('ordering', ordering);
    if (page !== 1) sp.set('page', String(page));
    if (pageSize !== 20) sp.set('page_size', String(pageSize));
    setSearchParams(sp, { replace: true });
  }, [search, ordering, page, pageSize, setSearchParams]);

  useEffect(() => { try { localStorage.setItem('groups_page_size', String(pageSize)); } catch { /* ignore persist error */ } }, [pageSize]);

  const fetchGroups = async () => {
    setLoading(true); setError(null);
    try {
      const res = await accountsAPI.getGroups();
      const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
      setGroups(list || []);
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Failed to load groups');
    } finally { setLoading(false); }
  };
  useEffect(() => { fetchGroups(); }, []);

  useEffect(() => {
    const handler = (status) => {
      if (status === 'syncComplete') {
        const hasPending = groups.some(g => g._pendingCreate || g._pendingUpdate || g._offline);
        if (hasPending) fetchGroups();
      }
    };
    syncManager.onNetworkChange(handler);
  }, [groups]);

  const filtered = useMemo(() => groups.filter(g => {
    if (!search) return true;
    const s = search.toLowerCase();
    return g.name?.toLowerCase().includes(s);
  }), [groups, search]);
  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (ordering.startsWith('-')) {
      const field = ordering.slice(1);
      arr.sort((a,b) => String(b[field]||'').localeCompare(String(a[field]||'')));
    } else {
      arr.sort((a,b) => String(a[ordering]||'').localeCompare(String(b[ordering]||'')));
    }
    return arr;
  }, [filtered, ordering]);
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, page, pageSize]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));

  const toggleRow = (id) => {
    setSelected(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };
  const toggleAllOnPage = () => {
    const ids = paged.map(g => g.id);
    setSelected(prev => {
      const next = new Set(prev);
      const allSelected = ids.every(id => next.has(id));
      ids.forEach(id => { if (allSelected) next.delete(id); else next.add(id); });
      return next;
    });
  };

  const requestDelete = (group) => {
    const members = group.users_count ?? 0;
    if (members > 0) {
      setBlockedModal({ open: true, name: group.name, members });
      return;
    }
    setDeleteModal({ open: true, id: group.id, name: group.name });
    setDeleteImpact('');
    // Use cache if available
    const cached = singleImpactCacheRef.current.get(group.id);
    if (cached) {
      setDeleteImpact(cached);
      return;
    }
    setImpactLoading(true);
    computeGroupDeleteImpact(group);
  };
  const confirmDelete = async () => {
    if (!deleteModal.id) return;
    try {
      await accountsAPI.deleteGroup(deleteModal.id);
      setGroups(g => g.filter(x => x.id !== deleteModal.id));
    } catch (e) { alert(e?.response?.data?.error || e.message || 'Delete failed'); }
  finally { setDeleteModal({ open: false, id: null, name: '' }); setDeleteImpact(''); }
  };

  const bulkDelete = async () => {
    const ids = Array.from(selected);
    if (!ids.length) return;
    try {
      await accountsAPI.bulkDeleteGroups(ids, false);
      setGroups(g => g.filter(x => !ids.includes(x.id)));
      setSelected(new Set());
      setBulkModal(false);
    } catch (e) { alert(e?.response?.data?.error || e.message || 'Bulk delete failed'); }
  };

  const computeGroupDeleteImpact = async (group) => {
    try {
      // Prefer backend precomputed impact endpoint
      if (group.id != null && accountsAPI.getGroupDeleteImpact) {
        const data = await accountsAPI.getGroupDeleteImpact(group.id);
        const payload = data?.data || data; // axios vs fetch style
        const roleInfo = payload?.corresponding_role;
        if (!roleInfo) {
          const msg = `Deleting group "${group.name}" will remove only the group (no matching role found).`;
          singleImpactCacheRef.current.set(group.id, msg);
          setDeleteImpact(msg);
        } else if (roleInfo.will_delete) {
          const msg = `Deleting group "${group.name}" will also delete its corresponding role "${roleInfo.role}" (no profiles).`;
          singleImpactCacheRef.current.set(group.id, msg);
          setDeleteImpact(msg);
        } else {
          const msg = `Deleting group "${group.name}" will NOT delete role "${roleInfo.role}" because it has ${roleInfo.profiles_count} profile${roleInfo.profiles_count === 1 ? '' : 's'}.`;
          singleImpactCacheRef.current.set(group.id, msg);
          setDeleteImpact(msg);
        }
        return;
      }
      // Fallback legacy client-side computation
      const singular = singularizeGroupName(group.name);
      if (!singular) return;
      const res = await accountsAPI.getRoles?.();
      const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
      const match = (list || []).find(r => (r.role || '').toLowerCase() === singular.toLowerCase());
      if (!match) {
        const msg = `Deleting group "${group.name}" will remove only the group (no matching role found).`;
        singleImpactCacheRef.current.set(group.id, msg);
        setDeleteImpact(msg);
        return;
      }
      const userCount = match.users_count ?? match.user_count ?? match.members_count ?? 0;
      if (userCount === 0) {
        const msg = `Deleting group "${group.name}" will also delete its corresponding role "${singular}" (no users assigned).`;
        singleImpactCacheRef.current.set(group.id, msg);
        setDeleteImpact(msg);
      } else {
        const msg = `Deleting group "${group.name}" will NOT delete role "${singular}" because it has ${userCount} user${userCount === 1 ? '' : 's'}.`;
        singleImpactCacheRef.current.set(group.id, msg);
        setDeleteImpact(msg);
      }
    } catch {
      setDeleteImpact(`Deleting group "${group.name}" may also delete its corresponding role if it has no users.`);
    } finally { setImpactLoading(false); }
  };

  // Bulk impact summary effect
  useEffect(() => {
    const compute = async () => {
      if (!bulkModal || selected.size === 0) { setBulkImpact(''); return; }
      setBulkImpactLoading(true);
      try {
        const key = Array.from(selected).sort().join(',');
        const cached = bulkImpactCacheRef.current.get(key);
        if (cached) { setBulkImpact(cached); return; }
        if (accountsAPI.getBulkGroupDeleteImpact) {
          const ids = Array.from(selected);
          const resp = await accountsAPI.getBulkGroupDeleteImpact(ids);
          const payload = resp?.data || resp;
          const results = payload?.results || [];
          const deletable = [];
          const retained = [];
          results.forEach(r => {
            if (r.role && r.role.will_delete) deletable.push(r.role.role);
            else if (r.role && !r.role.will_delete) retained.push({ role: r.role.role, profiles: r.role.profiles_count });
          });
          const parts = [];
          if (deletable.length) parts.push(`${deletable.length} role(s) will also be deleted (${deletable.slice(0,5).map(n=>`"${n}"`).join(', ')}${deletable.length>5?'…':''}).`);
            if (retained.length) parts.push(`${retained.length} role(s) kept due to profiles (${retained.slice(0,5).map(o=>`"${o.role}"(${o.profiles})`).join(', ')}${retained.length>5?'…':''}).`);
          const msg = parts.join(' ');
          bulkImpactCacheRef.current.set(key, msg);
          setBulkImpact(msg);
          return;
        }
        // Fallback client-side estimation
        const res = await accountsAPI.getRoles?.();
        const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
        const rolesMap = new Map((list || []).map(r => [(r.role || '').toLowerCase(), r]));
        const chosen = groups.filter(g => selected.has(g.id));
        const deletable = [];
        const retained = [];
        chosen.forEach(g => {
          const singular = singularizeGroupName(g.name).toLowerCase();
          const role = rolesMap.get(singular);
          if (!role) return; // no corresponding role
          const userCount = role.users_count ?? role.user_count ?? role.members_count ?? 0;
          if (userCount === 0) deletable.push(role.role); else retained.push({ role: role.role, users: userCount });
        });
        const parts = [];
        if (deletable.length) parts.push(`${deletable.length} role(s) will also be deleted (${deletable.slice(0,5).map(r=>`"${r}"`).join(', ')}${deletable.length>5?'…':''}).`);
        if (retained.length) parts.push(`${retained.length} role(s) kept due to users (${retained.slice(0,5).map(r=>`"${r.role}"(${r.users})`).join(', ')}${retained.length>5?'…':''}).`);
        const msg = parts.join(' ');
        bulkImpactCacheRef.current.set(key, msg);
        setBulkImpact(msg);
      } catch {
        setBulkImpact('Some corresponding roles may also be removed if unused.');
      } finally { setBulkImpactLoading(false); }
    };
    compute();
  }, [bulkModal, selected, groups]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newGroup.name.trim()) { setCreatingError('Group name is required'); return; }
    setCreatingLoading(true); setCreatingError(null);
    try {
      const created = await accountsAPI.createGroup(newGroup);
      setGroups(g => [created, ...g]);
      setNewGroup({ name: '' });
      setCreating(false);
    } catch (e) { setCreatingError(e?.response?.data?.name?.[0] || e.message || 'Create failed'); }
    finally { setCreatingLoading(false); }
  };

  // Header checkbox with indeterminate state (matching RolesList styling)
  const HeaderCheckbox = () => {
    const allOnPage = paged.length > 0 && paged.every(r => selected.has(r.id));
    const someOnPage = paged.some(r => selected.has(r.id));
    const ref = useRef(null);
    useEffect(() => { if (ref.current) ref.current.indeterminate = someOnPage && !allOnPage; }, [someOnPage, allOnPage]);
    return (
      <input
        ref={ref}
        type="checkbox"
        aria-label="Select all on page"
        onChange={toggleAllOnPage}
        checked={allOnPage}
        className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
      />
    );
  };

  const columns = [
    {
      id: 'select',
      header: <HeaderCheckbox />,
      Cell: (row) => (
        <input
          type="checkbox"
          aria-label={`Select ${row.name}`}
          checked={selected.has(row.id)}
          onChange={() => toggleRow(row.id)}
          className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
        />
      ),
      width: 40,
    },
    { id: 'name', header: 'Group', Cell: g => (
      <div className="flex items-center gap-2">
        <span className="font-medium text-neutral-800 dark:text-neutral-100">{g.name}</span>
        {g._pendingCreate && (
          <span title="Pending create (queued offline)" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
            NEW
            <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
          </span>
        )}
        {g._pendingUpdate && !g._pendingCreate && (
          <span title="Pending update (queued offline)" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            EDIT
            <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
          </span>
        )}
        {g._offline && (
          <span title="Offline placeholder" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium tracking-wide bg-neutral-200 text-neutral-800 dark:bg-neutral-700/40 dark:text-neutral-200 border border-dashed border-neutral-400/70 dark:border-neutral-500/70">QUEUED</span>
        )}
      </div>
    ) },
    { id: 'users_count', header: 'Members', Cell: g => g.users_count ?? 0 },
    { id: 'actions', header: 'Actions', Cell: (row) => (
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => navigate(generateRoute(ROUTES.GROUPS_EDIT, { id: row.id }))}
          className="px-3 py-1 bg-secondary-100 text-secondary-700 hover:bg-secondary-200 rounded-md text-xs font-medium transition-colors"
        >Edit</button>
        <button
          onClick={() => requestDelete(row)}
          className="px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md text-xs font-medium transition-colors"
        >Delete</button>
      </div>
    ) },
  ];

  return (
    <MainLayout title="Groups Management">
      <div className="flex items-center justify-between mb-5 gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <input
              className="peer w-48 sm:w-56 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm placeholder-transparent focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500 transition-colors"
              placeholder="Search"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 peer-placeholder-shown:block hidden text-sm">Search</span>
          </div>
          <select
            className="bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
            value={ordering}
            onChange={e => setOrdering(e.target.value)}
          >
            <option value="name">Name (A-Z)</option>
            <option value="-name">Name (Z-A)</option>
          </select>
          <select
            className="bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
            value={pageSize}
            onChange={e => { setPageSize(parseInt(e.target.value,10)); setPage(1); }}
          >
            {[10,20,50,100].map(n => <option key={n} value={n}>{n}/page</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <button
              className="inline-flex items-center gap-1 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-red-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900 transition"
              onClick={() => {
                // Determine if any selected groups have members and block if so
                const chosen = groups.filter(g => selected.has(g.id));
                const blocked = chosen.filter(g => (g.users_count ?? 0) > 0);
                if (blocked.length) {
                  setBulkBlockedModal({
                    open: true,
                    items: blocked.map(b => ({ name: b.name, members: b.users_count ?? 0 }))
                  });
                  return;
                }
                setBulkModal(true);
              }}
            >
              Delete Selected ({selected.size})
            </button>
          )}
          <button
            className={`inline-flex items-center gap-1 px-4 py-2 rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900 transition ${creating ? 'bg-neutral-500 hover:bg-neutral-400 active:bg-neutral-600 text-white' : 'bg-primary-600 hover:bg-primary-500 active:bg-primary-700 text-white'}`}
            onClick={() => setCreating(o => !o)}
          >
            {creating ? 'Cancel' : 'New Group'}
          </button>
        </div>
      </div>
      {creating && (
        <form onSubmit={handleCreate} className="relative rounded-lg p-6 mb-6 bg-white dark:bg-neutral-800 shadow flex flex-col gap-4 max-w-xl border border-neutral-200 dark:border-neutral-700">
          <h2 className="font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 text-lg">
            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
            Create Group
          </h2>
          {creatingError && <div className="text-red-600 text-sm font-medium">{creatingError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200 sm:col-span-2">
              <span>Group Name</span>
              <input
                className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
                value={newGroup.name}
                onChange={e => setNewGroup({ name: e.target.value })}
                required
              />
            </label>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={creatingLoading}
              className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 active:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2 rounded-md text-sm font-medium shadow focus:outline-none focus:ring-2 focus:ring-primary-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900"
            >
              {creatingLoading ? 'Saving...' : 'Create'}
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-md border border-neutral-300 dark:border-neutral-600 text-sm font-medium bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="rounded-lg bg-transparent dark:bg-transparent md:bg-white md:dark:bg-neutral-800 md:overflow-hidden md:shadow md:border md:border-neutral-200 md:dark:border-neutral-700">
        <DataTable columns={columns} data={paged} loading={loading} emptyMessage={error || 'No groups found'} selectable={false} />
      </div>

      <div className="mt-5">
        <Pagination
          page={page}
          totalPages={totalPages}
          pageSize={pageSize}
          itemCountOnPage={paged.length}
          totalCount={sorted.length}
          onPageChange={setPage}
          onPageSizeChange={(sz) => { setPageSize(sz); setPage(1); }}
        />
      </div>

      <ConfirmationModal
        isOpen={deleteModal.open}
        title="Delete Group"
        message={(
          <div className="space-y-2">
            {impactLoading && (
              <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
                Computing impact...
              </div>
            )}
            <p>{deleteImpact || `Are you sure you want to delete group "${deleteModal.name}"?`}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">This action cannot be undone.</p>
          </div>
        )}
        confirmText="Delete"
        onConfirm={confirmDelete}
        onClose={() => { setDeleteModal({ open: false, id: null, name: '' }); setImpactLoading(false); setDeleteImpact(''); }}
      />
      <ConfirmationModal
        isOpen={bulkModal}
        title="Bulk Delete Groups"
        message={(
          <div className="space-y-2">
            <p>Delete {selected.size} selected group(s)?</p>
            {bulkImpactLoading && (
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" className="opacity-25"/><path d="M4 12a8 8 0 018-8" className="opacity-75"/></svg>
                Computing impact...
              </div>
            )}
            {bulkImpact && !bulkImpactLoading && <p className="text-xs text-gray-500 dark:text-gray-400">Impact: {bulkImpact}</p>}
          </div>
        )}
        confirmText="Delete"
        onConfirm={bulkDelete}
        onClose={() => setBulkModal(false)}
      />
      <InfoModal
        isOpen={blockedModal.open}
        title="Cannot Delete Group"
        message={`Group "${blockedModal.name}" has ${blockedModal.members} member${blockedModal.members === 1 ? '' : 's'} and cannot be deleted. Remove all members from this group before deleting it.`}
        onClose={() => setBlockedModal({ open: false, name: '', members: 0 })}
      />
      <InfoModal
        isOpen={bulkBlockedModal.open}
        title="Cannot Bulk Delete"
        message={bulkBlockedModal.items.length ? `The selection includes ${bulkBlockedModal.items.length} group(s) with members and cannot be bulk deleted:\n` + bulkBlockedModal.items.slice(0,8).map(i=>`• ${i.name} (${i.members})`).join('\n') + (bulkBlockedModal.items.length>8?`\n...and ${bulkBlockedModal.items.length-8} more`:'') : 'Selected groups include members and cannot be deleted.'}
        onClose={() => setBulkBlockedModal({ open: false, items: [] })}
      />
    </MainLayout>
  );
};

export default GroupsList;
