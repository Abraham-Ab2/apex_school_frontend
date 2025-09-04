import React, { useEffect, useState, useCallback, useMemo } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useParams, useNavigate } from 'react-router-dom';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { userTemplatePermissionsAPI } from '../api/userTemplatePermissions.js';
import { accountsAPI } from '../api/accounts.js';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';
import { useAuth } from '../hooks/useAuth.js';
import UserAsyncSelect from '../components/users/UserAsyncSelect.jsx';

// Updated: show all direct user template permissions across all users by default.
// Optional user filter (dropdown) narrows to a single user's direct assignments.
const UserTemplatePermissions = () => {
  const { id: userIdRaw } = useParams();
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const [selectedProfile, setSelectedProfile] = useState(null); // for dynamic user switching
  // Replace literal ':id' (broken navigation) with current user's profile id if available
  const userId = useMemo(()=>{
    if (userIdRaw && userIdRaw !== ':id') return userIdRaw;
    // Attempt user.profile?.id first, fallback to authUser.id (account id)
    const fallback = authUser?.profile?.id || authUser?.id || authUser?.user_id;
    return fallback ? String(fallback) : userIdRaw; // may remain ':id' if no fallback
  }, [userIdRaw, authUser]);

  // If we corrected a bad ':id' param, push the corrected route once
  useEffect(() => {
    if (userIdRaw === ':id' && userId && userId !== ':id') {
      navigate(generateRoute(ROUTES.USER_TEMPLATE_PERMISSIONS, { id: userId }), { replace: true });
    }
  }, [userIdRaw, userId, navigate]);
  // Single-user profile details when filtered; not required for all-users listing so omitted.
  const [categories, setCategories] = useState([]);
  const [assignments, setAssignments] = useState([]); // direct user-template-permission mappings
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(new Set()); // selected mapping ids
  const [ordering, setOrdering] = useState({ field: 'template_permission', direction: 'asc' });
  const [rowActionLoadingId, setRowActionLoadingId] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => { try { return parseInt(localStorage.getItem('user_tpl_perms_page_size') || '20', 10) || 20; } catch { return 20; } });
  const [loading, setLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ open: false, mode: null });
  const fetchInFlightRef = React.useRef(false);

  // Persist page size
  useEffect(() => { try { localStorage.setItem('user_tpl_perms_page_size', String(pageSize)); } catch { /* ignore */ } }, [pageSize]);

  // Debounce search
  useEffect(() => { const t = setTimeout(()=> setSearch(searchInput.trim()), 350); return ()=> clearTimeout(t); }, [searchInput]);

  // If a user profile is selected OR a valid route id exists we filter by that user; otherwise show ALL.
  const effectiveUserId = selectedProfile?.id || (userIdRaw && userIdRaw !== ':id' ? userId : null);

  const initialLoadRef = React.useRef(true);
  const fetchAll = useCallback(async () => {
    if (fetchInFlightRef.current) {
      console.debug('UserTemplatePermissions: fetch suppressed (in flight)');
      return;
    }
    // Sanitize user id if filtering by user
    let userIdForFetch = effectiveUserId;
    if (userIdForFetch && typeof userIdForFetch === 'string' && /:\\d+|\/|\.\.|:+/.test(userIdForFetch)) {
      const match = userIdForFetch.match(/\d+/);
      if (match) { userIdForFetch = match[0]; }
    }
    setError(null);
    fetchInFlightRef.current = true;
    const isInitial = initialLoadRef.current;
    if (isInitial) {
      initialLoadRef.current = false;
    } else {
      setIsFetching(true);
    }
    console.debug('UserTemplatePermissions: fetch start', { mode: effectiveUserId ? 'single-user' : 'all-users', effectiveUserId, userIdForFetch, isInitial });
    try {
      let cats, assigns;
      if (effectiveUserId) {
        // Single user mode
        try {
          [/*profileIgnored*/ , cats, assigns] = await Promise.all([
            accountsAPI.getProfile(userIdForFetch),
            templateCategoriesAPI.list?.() || templateCategoriesAPI.choices(),
            userTemplatePermissionsAPI.list({ user_id: userIdForFetch })
          ]);
        } catch (inner) {
          const status = inner?.response?.status;
          const altProfileId = authUser?.profile?.id;
            if (status === 404 && altProfileId && String(userIdForFetch) !== String(altProfileId)) {
              [/*profileIgnored*/ , cats, assigns] = await Promise.all([
                accountsAPI.getProfile(altProfileId),
                templateCategoriesAPI.list?.() || templateCategoriesAPI.choices(),
                userTemplatePermissionsAPI.list({ user_id: altProfileId })
              ]);
              if (userIdRaw && userIdRaw !== String(altProfileId)) {
                try { navigate(generateRoute(ROUTES.USER_TEMPLATE_PERMISSIONS, { id: altProfileId }), { replace: true }); } catch { /* ignore */ }
              }
            } else { throw inner; }
        }
      } else {
        // All users mode
        [cats, assigns] = await Promise.all([
          templateCategoriesAPI.list?.() || templateCategoriesAPI.choices(),
          userTemplatePermissionsAPI.list() // no user filter returns all direct assignments
        ]);
      }
  // user profile only relevant in single-user mode; no state retained now
      setCategories(Array.isArray(cats) ? cats : (cats?.results || []));
      const assignArr = Array.isArray(assigns) ? assigns : (assigns?.results || []);
      setAssignments(assignArr);
      setSelected(new Set());
      console.debug('UserTemplatePermissions: fetch success', { count: assignArr.length, mode: effectiveUserId ? 'single-user' : 'all-users' });
    } catch (e) {
      console.warn('UserTemplatePermissions: fetch error', e);
      const rawDetail = e?.response?.data?.detail;
      let msg = rawDetail;
      if (msg && typeof msg !== 'string') {
        try { msg = JSON.stringify(msg); } catch { msg = null; }
      }
      if (!msg || typeof msg !== 'string') msg = e.message || 'Failed to load data';
      setError(msg);
    } finally {
      setLoading(false);
      setIsFetching(false);
      fetchInFlightRef.current = false;
      console.debug('UserTemplatePermissions: fetch end');
    }
  }, [effectiveUserId, authUser?.profile?.id, navigate, userIdRaw]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Filter + search (only assignments, each has template_permission)
  const filtered = useMemo(() => {
    let arr = assignments;
    if (filterCategory !== 'all') arr = arr.filter(a => String(a.template_permission?.category?.id) === String(filterCategory));
    if (search) {
      const s = search.toLowerCase();
      arr = arr.filter(a => {
        const perm = (a.template_permission?.label || '').toLowerCase();
        const cat = (a.template_permission?.category?.label || a.template_permission?.category?.category || '').toLowerCase();
        const url = (a.template_permission?.url_name || '').toLowerCase();
        const uname = (a.user?.full_name || `${a.user?.first_name||''} ${a.user?.last_name||''}` || a.user?.username || '').toLowerCase();
        return perm.includes(s) || cat.includes(s) || url.includes(s) || uname.includes(s);
      });
    }
    return arr.slice();
  }, [assignments, filterCategory, search]);

  // Sort
  const sorted = useMemo(() => {
    const arr = [...filtered];
    const { field, direction } = ordering;
    const dir = direction === 'asc' ? 1 : -1;
    arr.sort((a,b)=>{
      const val = (obj, f) => {
        switch(f){
          case 'user': {
            const profile = obj.user || obj.profile || {};
            const fn = profile.first_name || profile.user?.first_name;
            const ln = profile.last_name || profile.user?.last_name;
            const full = [fn, ln].filter(Boolean).join(' ').trim();
            return full || profile.user?.username || profile.username || '';
          }
          case 'template_permission': return obj.template_permission?.label || '';
          case 'category': return obj.template_permission?.category?.label || obj.template_permission?.category?.category || '';
          case 'created_at': return obj.created_at || '';
          case 'updated_at': return obj.updated_at || '';
          case 'url_name': return obj.template_permission?.url_name || '';
          default: return '';
        }
      };
      return String(val(a, field)).localeCompare(String(val(b, field))) * dir;
    });
    return arr;
  }, [filtered, ordering]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  useEffect(()=> { if (page > totalPages) setPage(1); }, [totalPages, page]);
  const pageData = useMemo(()=> { const start = (page-1)*pageSize; return sorted.slice(start, start+pageSize); }, [sorted, page, pageSize]);

  // Selection (page-level)
  const toggleRow = (id) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAllOnPage = () => {
    const ids = pageData.map(a => a.id);
    setSelected(prev => {
      const n = new Set(prev);
      const allSel = ids.every(i => n.has(i));
      ids.forEach(i => { if (allSel) n.delete(i); else n.add(i); });
      return n;
    });
  };

  const requestRevoke = () => setConfirmModal({ open: true, mode: 'revoke' });
  const requestAssign = () => {
    // Always navigate; prefer explicitly selected user, else derived route param/user fallback.
    const targetId = effectiveUserId || userId || authUser?.profile?.id || authUser?.id || authUser?.user_id;
    if (!targetId) {
      alert('No user context available for assignment.');
      return;
    }
    navigate(generateRoute(ROUTES.USER_TEMPLATE_PERMISSIONS_ADD, { id: targetId }));
  };

  const performAction = async () => {
    if (confirmModal.mode === 'revoke') {
      const ids = Array.from(selected);
      if (!ids.length) { setConfirmModal({ open: false, mode: null }); return; }
      try { await userTemplatePermissionsAPI.bulkDelete(ids); } catch (e) { alert(e?.message || 'Bulk revoke failed'); }
      finally { setConfirmModal({ open: false, mode: null }); fetchAll(); }
    }
  };

  // Removed date columns; fmtDate no longer needed.

  const columns = useMemo(() => {
    return [
      {
        id: 'user',
        header: 'User',
        sortable: true,
        sortKey: 'user',
        accessor: row => {
          const profile = row.user || row.profile || {};
          const fn = profile.first_name || profile.user?.first_name;
          const ln = profile.last_name || profile.user?.last_name;
          const full = [fn, ln].filter(Boolean).join(' ').trim();
          return full || profile.user?.username || profile.username || '';
        }
      },
      {
        id: 'template_permission', header: 'Template Permission', sortable: true, sortKey: 'template_permission', accessor: row => row.template_permission?.label || ''
      },
      {
        id: 'url_name', header: 'URL Name', sortable: true, sortKey: 'url_name', accessor: row => row.template_permission?.url_name || ''
      },
      {
        id: 'category', header: 'Category', sortable: true, sortKey: 'category', accessor: row => row.template_permission?.category?.label || row.template_permission?.category?.category || ''
      },
    ];
  }, []);

  const handleSortChange = (field, direction) => {
    setOrdering({ field, direction });
  };

  const revokeSingle = async (id) => {
    setRowActionLoadingId(id);
    try {
      await userTemplatePermissionsAPI.delete(id);
      await fetchAll();
    } catch (e) {
      alert(e?.message || 'Failed to revoke');
    }
    finally { setRowActionLoadingId(null); }
  };

  return (
    <MainLayout title="User Template Permissions">
      <div className="mx-auto w-full flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <h1 className="text-xl font-semibold text-neutral-800 dark:text-neutral-100">Direct User Template Permissions {effectiveUserId ? '(Filtered)' : '(All Users)'}</h1>
          {!effectiveUserId && (
            <div className="rounded-md bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 p-3 text-xs sm:text-sm text-primary-700 dark:text-primary-300">
              Showing all direct user → template permission assignments. Use the user picker to filter, or search by user, permission, category or URL.
            </div>
          )}
          <div className="flex flex-wrap lg:flex-nowrap gap-2 items-stretch">
            <input
              value={searchInput}
              onChange={e=>{ setSearchInput(e.target.value); setPage(1); }}
              placeholder="Search by User, Permission, Category or URL..."
              className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 flex-1 min-w-[180px] max-w-full md:max-w-md"
            />
            <select value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setPage(1); }} className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 flex-none">
              <option value="all">All Categories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.label || c.category || c.Category}</option>)}
            </select>
            <UserAsyncSelect
              value={selectedProfile}
              onChange={(p) => { setSelectedProfile(p); setPage(1); }}
              placeholder="Filter by user (optional)..."
              className="flex-1 min-w-[200px] max-w-full md:max-w-md"
            />
            <button
              onClick={requestAssign}
              title="Assign a new template permission"
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors duration-200 text-sm font-medium flex items-center flex-none"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
              New User Permission
            </button>
            {selected.size > 0 && (
              <button
                onClick={requestRevoke}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200 text-sm font-medium flex items-center flex-none"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                Revoke ({selected.size})
              </button>
            )}
          </div>
          {error && <div className="rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-900/20 dark:text-red-200">{typeof error === 'string' ? error : (()=>{ try { return JSON.stringify(error); } catch { return 'Error'; } })()}</div>}
          {isFetching && <div className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400"><span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500" />Refreshing…</div>}
        </div>
        <div className="flex flex-col gap-3">
          <DataTable
            columns={columns}
            data={pageData}
            keyField="id"
            loading={loading}
            emptyMessage={'No direct user template permissions found.'}
            selectable
            selected={selected}
            onToggleRow={toggleRow}
            onToggleAllPage={toggleAllOnPage}
            sortField={ordering.field}
            sortDirection={ordering.direction}
            onSortChange={handleSortChange}
            rowActions={(row)=> (
              <button
                type="button"
                disabled={rowActionLoadingId === row.id}
                onClick={()=> revokeSingle(row.id)}
                className={`px-2 py-1 text-xs rounded-md border transition-colors ${rowActionLoadingId === row.id ? 'bg-red-100 dark:bg-red-900/40 text-red-500 dark:text-red-300 border-red-200 dark:border-red-700 cursor-wait' : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 border-red-200 dark:border-red-700'}`}
              >{rowActionLoadingId === row.id ? 'Revoking…' : 'Revoke'}</button>
            )}
          />
          <div className="flex items-center justify-end mt-2">
            <Pagination
              page={page}
              totalPages={totalPages}
              pageSize={pageSize}
              itemCountOnPage={pageData.length}
              totalCount={sorted.length}
              onPageChange={setPage}
              onPageSizeChange={(sz)=>{ setPageSize(sz); setPage(1); }}
              className="shadow-none bg-transparent p-0 mt-0"
            />
          </div>
        </div>
      </div>
      <ConfirmationModal
        isOpen={confirmModal.open}
        onClose={() => setConfirmModal({ open: false, mode: null })}
        title="Revoke Permissions"
        message={`Revoke ${selected.size} selected assignment${selected.size===1?'':'s'}?`}
        onConfirm={performAction}
        confirmText="Revoke"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      />
    </MainLayout>
  );
};

export default UserTemplatePermissions;
