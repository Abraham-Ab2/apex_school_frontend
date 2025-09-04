import React, { useEffect, useState, useCallback, useMemo } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { groupTemplatePermissionsAPI } from '../api/groupTemplatePermissions.js';
import { accountsAPI } from '../api/accounts.js';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';

// List & manage existing template permission assignments for a single group
// (Table view similar to screenshot: Group | Template Permission | Category | Created | Updated)
const GroupTemplatePermissions = () => {
  const { id: rawGroupId } = useParams();
  const location = useLocation();
  // Sanitize in case route param accidentally contains a pattern like ':id:1' or leading ':'
  const groupId = useMemo(() => {
    if (!rawGroupId) return rawGroupId;
    return String(rawGroupId).replace(/^:?(id:)?/, '');
  }, [rawGroupId]);
  const navigate = useNavigate();
  const [group, setGroup] = useState(null); // placeholder until dedicated group fetch exists
  const [categories, setCategories] = useState([]);
  const [groups, setGroups] = useState([]);
  const [assignments, setAssignments] = useState([]);           // raw list
  const [filterCategory, setFilterCategory] = useState('all');  // category filter
  const [filterGroup, setFilterGroup] = useState('all'); // group filter ("all" or specific id) defaulting to All Groups
  const [searchInput, setSearchInput] = useState('');           // immediate search
  const [search, setSearch] = useState('');                     // debounced search
  const [selected, setSelected] = useState(new Set());          // selected assignment ids
  const [loading, setLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);          // minor fetch state
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(location.state?.message || null);
  const [confirmModal, setConfirmModal] = useState({ open: false, mode: null }); // mode: 'revoke'
  const [ordering, setOrdering] = useState({ field: 'created_at', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => { try { return parseInt(localStorage.getItem('group_tpl_perms_page_size') || '20', 10) || 20; } catch { return 20; } });

  // Persist page size
  useEffect(() => { try { localStorage.setItem('group_tpl_perms_page_size', String(pageSize)); } catch { /* ignore */ } }, [pageSize]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchAll = useCallback(async () => {
    // When no base groupId in route AND no group filter chosen, nothing to do until selection.
    if (!groupId && filterGroup === 'all') return;
    setError(null);
    try {
      if (loading) setLoading(true); else setIsFetching(true);
      const queryParams = (filterGroup === 'all') ? {} : { group_id: filterGroup };
      const [cats, assigns, groupsResp] = await Promise.all([
        templateCategoriesAPI.list?.() || templateCategoriesAPI.choices(),
        groupTemplatePermissionsAPI.list(queryParams),
        accountsAPI.getGroups?.().catch(()=> null)
      ]);
      // Fallback group object for single-group pages
      if (groupId) setGroup({ id: groupId, name: `Group ${groupId}` });
      setCategories(Array.isArray(cats) ? cats : (cats.results || []));
      const assignArr = Array.isArray(assigns) ? assigns : (assigns.results || []);
      setAssignments(assignArr);
      // Groups list (flatten possible paginated response)
      if (groupsResp) {
        const gData = Array.isArray(groupsResp) ? groupsResp : (groupsResp.results || []);
        setGroups(gData);
      }
      setSelected(new Set());
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Failed to load data');
    } finally { setLoading(false); setIsFetching(false); }
  }, [groupId, filterGroup, loading]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Filter + search
  const filtered = useMemo(() => {
    let arr = assignments;
    if (filterCategory !== 'all') arr = arr.filter(a => String(a.template_permission?.category?.id) === String(filterCategory));
    if (filterGroup !== 'all') arr = arr.filter(a => String(a.group?.id) === String(filterGroup));
    if (search) {
      const s = search.toLowerCase();
      arr = arr.filter(a => {
        const perm = (a.template_permission?.label || '').toLowerCase();
        const groupName = (a.group?.name || group?.name || '').toLowerCase();
        const cat = (a.template_permission?.category?.label || a.template_permission?.category?.category || '').toLowerCase();
        return perm.includes(s) || groupName.includes(s) || cat.includes(s);
      });
    }
    return arr.slice();
  }, [assignments, filterCategory, filterGroup, search, group]);

  // Sort
  const sorted = useMemo(() => {
    const arr = [...filtered];
    const { field, direction } = ordering;
    const dir = direction === 'asc' ? 1 : -1;
    arr.sort((a,b) => {
      const val = (obj, f) => {
        switch(f){
          case 'group': return obj.group?.name || '';
          case 'template_permission': return obj.template_permission?.label || '';
          case 'category': return obj.template_permission?.category?.label || obj.template_permission?.category?.category || '';
          case 'created_at': return obj.created_at || '';
          case 'updated_at': return obj.updated_at || '';
          default: return '';
        }
      };
      return String(val(a, field)).localeCompare(String(val(b, field))) * dir;
    });
    return arr;
  }, [filtered, ordering]);

  // Pagination (client side)
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  useEffect(() => { if (page > totalPages) setPage(1); }, [totalPages, page]);
  const pageData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, page, pageSize]);

  // Selection helpers similar to UserManagement (page-level select)
  const toggleRow = (id) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAllOnPage = () => {
    const ids = pageData.map(a => a.id);
    setSelected(prev => {
      const n = new Set(prev);
      const allSelected = ids.every(i => n.has(i));
      ids.forEach(i => { if (allSelected) n.delete(i); else n.add(i); });
      return n;
    });
  };

  // DataTable integration
  const fmtDate = (iso) => {
    if (!iso) return '';
    try { return new Date(iso).toLocaleString(); } catch { return iso; }
  };

  const columns = useMemo(() => [
    {
      id: 'group',
      header: 'Group',
      sortable: true,
      sortKey: 'group',
      Cell: (row) => <span className="font-medium text-neutral-800 dark:text-neutral-100">{row.group?.name || group?.name}</span>
    },
    {
      id: 'template_permission',
      header: 'Template Permission',
      sortable: true,
      sortKey: 'template_permission',
      accessor: (row) => row.template_permission?.label || ''
    },
    {
      id: 'category',
      header: 'Category',
      sortable: true,
      sortKey: 'category',
      accessor: (row) => row.template_permission?.category?.label || row.template_permission?.category?.category || ''
    },
    {
      id: 'created_at',
      header: 'Created At',
      sortable: true,
      sortKey: 'created_at',
      accessor: (row) => fmtDate(row.created_at)
    },
    {
      id: 'updated_at',
      header: 'Updated At',
      sortable: true,
      sortKey: 'updated_at',
      accessor: (row) => fmtDate(row.updated_at)
    }
  ], [group]);

  const handleSortChange = (field, direction) => {
    // field comes from sortKey; map to ordering.field
    setOrdering({ field, direction });
  };

  const requestRevoke = () => setConfirmModal({ open: true, mode: 'revoke' });

  const performAction = async () => {
    if (confirmModal.mode === 'revoke') {
      const ids = Array.from(selected);
      if (!ids.length) { setConfirmModal({ open: false, mode: null }); return; }
      try { await groupTemplatePermissionsAPI.bulkDelete(ids); } catch (e) { alert(e?.message || 'Bulk revoke failed'); }
      finally { setConfirmModal({ open: false, mode: null }); fetchAll(); }
    }
  };

  // Remove old manual table sort UI (handled by DataTable header interactions)

  return (
    <MainLayout title="Group Template Permissions">
      <div className="mx-auto w-full flex flex-col gap-4">
        {/* Header + Actions */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <h1 className="text-xl font-semibold text-neutral-800 dark:text-neutral-100">Group Template Permissions</h1>
            {successMessage && (
              <div className="inline-flex items-center gap-2 rounded-md bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 px-3 py-1.5 text-xs font-medium border border-green-200 dark:border-green-800">
                {successMessage}
                <button onClick={() => setSuccessMessage(null)} className="ml-1 text-[10px] hover:underline">Dismiss</button>
              </div>
            )}
            <div className="flex flex-wrap gap-2 items-stretch">
              <input
                value={searchInput}
                onChange={e=>{ setSearchInput(e.target.value); setPage(1); }}
                placeholder="Search by Group, Category or Permission..."
                className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 w-72 md:w-80 xl:w-[26rem]"
              />
              <select value={filterGroup} onChange={e => { setFilterGroup(e.target.value); setPage(1); }} className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100">
                <option value="all">All Groups</option>
                {groups.map(g => (
                  <option key={g.id} value={g.id}>{g.name || `Group ${g.id}`}</option>
                ))}
              </select>
              <select value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setPage(1); }} className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100">
                <option value="all">All Categories</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.label || c.category || c.Category}</option>)}
              </select>
              {selected.size > 0 && (
                <button
                  onClick={requestRevoke}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200 text-sm font-medium flex items-center"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Revoke ({selected.size})
                </button>
              )}
              <button
                onClick={() => navigate(generateRoute(ROUTES.GROUP_TEMPLATE_PERMISSIONS_ADD, { id: groupId }))}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors duration-200 text-sm font-medium flex items-center"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                New Group Permission
              </button>
            </div>
          </div>
          {error && <div className="rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-900/20 dark:text-red-200">{error}</div>}
        </div>

        {/* Data Table */}
        <div className="flex flex-col gap-3">
          {/* Removed assignments count bar per request; keeping optional spinner */}
          {isFetching && <div className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400"><span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500" />Refreshing…</div>}
          <DataTable
            columns={columns}
            data={pageData}
            keyField="id"
            loading={loading}
            emptyMessage="No group template permissions found."
            selectable
            selected={selected}
            onToggleRow={toggleRow}
            onToggleAllPage={toggleAllOnPage}
            sortField={ordering.field}
            sortDirection={ordering.direction}
            onSortChange={handleSortChange}
            rowActions={(row) => (
              <button
                onClick={() => { setSelected(new Set([row.id])); requestRevoke(); }}
                className="text-xs font-medium px-2 py-1 rounded-md bg-red-100 text-red-700 hover:bg-red-200 transition-colors dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
              >
                Revoke
              </button>
            )}
            getRowClassName={(row) => selected.has(row.id) ? 'bg-primary-50/60 dark:bg-neutral-700/40' : ''}
          />
          <div className="flex items-center justify-end mt-2">
            <Pagination
              page={page}
              totalPages={totalPages}
              pageSize={pageSize}
              itemCountOnPage={pageData.length}
              totalCount={sorted.length}
              onPageChange={setPage}
              onPageSizeChange={(sz) => { setPageSize(sz); setPage(1); }}
              className="shadow-none bg-transparent p-0 mt-0"
            />
          </div>
        </div>
      </div>
      <ConfirmationModal
        isOpen={confirmModal.open}
        onClose={() => setConfirmModal({ open: false, mode: null })}
        title="Revoke Permissions"
        message={`Revoke ${selected.size} selected group assignment${selected.size===1?'':'s'}?`}
        onConfirm={performAction}
        confirmText="Revoke"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      />
    </MainLayout>
  );
};

export default GroupTemplatePermissions;
