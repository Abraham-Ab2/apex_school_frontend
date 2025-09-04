import React, { useEffect, useMemo, useRef, useState } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';
import { templatePermissionsAPI } from '../api/templatePermissions.js';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';

// Styled list page mirroring RolesList patterns: search, ordering, page size, DataTable, bulk delete.
const TemplatePermissionsList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filterCategory, setFilterCategory] = useState(searchParams.get('category') || 'all');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'label');
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));
  const [pageSize, setPageSize] = useState(() => { try { return parseInt(localStorage.getItem('template_permissions_page_size') || '20', 10) || 20; } catch { return 20; } });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [deleteModal, setDeleteModal] = useState({ open: false, id: null, name: '', bulk: false });
  const selectHeaderRef = useRef(null);

  // Fetch data & categories
  const fetchData = async () => {
    setLoading(true); setError(null);
    try {
      const [permsRes, catsRes] = await Promise.all([
        templatePermissionsAPI.list(),
        (templateCategoriesAPI.list?.() || templateCategoriesAPI.choices()),
      ]);
      const catList = Array.isArray(catsRes) ? catsRes : (catsRes.results || []);
      setCategories(catList || []);
      const arr = Array.isArray(permsRes?.results) ? permsRes.results : Array.isArray(permsRes) ? permsRes : (permsRes?.data?.results || permsRes?.data || permsRes || []);
      setItems(arr || []);
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Failed to load permissions');
    } finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, []);

  // Persist search params in URL
  useEffect(() => {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (ordering !== 'label') sp.set('ordering', ordering);
    if (filterCategory !== 'all') sp.set('category', filterCategory);
    if (page !== 1) sp.set('page', String(page));
    if (pageSize !== 20) sp.set('page_size', String(pageSize));
    setSearchParams(sp, { replace: true });
  }, [search, ordering, filterCategory, page, pageSize, setSearchParams]);

  useEffect(() => { try { localStorage.setItem('template_permissions_page_size', String(pageSize)); } catch { /* ignore */ } }, [pageSize]);

  // Derived filtered list
  const filtered = useMemo(() => {
    let list = items;
    if (filterCategory !== 'all') list = list.filter(p => String(p.category?.id) === String(filterCategory));
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(p => (
        p.label?.toLowerCase().includes(s) ||
        p.url_name?.toLowerCase().includes(s) ||
        (p.category?.label || p.category?.category || '').toLowerCase().includes(s)
      ));
    }
    return list;
  }, [items, filterCategory, search]);

  // Sort (client side)
  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (ordering.startsWith('-')) {
      const fld = ordering.slice(1);
      arr.sort((a,b) => String(b[fld] || '').localeCompare(String(a[fld] || '')));
    } else {
      arr.sort((a,b) => String(a[ordering] || '').localeCompare(String(b[ordering] || '')));
    }
    return arr;
  }, [filtered, ordering]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, page, pageSize]);

  // Selection handling
  const toggleRow = (id) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAllOnPage = () => {
    const ids = paged.map(p => p.id);
    setSelected(prev => {
      const n = new Set(prev);
      const allOnPage = ids.every(id => n.has(id));
      ids.forEach(id => { if (allOnPage) n.delete(id); else n.add(id); });
      return n;
    });
  };

  // Delete operations
  const requestDelete = (perm) => setDeleteModal({ open: true, id: perm.id, name: perm.label, bulk: false });
  const requestBulkDelete = () => setDeleteModal({ open: true, id: null, name: '', bulk: true });

  const performDelete = async () => {
    try {
      if (deleteModal.bulk) {
        const ids = Array.from(selected);
        if (ids.length) await templatePermissionsAPI.bulkDelete(ids);
        setSelected(new Set());
      } else if (deleteModal.id != null) {
        await templatePermissionsAPI.delete(deleteModal.id);
      }
      // Refresh list
      await fetchData();
    } catch (e) {
      alert(e?.response?.data?.detail || e.message || 'Delete failed');
    } finally {
      setDeleteModal({ open: false, id: null, name: '', bulk: false });
    }
  };

  // Custom header checkbox (mirrors RolesList styling)
  const HeaderCheckbox = () => {
    const allOnPage = paged.length > 0 && paged.every(r => selected.has(r.id));
    const someOnPage = paged.some(r => selected.has(r.id));
  useEffect(() => { if (selectHeaderRef.current) selectHeaderRef.current.indeterminate = someOnPage && !allOnPage; }, [someOnPage, allOnPage]);
    return (
      <input
    ref={selectHeaderRef}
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
      width: 40,
      Cell: (row) => (
        <input
          type="checkbox"
          aria-label={`Select ${row.label}`}
          checked={selected.has(row.id)}
          onChange={() => toggleRow(row.id)}
          className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
        />
      ),
    },
    { id: 'label', header: 'Label', Cell: p => <span className="font-medium text-neutral-800 dark:text-neutral-100">{p.label}</span> },
    { id: 'url_name', header: 'URL Name', Cell: p => p.url_name },
    { id: 'category', header: 'Category', Cell: p => p.category?.label || p.category?.category || '—' },
    { id: 'icon_class', header: 'Icon', Cell: p => <i className={p.icon_class} /> },
    {
      id: 'actions',
      header: 'Actions',
      Cell: (row) => (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate(generateRoute(ROUTES.TEMPLATE_PERMISSIONS_DETAIL, { id: row.id }))}
            className="px-3 py-1 bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-md text-xs font-medium transition-colors"
          >View</button>
          <button
            onClick={() => navigate(generateRoute(ROUTES.TEMPLATE_PERMISSIONS_DETAIL, { id: row.id }) + '?edit=1')}
            className="px-3 py-1 bg-secondary-100 text-secondary-700 hover:bg-secondary-200 rounded-md text-xs font-medium transition-colors"
          >Edit</button>
          <button
            onClick={() => requestDelete(row)}
            className="px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md text-xs font-medium transition-colors"
          >Delete</button>
        </div>
      ),
    },
  ];

  return (
    <MainLayout title="Template Permissions">
      <div className="flex items-center justify-between mb-5 gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <input
              className="peer w-48 sm:w-56 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm placeholder-transparent focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500 transition-colors"
              placeholder="Search"
              value={search}
              onChange={(e)=> { setSearch(e.target.value); setPage(1);} }
            />
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 peer-placeholder-shown:block hidden text-sm">Search</span>
          </div>
          <select
            className="bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
            value={ordering}
            onChange={(e)=> setOrdering(e.target.value)}
          >
            <option value="label">Label (A-Z)</option>
            <option value="-label">Label (Z-A)</option>
            <option value="url_name">URL (A-Z)</option>
            <option value="-url_name">URL (Z-A)</option>
          </select>
          <select
            className="bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-500"
            value={filterCategory}
            onChange={(e)=> { setFilterCategory(e.target.value); setPage(1); }}
            aria-label="Filter category"
          >
            <option value="all">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.label || c.category || c.Category}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <button
              className="inline-flex items-center gap-1 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-red-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900 transition"
              onClick={requestBulkDelete}
            >
              Delete Selected ({selected.size})
            </button>
          )}
          <button
            className="inline-flex items-center gap-1 px-4 py-2 rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-400/70 focus:ring-offset-1 dark:focus:ring-offset-neutral-900 transition bg-primary-600 hover:bg-primary-500 active:bg-primary-700 text-white"
            onClick={() => navigate(ROUTES.TEMPLATE_PERMISSIONS_ADD)}
          >
            New Permission
          </button>
        </div>
      </div>

      {error && <div className="p-4 mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-400 font-medium">{error}</div>}

      <div className="rounded-lg bg-transparent dark:bg-transparent md:bg-white md:dark:bg-neutral-800 md:overflow-hidden md:shadow md:border md:border-neutral-200 md:dark:border-neutral-700">
        <DataTable
          data={paged}
          columns={columns}
          loading={loading}
          emptyMessage={loading ? 'Loading template permissions...' : 'No template permissions found'}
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

      <ConfirmationModal
        isOpen={deleteModal.open}
        title={deleteModal.bulk ? 'Delete Selected Permissions' : 'Delete Permission'}
        message={deleteModal.bulk ? `Are you sure you want to delete ${selected.size} permissions? This action cannot be undone.` : `Delete template permission "${deleteModal.name}"? This cannot be undone.`}
        onCancel={() => setDeleteModal({ open: false, id: null, name: '', bulk: false })}
        onConfirm={performDelete}
        confirmLabel="Delete"
        type="danger"
      />
    </MainLayout>
  );
};

export default TemplatePermissionsList;
