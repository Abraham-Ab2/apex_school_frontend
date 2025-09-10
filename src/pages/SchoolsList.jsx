import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { useSchoolsList, useDeleteSchool } from '../hooks/useSchoolsQueries.js';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';

export default function SchoolsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [pageSize, setPageSize] = useState(Number(searchParams.get('page_size')) || 20);
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'name');

  useEffect(() => {
    const next = {};
    if (search) next.search = search;
    if (page > 1) next.page = String(page);
    if (![10,20,50,100].includes(pageSize) || pageSize !== 20) next.page_size = String(pageSize);
    if (ordering && ordering !== 'name') next.ordering = ordering;
    setSearchParams(next, { replace: true });
  }, [search, page, pageSize, ordering, setSearchParams]);

  useEffect(() => { setPage(1); }, [search]);

  const { data, isLoading, error } = useSchoolsList({ page, page_size: pageSize, search: search || undefined, ordering });
  const delMut = useDeleteSchool();

  const listRaw = useMemo(() => (Array.isArray(data) ? data : data?.results || []), [data]);
  const count = data?.count ?? listRaw.length;
  const pages = useMemo(() => Math.max(1, Math.ceil(count / pageSize)), [count, pageSize]);
  const list = listRaw;

  const sortField = ordering.startsWith('-') ? ordering.slice(1) : ordering;
  const sortDirection = ordering.startsWith('-') ? 'desc' : 'asc';
  const handleSortChange = (field, direction) => {
    const nextOrdering = direction === 'desc' ? `-${field}` : field;
    setOrdering(nextOrdering);
    setPage(1);
  };

  const columns = useMemo(() => [
    {
      id: 'name',
      header: 'NAME',
      sortable: true,
      sortKey: 'name',
      className: 'min-w-[12rem]',
      Cell: (row) => (
        <Link className="text-blue-600 hover:underline" to={generateRoute(ROUTES.SCHOOLS_DETAIL, { id: row.id })}>{row.name}</Link>
      )
    },
    { id: 'district', header: 'DISTRICT', sortable: true, sortKey: 'district', accessor: r => r.district || '—', className: 'min-w-[8rem]' },
    { id: 'location', header: 'LOCATION', accessor: r => r.location || '—', className: 'min-w-[8rem]' },
    { id: 'contact_phone', header: 'PHONE', accessor: r => r.contact_phone || '—', className: 'w-40' },
    { id: 'email', header: 'EMAIL', accessor: r => r.email || '—', className: 'w-48' },
  ], []);

  return (
    <MainLayout title="Schools" subtitle="Manage registered schools">
      <div className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100">Apex School Management</h1>
        {/* Toolbar styled like ChurchesList */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={ROUTES.SCHOOLS_ADD} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-primary-600 hover:bg-primary-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
              <span>Add School</span>
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <svg aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 dark:text-neutral-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
              <input
                className="w-64 rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 pl-8 pr-3 py-1.5 text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Search schools..."
                value={search}
                onChange={e=> setSearch(e.target.value)}
                aria-label="Search schools"
              />
            </div>
            {search && (
              <button
                type="button"
                onClick={()=> setSearch('')}
                aria-label="Clear search"
                className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-md border border-neutral-300/70 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-600 hover:text-neutral-800 dark:hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500 transition shadow-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5"><path fillRule="evenodd" d="M4.22 4.22a.75.75 0 0 1 1.06 0L10 8.94l4.72-4.72a.75.75 0 1 1 1.06 1.06L11.06 10l4.72 4.72a.75.75 0 1 1-1.06 1.06L10 11.06l-4.72 4.72a.75.75 0 0 1-1.06-1.06L8.94 10 4.22 5.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" /></svg>
                Clear
              </button>
            )}
          </div>
        </div>

        {error && <div className="text-red-600 text-sm">Error loading schools</div>}

        <DataTable
          data={list}
          columns={columns}
          isLoading={isLoading}
          sortField={sortField}
          sortDirection={sortDirection}
          onSortChange={handleSortChange}
          renderActions={(row) => (
            <div className="flex gap-2">
              <Link to={generateRoute(ROUTES.SCHOOLS_DETAIL, { id: row.id })} className="px-3 py-1 bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-md text-xs font-medium transition-colors">View</Link>
              <Link to={generateRoute(ROUTES.SCHOOLS_EDIT, { id: row.id })} className="px-3 py-1 bg-secondary-100 text-secondary-700 hover:bg-secondary-200 rounded-md text-xs font-medium transition-colors">Edit</Link>
              <button onClick={()=> delMut.mutate(row.id)} className="px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md text-xs font-medium transition-colors">Delete</button>
            </div>
          )}
        />

        <div className="mt-1">
          <Pagination
            currentPage={page}
            totalPages={pages}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>
    </MainLayout>
  );
}
