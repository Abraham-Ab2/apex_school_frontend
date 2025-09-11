import React, { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { useTermsList } from '../hooks/useTermsQueries.js';
import { ROUTES } from '../routes/routeConfig.js';

export default function TermsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [pageSize, setPageSize] = useState(Number(searchParams.get('page_size')) || 20);
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || '-start_date');

  useEffect(() => {
    const next = {};
    if (search) next.search = search;
    if (page > 1) next.page = String(page);
    if (![20,50,100].includes(pageSize) || pageSize !== 20) next.page_size = String(pageSize);
    if (ordering && ordering !== '-start_date') next.ordering = ordering;
    setSearchParams(next, { replace: true });
  }, [search, page, pageSize, ordering, setSearchParams]);

  useEffect(() => { setPage(1); }, [search]);

  const { data, isLoading, error } = useTermsList({ page, page_size: pageSize, search: search || undefined, ordering });
  const listRaw = Array.isArray(data) ? data : data?.results || [];
  const count = data?.count ?? listRaw.length;
  const list = listRaw;
  const pages = useMemo(() => Math.max(1, Math.ceil(count / pageSize)), [count, pageSize]);

  const columns = useMemo(() => [
    { id: 'name', header: 'TERM', accessor: r => r.name, sortable: true, sortKey: 'name', className: 'min-w-[10rem]' },
    { id: 'academic_year', header: 'YEAR', accessor: r => r.academic_year_name || r.academic_year, className: 'min-w-[12rem]' },
    { id: 'school', header: 'SCHOOL', accessor: r => r.school_name || r.school, className: 'min-w-[12rem]' },
    { id: 'period', header: 'PERIOD', accessor: r => `${r.start_date} → ${r.end_date}`, sortable: true, sortKey: 'start_date', className: 'min-w-[14rem]' },
    { id: 'active', header: 'ACTIVE', accessor: r => r.is_active ? 'Yes' : 'No', sortable: true, sortKey: 'is_active', className: 'w-20' },
  ], []);

  const sortField = ordering.startsWith('-') ? ordering.slice(1) : ordering;
  const sortDirection = ordering.startsWith('-') ? 'desc' : 'asc';
  const handleSortChange = (field, direction) => {
    const nextOrdering = direction === 'desc' ? `-${field}` : field;
    setOrdering(nextOrdering);
    setPage(1);
  };

  return (
    <MainLayout title="Terms" subtitle="Manage school terms per academic year">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-3 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end flex-1">
            <div className="flex-1 min-w-[16rem]">
              <input aria-label="Search" value={search} onChange={(e)=> setSearch(e.target.value)} placeholder="Search by term or year" className="w-full rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={ROUTES.TERMS_ADD} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-primary-600 hover:bg-primary-700 text-white">New Term</Link>
          </div>
        </div>

        {error && <div className="text-red-600 text-sm">Error loading</div>}
        <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm overflow-hidden">
          <DataTable
            data={list}
            columns={columns}
            isLoading={isLoading}
            error={error ? 'Failed to load' : ''}
            emptyMessage="No terms found"
            pagination={false}
            sortField={sortField}
            sortDirection={sortDirection}
            onSortChange={handleSortChange}
            rowActions={(row) => (
              <>
                <Link to={`${ROUTES.TERMS_DETAIL.replace(':id', row.id)}`} className="px-3 py-1.5 rounded-md bg-primary-50 hover:bg-primary-100 text-primary-700 text-[11px] font-medium">View</Link>
                <Link to={`${ROUTES.TERMS_EDIT.replace(':id', row.id)}`} className="px-3 py-1.5 rounded-md bg-secondary-100 hover:bg-secondary-200 text-secondary-700 text-[11px] font-medium">Edit</Link>
              </>
            )}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Pagination
            page={page}
            totalPages={pages}
            pageSize={pageSize}
            itemCountOnPage={list.length}
            totalCount={count}
            onPageChange={setPage}
            onPageSizeChange={(sz)=>{ setPageSize(sz); setPage(1); }}
          />
        </div>
      </div>
    </MainLayout>
  );
}
