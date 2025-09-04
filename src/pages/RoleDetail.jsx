import React, { useEffect, useMemo, useState, useCallback, useRef, useLayoutEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { accountsAPI } from '../api/accounts.js';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';

/**
 * RoleDetail page
 * Shows role meta + list of members (profiles) that belong to the role.
 */
const RoleDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [role, setRole] = useState(null);
  const [loadingRole, setLoadingRole] = useState(true);
  const [roleError, setRoleError] = useState(null);

  // Members list state
  const [members, setMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [membersError, setMembersError] = useState(null);
  const [page, setPage] = useState(Number(searchParams.get('page') || '1'));
  const [pageSize, setPageSize] = useState(() => {
    try { return parseInt(localStorage.getItem('role_detail_page_size') || '20', 10) || 20; } catch { return 20; }
  });
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'username');
  // Inline edit state
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ role: '', role_abbr: '' });
  const [editError, setEditError] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const editFormRef = useRef(null);
  const pendingScrollRef = useRef(false);

  // Derived filtered + sorted members (client side; small page fetch) - if backend supports server params we could pass them
  const filtered = useMemo(() => {
    if (!search) return members;
    const s = search.toLowerCase();
    return members.filter(m => {
      const u = m.user || {};
      return (
        u.username?.toLowerCase().includes(s) ||
        (u.full_name || `${u.first_name||''} ${u.last_name||''}`.trim()).toLowerCase().includes(s) ||
        u.email?.toLowerCase().includes(s)
      );
    });
  }, [members, search]);
  const sorted = useMemo(() => {
    const arr = [...filtered];
    const dir = ordering.startsWith('-') ? -1 : 1;
    const field = ordering.replace(/^-/,'');
  arr.sort((a,b) => {
      const getVal = (m) => {
        if (field === 'username') return m.user?.username || '';
        if (field === 'full_name') return (m.user?.full_name || `${m.user?.first_name||''} ${m.user?.last_name||''}`.trim());
        if (field === 'email') return m.user?.email || '';
        if (field === 'status') return m.status || '';
        return String(m[field] || '');
      };
      return getVal(a).localeCompare(getVal(b)) * dir;
    });
    return arr;
  }, [filtered, ordering]);
  const start = (page - 1) * pageSize;
  const paged = useMemo(() => sorted.slice(start, start + pageSize), [sorted, start, pageSize]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));

  // Sync URL params
  useEffect(() => {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (ordering !== 'username') sp.set('ordering', ordering);
    if (page !== 1) sp.set('page', String(page));
    if (pageSize !== 20) sp.set('page_size', String(pageSize));
    const qs = sp.toString();
    const base = generateRoute(ROUTES.ROLES_DETAIL, { id });
    navigate(qs ? `${base}?${qs}` : base, { replace: true });
  }, [search, ordering, page, pageSize, navigate, id]);

  useEffect(() => { try { localStorage.setItem('role_detail_page_size', String(pageSize)); } catch { /* ignore persist error */ } }, [pageSize]);

  // Load role detail
  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoadingRole(true); setRoleError(null);
      try {
        const res = await accountsAPI.getRole(id);
        if (!mounted) return;
        setRole(res);
  setEditForm({ role: res.role || '', role_abbr: res.role_abbr || '' });
      } catch (e) {
        if (!mounted) return;
        setRoleError(e?.response?.data?.detail || e.message || 'Failed to load role');
      } finally { if (mounted) setLoadingRole(false); }
    })();
    return () => { mounted = false; };
  }, [id]);

  // Load members (fetch large page; filter client side)
  const loadMembers = useCallback(async () => {
    setLoadingMembers(true); setMembersError(null);
    try {
      // Assuming backend supports role=<id> filter param
      const res = await accountsAPI.getProfiles({ role: id, page_size: 1000 });
      const list = Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : (res?.data?.results || res?.data || []);
      setMembers(list || []);
    } catch (e) {
      setMembersError(e?.response?.data?.detail || e.message || 'Failed to load members');
    } finally { setLoadingMembers(false); }
  }, [id]);
  useEffect(() => { loadMembers(); }, [loadMembers]);

  // Refined scroll to form when entering edit mode (deferred + conditional to reduce layout shift)
  useLayoutEffect(() => {
    if (!editing || !editFormRef.current || !pendingScrollRef.current) return;
    let frame1, frame2;
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        try {
          const container = document.getElementById('main-content');
          const el = editFormRef.current;
          if (container && container.contains(el)) {
            const headerOffset = 72; // approximate fixed header + top padding
            const rect = el.getBoundingClientRect();
            const cRect = container.getBoundingClientRect();
            const currentTop = container.scrollTop;
            const targetTop = currentTop + (rect.top - cRect.top) - headerOffset;
            const visibleTop = currentTop;
            const visibleBottom = currentTop + container.clientHeight;
            const elTopRelative = currentTop + (rect.top - cRect.top);
            const outOfViewAbove = elTopRelative < visibleTop + 40;
            const outOfViewBelow = elTopRelative > visibleBottom - 140;
            if (outOfViewAbove || outOfViewBelow) {
              container.scrollTo({ top: targetTop < 0 ? 0 : targetTop, behavior: 'smooth' });
            }
          } else {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        } catch { /* ignore */ }
        pendingScrollRef.current = false;
      });
    });
    return () => {
      if (frame1) cancelAnimationFrame(frame1);
      if (frame2) cancelAnimationFrame(frame2);
    };
  }, [editing]);

  const memberColumns = [
    { id: 'username', header: 'Username', Cell: m => m.user?.username || '' },
    { id: 'full_name', header: 'Full Name', Cell: m => m.user?.full_name || `${m.user?.first_name||''} ${m.user?.last_name||''}`.trim() },
    { id: 'email', header: 'Email', Cell: m => m.user?.email || '' },
    { id: 'status', header: 'Status', Cell: m => (
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${m.status === 'active' ? 'bg-green-100 text-green-700 border-green-300 dark:bg-green-700/20 dark:text-green-300 dark:border-green-600/60' : 'bg-neutral-200 text-neutral-700 border-neutral-300 dark:bg-neutral-700/30 dark:text-neutral-200 dark:border-neutral-600/50'}`}>{m.status || '—'}</span>
      ) },
  ];

  return (
    <MainLayout title="Role Details">
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8">
  {/* Breadcrumb removed per request */}

        {(() => {
          if (loadingRole) {
            return (
              <div className="py-10 flex items-center justify-center text-sm text-neutral-600 dark:text-neutral-300">
                <span className="inline-block h-5 w-5 mr-2 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500 dark:border-t-primary-400" /> Loading role...
              </div>
            );
          }
          if (roleError) {
            return (
              <div className="mt-4 rounded-lg border border-accent-400 bg-accent-50 px-4 py-3 text-neutral-900 dark:text-neutral-900">{roleError}</div>
            );
          }
            if (!role) {
            return (
              <div className="mt-4 rounded-lg border border-accent-400 bg-accent-50 px-4 py-3 text-neutral-900 dark:text-neutral-900">Not found</div>
            );
          }
          return (
            <div className="space-y-6">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-5 shadow-sm flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-50 flex items-center gap-3">
                    {role.role}
                    {role.role_abbr && <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary-100 text-primary-700 dark:bg-primary-700/30 dark:text-primary-200 border border-primary-300/60 dark:border-primary-600/50">{role.role_abbr}</span>}
                  </h2>
                  {/* Role ID intentionally excluded per request */}
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12px] leading-relaxed">
                    <div className="flex flex-col gap-0.5">
                      <span className="uppercase tracking-wide text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">Created</span>
                      <span className="text-neutral-800 dark:text-neutral-200 font-medium" title={role.created_at ? new Date(role.created_at).toLocaleString() : ''}>{role.created_at ? new Date(role.created_at).toLocaleDateString() + ' ' + new Date(role.created_at).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : '—'}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="uppercase tracking-wide text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">Updated</span>
                      <span className="text-neutral-800 dark:text-neutral-200 font-medium" title={role.updated_at ? new Date(role.updated_at).toLocaleString() : ''}>{role.updated_at ? new Date(role.updated_at).toLocaleDateString() + ' ' + new Date(role.updated_at).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : '—'}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="uppercase tracking-wide text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">Created By</span>
                      <span className="text-neutral-800 dark:text-neutral-200 font-medium">
                        {role.created_by ? (
                          (role.created_by.full_name) ? role.created_by.full_name : `${role.created_by.first_name || ''} ${role.created_by.last_name || ''}`.trim() || role.created_by.username || role.created_by.email || '—'
                        ) : '—'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="uppercase tracking-wide text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">Members Count</span>
                      <span className="text-neutral-800 dark:text-neutral-200 font-medium">{typeof role.profiles_count === 'number' ? role.profiles_count : members.length}</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!editing && (
                    <button
                      type="button"
                      onClick={() => { pendingScrollRef.current = true; setEditing(true); setEditError(null); setEditForm({ role: role.role || '', role_abbr: role.role_abbr || '' }); }}
                      className="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 ring-offset-white dark:ring-offset-neutral-800"
                    >
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(generateRoute(ROUTES.ROLES_USERS, { id: role.id }))}
                    className="inline-flex items-center justify-center rounded-lg bg-primary-50 text-primary-700 border border-primary-200 px-4 py-2 text-sm font-medium shadow-sm hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 ring-offset-white dark:bg-primary-900/20 dark:text-primary-300 dark:border-primary-700 dark:hover:bg-primary-800/30 dark:ring-offset-neutral-800"
                  >
                    Manage Users
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(ROUTES.ROLES)}
                    className="inline-flex items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-900 shadow-sm hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 ring-offset-white dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-50 dark:hover:bg-neutral-700 dark:ring-offset-neutral-800"
                  >
                    Back
                  </button>
                </div>
              </div>
            {editing && (
              <form
                ref={editFormRef}
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!editForm.role.trim() || !editForm.role_abbr.trim()) { setEditError('Role and Abbreviation are required'); return; }
                  setEditLoading(true); setEditError(null);
                  try {
                    await accountsAPI.updateRole(role.id, { role: editForm.role, role_abbr: editForm.role_abbr });
                    setRole(r => r ? { ...r, role: editForm.role, role_abbr: editForm.role_abbr } : r);
                    setEditing(false);
                  } catch (e) {
                    setEditError(e?.response?.data?.role?.[0] || e?.response?.data?.role_abbr?.[0] || e.message || 'Update failed');
                  } finally { setEditLoading(false); }
                }}
                className="relative border border-neutral-300 dark:border-neutral-700 rounded-lg p-5 bg-white dark:bg-neutral-800/70 backdrop-blur flex flex-col gap-4 max-w-xl shadow-sm scroll-mt-24 focus-within:ring-2 focus-within:ring-primary-300/60"
              >
                <h3 className="font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 text-lg">
                  <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
                  Edit Role
                </h3>
                {editError && <div className="text-red-600 text-sm font-medium">{editError}</div>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200">
                    <span>Role Name</span>
                    <input
                      className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
                      value={editForm.role}
                      onChange={e=> setEditForm(f => ({ ...f, role: e.target.value }))}
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700 dark:text-neutral-200">
                    <span>Abbreviation</span>
                    <input
                      className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
                      value={editForm.role_abbr}
                      onChange={e=> setEditForm(f => ({ ...f, role_abbr: e.target.value }))}
                      required
                    />
                  </label>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={editLoading}
                    className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 active:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2 rounded-md text-sm font-medium shadow focus:outline-none focus:ring-2 focus:ring-primary-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900"
                  >
                    {editLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEditing(false); setEditError(null); }}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-md border border-neutral-300 dark:border-neutral-600 text-sm font-medium bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Close card container before list controls */}
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  className="w-48 sm:w-60 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
                  placeholder="Search members"
                  value={search}
                  onChange={e => { setSearch(e.target.value); setPage(1); }}
                  aria-label="Search members"
                />
                <select
                  className="bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
                  value={ordering}
                  onChange={e => setOrdering(e.target.value)}
                >
                  <option value="username">Username (A-Z)</option>
                  <option value="-username">Username (Z-A)</option>
                  <option value="full_name">Name (A-Z)</option>
                  <option value="-full_name">Name (Z-A)</option>
                  <option value="email">Email (A-Z)</option>
                  <option value="-email">Email (Z-A)</option>
                  <option value="status">Status (A-Z)</option>
                  <option value="-status">Status (Z-A)</option>
                </select>
                {/* Page size moved into unified Pagination component */}
              </div>
              <div className="text-xs text-neutral-600 dark:text-neutral-400">Showing {paged.length} of {sorted.length} member(s)</div>
            </div>

            <div className="rounded-lg bg-transparent dark:bg-transparent md:border md:border-neutral-300 md:dark:border-neutral-700 md:bg-white md:dark:bg-neutral-800/70 md:overflow-hidden md:shadow-sm">
              <DataTable
                data={paged}
                columns={memberColumns}
                loading={loadingMembers}
                emptyMessage={loadingMembers ? 'Loading members...' : 'No members found'}
                selectable={false}
              />
            </div>
            <div className="mt-5">
              <Pagination
                page={page}
                totalPages={totalPages}
                pageSize={pageSize}
                pageSizeOptions={[10,20,50,100]}
                itemCountOnPage={paged.length}
                totalCount={sorted.length}
                onPageChange={(p)=> setPage(Math.min(Math.max(1, p), totalPages))}
                onPageSizeChange={(sz)=> { setPageSize(sz); setPage(1); }}
              />
            </div>
            {membersError && <div className="text-red-600 text-sm font-medium">{membersError}</div>}
            </div>
          );
        })()}
      </div>
    </MainLayout>
  );
};

export default RoleDetail;
