import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { accountsAPI } from '../api/accounts.js';
import { ROUTES } from '../routes/routeConfig.js';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';

/**
 * RoleUsers page
 * Assign or unassign multiple users (profiles) to a role.
 * - Left side: currently assigned members of this role (profiles with role==id)
 * - Right side (modal style inline): all other profiles (unassigned to this role) with search + select to assign
 */
const RoleUsers = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [role, setRole] = useState(null);
  const [loadingRole, setLoadingRole] = useState(true);
  const [roleError, setRoleError] = useState(null);

  // Assigned members
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState(null);

  // Pool (other profiles) for assignment
  const [pool, setPool] = useState([]);
  const [poolLoading, setPoolLoading] = useState(false);
  const [poolError, setPoolError] = useState(null);

  // Selection state
  const [selectedMembers, setSelectedMembers] = useState(new Set()); // for unassign
  const [selectedPool, setSelectedPool] = useState(new Set()); // for assign
  // Roles for reassignment
  const [allRoles, setAllRoles] = useState([]);
  const [targetRoleId, setTargetRoleId] = useState('');
  const [rolesLoading, setRolesLoading] = useState(false);
  const [unassignError, setUnassignError] = useState(null);
  const [assignError, setAssignError] = useState(null);
  const [assignSuccess, setAssignSuccess] = useState(null);
  const [assignLoading, setAssignLoading] = useState(false);

  const [searchMembers, setSearchMembers] = useState(searchParams.get('members_search') || '');
  const [searchPool, setSearchPool] = useState(searchParams.get('pool_search') || '');

  const [pageMembers, setPageMembers] = useState(parseInt(searchParams.get('members_page') || '1',10));
  const [pagePool, setPagePool] = useState(parseInt(searchParams.get('pool_page') || '1',10));
  const [pageSizeMembers, setPageSizeMembers] = useState(20);
  const [pageSizePool, setPageSizePool] = useState(20);

  // Sync query params
  useEffect(()=>{
    const sp = new URLSearchParams();
    if (searchMembers) sp.set('members_search', searchMembers);
    if (searchPool) sp.set('pool_search', searchPool);
    if (pageMembers !== 1) sp.set('members_page', String(pageMembers));
    if (pagePool !== 1) sp.set('pool_page', String(pagePool));
    setSearchParams(sp,{ replace:true });
  },[searchMembers, searchPool, pageMembers, pagePool, setSearchParams]);

  const fetchRole = useCallback(async () => {
    setLoadingRole(true); setRoleError(null);
    try {
      const res = await accountsAPI.getRole(id);
      setRole(res);
    } catch(e) {
      setRoleError(e?.response?.data?.detail || e.message || 'Failed to load role');
    } finally { setLoadingRole(false); }
  }, [id]);

  const fetchMembers = useCallback(async () => {
    setMembersLoading(true); setMembersError(null);
    try {
      const res = await accountsAPI.getProfiles({ role: id, page_size: 1000 });
      const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
      setMembers(list || []);
    } catch(e){
      setMembersError(e?.response?.data?.detail || e.message || 'Failed to load members');
    } finally { setMembersLoading(false); }
  }, [id]);

  const fetchPool = useCallback(async () => {
    setPoolLoading(true); setPoolError(null);
    try {
      // Get all profiles then filter client side (simpler; optimize later server side)
      const res = await accountsAPI.getProfiles({ page_size: 1000 });
      const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
      setPool((list || []).filter(p => (p.role?.id || p.role_id) !== Number(id)));
    } catch(e){
      setPoolError(e?.response?.data?.detail || e.message || 'Failed to load other users');
    } finally { setPoolLoading(false); }
  }, [id]);

  useEffect(()=>{ fetchRole(); fetchMembers(); fetchPool(); },[fetchRole, fetchMembers, fetchPool]);

  // Load all roles for reassignment (exclude current role in select options)
  useEffect(()=>{
    let mounted = true;
    (async () => {
      setRolesLoading(true);
      try {
        const res = await accountsAPI.getRoles();
        const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
        if (mounted) setAllRoles(list.filter(r => String(r.id) !== String(id)));
      } catch { /* ignore */ } finally { if (mounted) setRolesLoading(false); }
    })();
    return () => { mounted = false; };
  }, [id]);

  // Filtering
  const filteredMembers = useMemo(()=>{
    if(!searchMembers) return members; const s = searchMembers.toLowerCase();
    return members.filter(p => {
      const u = p.user || {}; const name = (u.full_name || `${u.first_name||''} ${u.last_name||''}`.trim()).toLowerCase();
      return u.username?.toLowerCase().includes(s) || name.includes(s) || u.email?.toLowerCase().includes(s);
    });
  },[members, searchMembers]);
  const filteredPool = useMemo(()=>{
    if(!searchPool) return pool; const s = searchPool.toLowerCase();
    return pool.filter(p => {
      const u = p.user || {}; const name = (u.full_name || `${u.first_name||''} ${u.last_name||''}`.trim()).toLowerCase();
      return u.username?.toLowerCase().includes(s) || name.includes(s) || u.email?.toLowerCase().includes(s);
    });
  },[pool, searchPool]);

  // Pagination slices
  const startMembers = (pageMembers -1)*pageSizeMembers;
  const pagedMembers = useMemo(()=> filteredMembers.slice(startMembers, startMembers+pageSizeMembers),[filteredMembers,startMembers,pageSizeMembers]);
  const totalPagesMembers = Math.max(1, Math.ceil(filteredMembers.length / pageSizeMembers));

  const startPool = (pagePool -1)*pageSizePool;
  const pagedPool = useMemo(()=> filteredPool.slice(startPool, startPool+pageSizePool),[filteredPool,startPool,pageSizePool]);
  const totalPagesPool = Math.max(1, Math.ceil(filteredPool.length / pageSizePool));

  const toggleMember = (id) => { setSelectedMembers(prev => { const n = new Set(prev); n.has(id)?n.delete(id):n.add(id); return n; }); };
  const togglePoolItem = (id) => { setSelectedPool(prev => { const n = new Set(prev); n.has(id)?n.delete(id):n.add(id); return n; }); };

  // Styled header checkbox for members table (indeterminate state)
  const MemberHeaderCheckbox = () => {
    const allOnPage = pagedMembers.length > 0 && pagedMembers.every(p => selectedMembers.has(p.id));
    const someOnPage = pagedMembers.some(p => selectedMembers.has(p.id));
    const ref = React.useRef(null);
    React.useEffect(() => { if (ref.current) ref.current.indeterminate = someOnPage && !allOnPage; }, [someOnPage, allOnPage]);
    const toggleAll = () => {
      const ids = pagedMembers.map(p=>p.id); const all = ids.every(i=>selectedMembers.has(i));
      setSelectedMembers(prev=>{ const n=new Set(prev); ids.forEach(i=> all? n.delete(i): n.add(i)); return n; });
    };
    return (
      <input
        ref={ref}
        type="checkbox"
        aria-label="select all"
        onChange={toggleAll}
        checked={allOnPage}
        className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
      />
    );
  };

  // Styled header checkbox for pool table (indeterminate state)
  const PoolHeaderCheckbox = () => {
    const allOnPage = pagedPool.length > 0 && pagedPool.every(p => selectedPool.has(p.id));
    const someOnPage = pagedPool.some(p => selectedPool.has(p.id));
    const ref = React.useRef(null);
    React.useEffect(() => { if (ref.current) ref.current.indeterminate = someOnPage && !allOnPage; }, [someOnPage, allOnPage]);
    const toggleAll = () => {
      const ids = pagedPool.map(p=>p.id); const all = ids.every(i=>selectedPool.has(i));
      setSelectedPool(prev=>{ const n=new Set(prev); ids.forEach(i=> all? n.delete(i): n.add(i)); return n; });
    };
    return (
      <input
        ref={ref}
        type="checkbox"
        aria-label="select all"
        onChange={toggleAll}
        checked={allOnPage}
        className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
      />
    );
  };

  const memberColumns = [
    { id: 'select', header: <MemberHeaderCheckbox />, Cell: p => (
      <input
        type="checkbox"
        aria-label={`select ${p.user?.username}`}
        checked={selectedMembers.has(p.id)}
        onChange={()=>toggleMember(p.id)}
        className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
      />
    ), width:40 },
    { id: 'username', header: 'Username', Cell: p => p.user?.username || '' },
    { id: 'name', header: 'Name', Cell: p => p.user?.full_name || `${p.user?.first_name||''} ${p.user?.last_name||''}`.trim() },
    { id: 'email', header: 'Email', Cell: p => p.user?.email || '' },
  ];
  const poolColumns = [
    { id: 'select', header: <PoolHeaderCheckbox />, Cell: p => (
      <input
        type="checkbox"
        aria-label={`select ${p.user?.username}`}
        checked={selectedPool.has(p.id)}
        onChange={()=>togglePoolItem(p.id)}
        className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
      />
    ), width:40 },
    { id: 'username', header: 'Username', Cell: p => p.user?.username || '' },
    { id: 'name', header: 'Name', Cell: p => p.user?.full_name || `${p.user?.first_name||''} ${p.user?.last_name||''}`.trim() },
    { id: 'email', header: 'Email', Cell: p => p.user?.email || '' },
    { id: 'current_role', header: 'Current Role', Cell: p => p.role?.role || '—' },
  ];

  const assignSelected = async () => {
    setAssignError(null); setAssignSuccess(null);
    if(!selectedPool.size) return; 
    setAssignLoading(true);
    try {
      const ids = Array.from(selectedPool);
  await accountsAPI.bulkAssignRole(id, ids);
      // Move from pool to members (avoid duplicates)
      const moved = pool.filter(p => ids.includes(p.id));
      setMembers(prev => {
        const existingIds = new Set(prev.map(m=>m.id));
        const enriched = moved.map(m=> ({...m, role: { id: Number(id), role: role?.role, role_abbr: role?.role_abbr }}));
        return [...prev, ...enriched.filter(m=>!existingIds.has(m.id))];
      });
      setPool(prev => prev.filter(p => !ids.includes(p.id)));
      setSelectedPool(new Set());
      setAssignSuccess(`${moved.length} user${moved.length===1?'':'s'} assigned`);
      // Refetch both lists to sync with server truth (handles server-side changes or validation differences)
      fetchMembers();
      fetchPool();
    } catch(e){
      setAssignError(e?.response?.data?.detail || e.message || 'Assign failed');
    } finally { setAssignLoading(false); }
  };
  const unassignSelected = async () => {
    setUnassignError(null);
    if(!selectedMembers.size) return;
    if(!targetRoleId) { setUnassignError('Select a target role first'); return; }
    try {
      const ids = Array.from(selectedMembers);
      await accountsAPI.bulkUnassignRole(id, ids, targetRoleId);
      // Move to new role: update in members (remove those reassigned) – then we don't show them here anymore since they no longer belong to current role
      let targetRoleObj = allRoles.find(r => String(r.id) === String(targetRoleId));
      // Optimistically remove from members and add to pool with updated role
      setMembers(prev => prev.filter(p => !ids.includes(p.id)));
      setPool(prev => {
        const removed = members.filter(m => ids.includes(m.id)).map(m => ({ ...m, role: targetRoleObj ? { id: targetRoleObj.id, role: targetRoleObj.role, role_abbr: targetRoleObj.role_abbr } : m.role }));
        // Avoid duplicates (if already present in pool)
        const existingIds = new Set(prev.map(p => p.id));
        const toAdd = removed.filter(r => !existingIds.has(r.id));
        return [...prev, ...toAdd];
      });
      setSelectedMembers(new Set());
      // Refetch to reconcile with server
      fetchMembers();
      fetchPool();
    } catch(e){ setUnassignError(e?.response?.data?.detail || e.message || 'Unassign failed'); }
  };

  return (
    <MainLayout title="Role Users">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
  {/* Breadcrumb removed per request */}
  {/* Navigation buttons (Back to Detail, Roles List) removed per request */}
        {loadingRole ? <div className="py-10">Loading role...</div> : roleError ? <div className="text-red-600">{roleError}</div> : role && (
          <div className="space-y-6">
            <div className="flex flex-col gap-10">
              {/* Assigned Members */}
              <div className="w-full">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-lg text-primary-600 dark:text-white font-semibold">Assigned Users ({members.length})</h2>
                  <div className="flex gap-2">
                    <input value={searchMembers} onChange={e=>{ setSearchMembers(e.target.value); setPageMembers(1); }} placeholder="Search" className="px-2 py-1 text-sm rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800" />
                    {/* Page size moved into Pagination component below */}
                  </div>
                </div>
                <div className="rounded-lg bg-transparent dark:bg-transparent md:border md:rounded-lg md:border-neutral-300 md:dark:border-neutral-700 md:bg-white md:dark:bg-neutral-800/60 md:overflow-hidden">
                  <DataTable data={pagedMembers} columns={memberColumns} loading={membersLoading} emptyMessage={membersLoading? 'Loading...' : (membersError ? membersError : 'No users')} selectable={false} />
                </div>
                <div className="mt-3">
                  <Pagination
                    page={pageMembers}
                    totalPages={totalPagesMembers}
                    pageSize={pageSizeMembers}
                    pageSizeOptions={[10,20,50,100]}
                    itemCountOnPage={pagedMembers.length}
                    totalCount={filteredMembers.length}
                    onPageChange={(p)=> setPageMembers(Math.min(Math.max(1,p), totalPagesMembers))}
                    onPageSizeChange={(sz)=> { setPageSizeMembers(sz); setPageMembers(1); }}
                  />
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <select
                      value={targetRoleId}
                      onChange={e=> setTargetRoleId(e.target.value)}
                      className="px-2 py-1 text-xs rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
                    >
                      <option value="">{rolesLoading ? 'Loading roles...' : 'Target role'}</option>
                      {allRoles.map(r => <option key={r.id} value={r.id}>{r.role}</option>)}
                    </select>
                    <button
                      disabled={!selectedMembers.size || !targetRoleId}
                      onClick={unassignSelected}
                      className="px-3 py-1.5 text-xs rounded bg-red-600 text-white disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Move Selected
                    </button>
                  </div>
                </div>
                {unassignError && <div className="mt-2 text-xs text-red-600">{unassignError}</div>}
              </div>
              {/* Pool */}
              <div className="w-full">
                <hr className="my-1 py-3 border-neutral-300 dark:border-neutral-700" />
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <h2 className="text-lg text-primary-600 dark:text-white font-semibold m-0">Other Users ({pool.length})</h2>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      value={searchPool}
                      onChange={e=>{ setSearchPool(e.target.value); setPagePool(1); }}
                      placeholder="Search other users"
                      className="px-2 py-1 text-sm rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800"
                    />
                    {/* Page size moved into Pagination component below */}
                  </div>
                </div>
                <div className="rounded-lg bg-transparent dark:bg-transparent md:border md:rounded-lg md:border-neutral-300 md:dark:border-neutral-700 md:bg-white md:dark:bg-neutral-800/60 md:overflow-hidden">
                  <DataTable data={pagedPool} columns={poolColumns} loading={poolLoading} emptyMessage={poolLoading? 'Loading...' : (poolError ? poolError : 'No users')} selectable={false} />
                </div>
                <div className="mt-3">
                  <Pagination
                    page={pagePool}
                    totalPages={totalPagesPool}
                    pageSize={pageSizePool}
                    pageSizeOptions={[10,20,50,100]}
                    itemCountOnPage={pagedPool.length}
                    totalCount={filteredPool.length}
                    onPageChange={(p)=> setPagePool(Math.min(Math.max(1,p), totalPagesPool))}
                    onPageSizeChange={(sz)=> { setPageSizePool(sz); setPagePool(1); }}
                  />
                  <div className="mt-3">
                    <button
                      disabled={!selectedPool.size || assignLoading}
                      onClick={assignSelected}
                      className="px-3 py-1.5 text-xs rounded bg-primary-600 text-white disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {assignLoading && <span className="inline-block h-3 w-3 border-2 border-white/50 border-t-transparent rounded-full animate-spin" />}
                      {assignLoading ? 'Assigning...' : 'Assign Selected'}
                    </button>
                  </div>
                </div>
                {(assignError || assignSuccess) && (
                  <div className={`mt-2 text-xs ${assignError ? 'text-red-600' : 'text-green-600'}`}>{assignError || assignSuccess}</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default RoleUsers;
