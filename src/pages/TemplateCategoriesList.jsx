import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import { templateCategoriesAPI } from '../api/templateCategories.js';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';

const TemplateCategoriesList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [deleteModal, setDeleteModal] = useState({ open: false, id: null, name: '', bulk: false });
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'category');
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));
  const [pageSize, setPageSize] = useState(() => { try { return parseInt(localStorage.getItem('template_categories_page_size') || '20', 10) || 20; } catch { return 20; } });
  const headerCheckboxRef = useRef(null);

  const fetchData = async () => {
    setLoading(true); setError(null);
    try {
      const data = await templateCategoriesAPI.list();
      const arr = Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : (data?.data?.results || data?.data || []);
      setItems(arr || []);
    } catch (e) { setError(e?.response?.data?.detail || e.message || 'Failed to load'); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, []);

  // URL sync
  useEffect(() => {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (ordering !== 'category') sp.set('ordering', ordering);
    if (page !== 1) sp.set('page', String(page));
    if (pageSize !== 20) sp.set('page_size', String(pageSize));
    setSearchParams(sp, { replace: true });
  }, [search, ordering, page, pageSize, setSearchParams]);
  useEffect(() => { try { localStorage.setItem('template_categories_page_size', String(pageSize)); } catch { /* ignore */ } }, [pageSize]);

  const filtered = useMemo(() => {
    let list = items;
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(c => (
        (c.category || c.Category || '').toLowerCase().includes(s) ||
        (c.description || '').toLowerCase().includes(s) ||
        (c.icon_class || '').toLowerCase().includes(s)
      ));
    }
    return list;
  }, [items, search]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (ordering.startsWith('-')) {
      const f = ordering.slice(1);
      arr.sort((a,b) => String(b[f] || b.category || b.Category || '').localeCompare(String(a[f] || a.category || a.Category || '')));
    } else {
      arr.sort((a,b) => String(a[ordering] || a.category || a.Category || '').localeCompare(String(b[ordering] || b.category || b.Category || '')));
    }
    return arr;
  }, [filtered, ordering]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize; return sorted.slice(start, start + pageSize);
  }, [sorted, page, pageSize]);

  // Selection
  const toggleRow = (id) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAllOnPage = () => {
    const ids = paged.map(i => i.id);
    setSelected(prev => {
      const n = new Set(prev); const allOn = ids.every(id => n.has(id)); ids.forEach(id => { if (allOn) n.delete(id); else n.add(id); }); return n;
    });
  };

  // Delete operations
  const requestDelete = (cat) => setDeleteModal({ open: true, id: cat.id, name: cat.category || cat.Category || cat.label, bulk: false });
  const requestBulkDelete = () => setDeleteModal({ open: true, id: null, name: '', bulk: true });
  const performDelete = async () => {
    try {
      if (deleteModal.bulk) {
        const ids = Array.from(selected); if (ids.length) await templateCategoriesAPI.bulkDelete(ids); setSelected(new Set());
      } else if (deleteModal.id != null) {
        await templateCategoriesAPI.delete(deleteModal.id);
      }
      await fetchData();
    } catch (e) { alert(e?.response?.data?.detail || e.message || 'Delete failed'); }
    finally { setDeleteModal({ open: false, id: null, name: '', bulk: false }); }
  };

  // Header checkbox component
  const HeaderCheckbox = () => {
    const allOnPage = paged.length > 0 && paged.every(r => selected.has(r.id));
    const someOnPage = paged.some(r => selected.has(r.id));
    useEffect(() => { if (headerCheckboxRef.current) headerCheckboxRef.current.indeterminate = someOnPage && !allOnPage; }, [someOnPage, allOnPage]);
    return (
      <input
        ref={headerCheckboxRef}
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
          aria-label={`Select ${row.category || row.Category || row.label}`}
          checked={selected.has(row.id)}
          onChange={() => toggleRow(row.id)}
          className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
        />
      ),
    },
    { id: 'category', header: 'Category', Cell: c => <span className="font-medium text-neutral-800 dark:text-neutral-100">{c.category || c.Category || c.label}</span> },
    { id: 'description', header: 'Description', Cell: c => c.description || '—' },
    { id: 'icon_class', header: 'Icon', Cell: c => <i className={c.icon_class} /> },
    {
      id: 'actions',
      header: 'Actions',
      Cell: (row) => (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate(generateRoute(ROUTES.TEMPLATE_CATEGORIES_DETAIL, { id: row.id }))}
            className="px-3 py-1 bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-md text-xs font-medium transition-colors"
          >View</button>
          <button
            onClick={() => navigate(generateRoute(ROUTES.TEMPLATE_CATEGORIES_EDIT, { id: row.id }))}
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
    <MainLayout title="Template Categories">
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
            <option value="category">Category (A-Z)</option>
            <option value="-category">Category (Z-A)</option>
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
            onClick={() => navigate(ROUTES.TEMPLATE_CATEGORIES_ADD)}
          >
            New Category
          </button>
        </div>
      </div>

      {error && <div className="p-4 mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-400 font-medium">{error}</div>}

      <div className="rounded-lg bg-transparent dark:bg-transparent md:bg-white md:dark:bg-neutral-800 md:overflow-hidden md:shadow md:border md:border-neutral-200 md:dark:border-neutral-700">
        <DataTable
          data={paged}
          columns={columns}
          loading={loading}
          emptyMessage={loading ? 'Loading template categories...' : 'No template categories found'}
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
        title={deleteModal.bulk ? 'Delete Selected Categories' : 'Delete Category'}
        message={deleteModal.bulk ? `Are you sure you want to delete ${selected.size} categories? This action cannot be undone.` : `Delete template category "${deleteModal.name}"? This cannot be undone.`}
        onCancel={() => setDeleteModal({ open: false, id: null, name: '', bulk: false })}
        onConfirm={performDelete}
        confirmLabel="Delete"
        type="danger"
      />
    </MainLayout>
  );
};

export default TemplateCategoriesList;
