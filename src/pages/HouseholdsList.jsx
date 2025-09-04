import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import MainLayout from '../components/layout/MainLayout.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';
import { householdsAPI } from '../api/api.js';
import { useHouseHoldsList } from '../hooks/useHouseholdsQueries.js';
import OfflineBadge from '../components/status/OfflineBadge.jsx';
import NetworkStatusBadge from '../components/status/NetworkStatusBadge.jsx';
import { useChurchChoices } from '../hooks/useChurchesQueries.js';

export default function HouseholdsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const pageSize = Number(searchParams.get('page_size')) || 20; // fixed page size (selector removed)
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'head_of_household');
  const [churchFilter, setChurchFilter] = useState(searchParams.get('church') || '');
  const [selected, setSelected] = useState(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDeleteBusy, setBulkDeleteBusy] = useState(false);
  const [singleDeleteId, setSingleDeleteId] = useState(null);
  const [singleDeleteBusy, setSingleDeleteBusy] = useState(false);
  // Bulk add removed
  const churchChoicesQuery = useChurchChoices();

  useEffect(() => {
    const next = {};
    if (search) next.search = search;
    if (churchFilter) next.church = churchFilter;
    if (page > 1) next.page = String(page);
    if (pageSize !== 20) next.page_size = String(pageSize);
    if (ordering && ordering !== 'head_of_household') next.ordering = ordering;
    setSearchParams(next, { replace: true });
  }, [search, churchFilter, page, pageSize, ordering, setSearchParams]);

  useEffect(() => { setPage(1); }, [search, churchFilter]);


  const params = { page, page_size: pageSize, ordering };
  if (search) params.search = search; // allow backend default search
  if (churchFilter) params.church = churchFilter;
  const { data, isLoading, error } = useHouseHoldsList(params);

  const listRaw = Array.isArray(data) ? data : data?.results || [];
  const count = data?.count ?? listRaw.length;
  const list = listRaw;
  const pages = useMemo(() => Math.max(1, Math.ceil(count / pageSize)), [count, pageSize]);

  useEffect(() => { // clean mismatch
    setSelected(prev => new Set([...prev].filter(id => list.some(r => r.id === id))));
  }, [list]);

  const onToggleRow = (id) => {
    setSelected(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };
  const onToggleAllPage = () => {
    const ids = list.map(r => r.id);
    const all = ids.every(id => selected.has(id));
    setSelected(prev => {
      const next = new Set(prev);
      if (all) ids.forEach(id => next.delete(id)); else ids.forEach(id => next.add(id));
      return next;
    });
  };

  const sortField = ordering.startsWith('-') ? ordering.slice(1) : ordering;
  const sortDirection = ordering.startsWith('-') ? 'desc' : 'asc';
  const handleSortChange = (field, direction) => {
    const nextOrdering = direction === 'desc' ? `-${field}` : field;
    setOrdering(nextOrdering);
    setPage(1);
  };

  const runBulkDelete = async () => {
    if (!selected.size) return;
    try {
      setBulkDeleteBusy(true);
      await householdsAPI.bulkDelete(Array.from(selected));
      setSelected(new Set());
    } catch { alert('Bulk delete failed'); }
    finally { setBulkDeleteBusy(false); setConfirmBulkDelete(false); }
  };

  const runSingleDelete = async () => {
    if (!singleDeleteId) return;
    try {
      setSingleDeleteBusy(true);
      await householdsAPI.deleteHouseHold(singleDeleteId);
      setSelected(prev => { const next = new Set(prev); next.delete(singleDeleteId); return next; });
    } catch { alert('Delete failed'); }
    finally { setSingleDeleteBusy(false); setSingleDeleteId(null); }
  };

  // Bulk add logic removed

  const columns = useMemo(() => [
    {
      id: 'head_of_household',
      header: 'HEAD',
      sortable: true,
      sortKey: 'head_of_household',
      className: 'min-w-[13rem]',
      Cell: (row) => (
        <div className="flex items-center gap-2">
          <Link className="text-blue-600 hover:underline max-w-[12rem] truncate" to={generateRoute(ROUTES.HOUSEHOLDS_DETAIL, { id: row.id })}>{row.head_of_household}</Link>
          {row._offline && <OfflineBadge />}
        </div>
      )
    },
  { id: 'hh_number', header: 'HH-NUMBER', accessor: r => r.hh_number || '—', className: 'w-40 whitespace-nowrap' },
    { id: 'church', header: 'CHURCH', accessor: r => r.church_name || '—', className: 'min-w-[10rem]' },
    { id: 'village', header: 'VILLAGE', accessor: r => r.village || '—', sortable: true, sortKey: 'village', className: 'min-w-[8rem]' },
  { id: 'created_at', header: 'CREATED', accessor: r => new Date(r.created_at).toLocaleDateString(), className: 'w-32' }
  ], []);

  // ---------------------------------------------
  // Export / Print helpers (mirroring ChurchesList style)
  // ---------------------------------------------
  const buildHouseholdsPdf = async () => {
    try {
      // Portrait to differ from churches (households narrower) but same heading style
      const doc = new jsPDF({ orientation: 'portrait' });
      const mottoText = 'He must increase, but I must decrease';
      const contactText = 'www.exaltchristchurches.org, +256772825702, +256772956484';
      const titleText = 'Apex School Community Worship Center Households';
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 10;
      const logoWidth = 24, logoHeight = 24, gap = 6;
      let logoLoaded = false, logoDataUrl = null;
      try {
        const resp = await fetch('/logo.png');
        if (resp.ok) {
          const blob = await resp.blob();
            logoDataUrl = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
          logoLoaded = true;
        }
      } catch { /* ignore */ }

      // Filters -> sub heading base
      const filterParts = [];
      if (churchFilter) filterParts.push(`Church ID: ${churchFilter}`);
      if (search) filterParts.push(`Search: "${search}"`);
      const baseSub = filterParts.length ? filterParts.join('  |  ') : 'All Households';
      const rows = list.map((r, idx) => [
        idx + 1,
        r.head_of_household,
        r.hh_number || '',
        r.church_name || '',
        r.village || '',
        new Date(r.created_at).toLocaleDateString()
      ]);

      // Title measurements
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
      const titleWidth = doc.getTextWidth(titleText);
      const totalWidth = logoLoaded ? (logoWidth + gap + titleWidth) : titleWidth;
      const startX = (pageWidth - totalWidth) / 2;
      const titleX = logoLoaded ? startX + logoWidth + gap : startX;
      if (logoLoaded && logoDataUrl) doc.addImage(logoDataUrl, 'PNG', startX, y, logoWidth, logoHeight);
      doc.text(titleText, titleX, y + 8, { align: 'left' });

      // Motto centered under title
      doc.setFont('helvetica', 'italic'); doc.setFontSize(12);
      doc.text(mottoText, titleX + (titleWidth / 2), y + 14, { align: 'center' });

      // Subheading with count
      const totalText = `${rows.length} ${rows.length === 1 ? 'household' : 'households'}`;
      const subHeading = `${baseSub} • ${totalText}`;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
      doc.text(subHeading, titleX + (titleWidth / 2), y + 20, { align: 'center' });

      // Contact info
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
      doc.text(contactText, titleX + (titleWidth / 2), y + 26, { align: 'center' });
      y = y + 26 + 4;

      doc.autoTable({
        head: [['NO.','Head','HH-NUMBER','Church','Village','Created']],
        body: rows,
        startY: y,
    styles: { fontSize: 11 },
        headStyles: { fillColor: [25,55,109] }
      });

      // Page numbers
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont('helvetica', 'italic'); doc.setFontSize(8);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - 10, doc.internal.pageSize.getHeight() - 6, { align: 'right' });
      }
      return doc;
    } catch (e) {
      alert('PDF generation failed');
      console.error(e);
      return null;
    }
  };

  const handleExportPdf = async () => {
    const doc = await buildHouseholdsPdf();
    if (doc) doc.save('households.pdf');
  };

  const handlePrint = async () => {
    const doc = await buildHouseholdsPdf();
    if (!doc) return;
    try {
      const blob = doc.output('blob');
      const blobUrl = URL.createObjectURL(blob);
      let iframe = document.getElementById('households-pdf-print-frame');
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'households-pdf-print-frame';
        iframe.style.position='fixed';
        iframe.style.right='0';
        iframe.style.bottom='0';
        iframe.style.width='0';
        iframe.style.height='0';
        iframe.style.border='0';
        document.body.appendChild(iframe);
      }
      iframe.src = blobUrl;
      iframe.onload = () => { iframe.contentWindow?.print(); };
    } catch {/* ignore */}
  };

  // ---------------------------------------------
  // CSV helpers removed

  return (
    <MainLayout title="Households" subtitle="Manage household records">
      <div className="space-y-6">
  <h1 className="text-2xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100">Apex School Community Worship Center Households</h1>
        {/* Toolbar (styled like ChurchesList) */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-3 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end flex-1">
            <div className="flex-1 min-w-[16rem] relative">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
                <input
                  aria-label="Search households"
                  value={search}
                  onChange={e=> setSearch(e.target.value)}
                  placeholder="Search by head, hh-number, or village..."
        className="w-full rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 pl-8 pr-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                />
              </div>
            <div>
              <select
                aria-label="Filter by church"
                value={churchFilter}
                onChange={e=> setChurchFilter(e.target.value)}
                className="w-48 rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="">All Churches</option>
                {(churchChoicesQuery.data || []).map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
              <NetworkStatusBadge />
            <Link to={ROUTES.HOUSEHOLDS_ADD} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-primary-600 hover:bg-primary-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
              <span>Add Household</span>
            </Link>
            {/* Bulk Add removed */}
            <button type="button" onClick={handleExportPdf} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-accent-600 hover:bg-accent-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent-500">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8l-6-6Z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M9 17h3"/></svg>
              <span>Export PDF</span>
            </button>
            <button type="button" onClick={handlePrint} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-neutral-600 hover:bg-neutral-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-neutral-500">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>
              <span>Print</span>
            </button>
            {selected.size > 0 && (
              <button onClick={()=> setConfirmBulkDelete(true)} disabled={bulkDeleteBusy} className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-red-600 hover:bg-red-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-red-500 disabled:opacity-50 transition">
                {bulkDeleteBusy && <span className="h-3 w-3 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />}
                Delete Selected ({selected.size})
              </button>
            )}
          </div>
        </div>

        <DataTable
          data={list}
          columns={columns}
          isLoading={isLoading}
          error={error ? 'Failed to load' : ''}
          emptyMessage="No households found"
          selectable
          selected={selected}
          onToggleRow={onToggleRow}
          onToggleAllPage={onToggleAllPage}
          pagination={false}
          sortField={sortField}
          sortDirection={sortDirection}
          onSortChange={handleSortChange}
          mobileCardLayout="stacked"
          mobileCardStyle="elevated"
          rowActions={(row) => (
            <>
              <Link
                to={generateRoute(ROUTES.HOUSEHOLDS_DETAIL, { id: row.id })}
                className="px-3 py-1.5 rounded-md bg-primary-50 hover:bg-primary-100 text-primary-700 text-[11px] font-medium whitespace-nowrap shadow-sm border border-primary-100"
              >View</Link>
              <Link
                to={generateRoute(ROUTES.HOUSEHOLDS_EDIT, { id: row.id })}
                className="px-3 py-1.5 rounded-md bg-secondary-100 hover:bg-secondary-200 text-secondary-700 text-[11px] font-medium whitespace-nowrap shadow-sm border border-secondary-200"
              >Edit</Link>
              <button
                onClick={()=> setSingleDeleteId(row.id)}
                className="px-3 py-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-medium whitespace-nowrap shadow-sm border border-red-100"
              >Delete</button>
            </>
          )}
        />
        <div className="mt-4">
          {/* page size selector locked intentionally by providing a single option */}
          <Pagination
            page={page}
            totalPages={pages}
            pageSize={pageSize}
            pageSizeOptions={[pageSize]}
            itemCountOnPage={list.length}
            totalCount={count}
            onPageChange={(p)=> setPage(Math.min(Math.max(1,p), pages))}
            onPageSizeChange={() => { /* no-op: fixed page size */ }}
          />
        </div>
      </div>

      <ConfirmationModal
        isOpen={confirmBulkDelete}
        title="Delete Households"
        message="Are you sure you want to delete the selected households?"
        userName={`${selected.size} households`}
        confirmText="Delete"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
        onClose={()=> setConfirmBulkDelete(false)}
        onConfirm={runBulkDelete}
        loading={bulkDeleteBusy}
      />

      <ConfirmationModal
        isOpen={!!singleDeleteId}
        title="Delete Household"
        message="Are you sure you want to delete this household? This action cannot be undone."
        userName={singleDeleteId ? `ID ${singleDeleteId}` : ''}
        confirmText="Delete"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
        onClose={()=> !singleDeleteBusy && setSingleDeleteId(null)}
        onConfirm={runSingleDelete}
        loading={singleDeleteBusy}
      />

  {/* Bulk Add modal removed */}
    </MainLayout>
  );
}
