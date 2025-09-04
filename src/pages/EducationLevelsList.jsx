import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import MainLayout from '../components/layout/MainLayout.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import { useEducationLevelsList, useDeleteEducationLevel, useBulkDeleteEducationLevels, useBulkImportEducationLevels, useDownloadEducationLevelsTemplate } from '../hooks/useEducationLevels.js';
import BulkImportModal from '../components/ui/BulkImportModal.jsx';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';

export default function EducationLevelsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [pageSize, setPageSize] = useState(Number(searchParams.get('page_size')) || 20);
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'name');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  // Bulk selection
  const [selected, setSelected] = useState(() => new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [showImport, setShowImport] = useState(false);

  useEffect(() => {
    const next = {};
    if (search) next.search = search;
    if (page > 1) next.page = String(page);
  if (![20,50,100].includes(pageSize) || pageSize !== 20) next.page_size = String(pageSize);
    if (ordering && ordering !== 'name') next.ordering = ordering;
    setSearchParams(next, { replace: true });
  }, [search, page, pageSize, ordering, setSearchParams]);

  useEffect(() => { setPage(1); }, [search]);

  const { data, isLoading, error } = useEducationLevelsList({ page, page_size: pageSize, search: search || undefined, ordering });
  const delMut = useDeleteEducationLevel();
  const bulkDelMut = useBulkDeleteEducationLevels();
  const bulkImportMut = useBulkImportEducationLevels();
  const templateQuery = useDownloadEducationLevelsTemplate();
  const listRaw = Array.isArray(data) ? data : data?.results || [];
  const count = data?.count ?? listRaw.length;
  const list = listRaw;
  const pages = useMemo(() => Math.max(1, Math.ceil(count / pageSize)), [count, pageSize]);

  const columns = useMemo(() => [
    {
      id: 'name',
      header: 'NAME',
      sortable: true,
      sortKey: 'name',
      className: 'min-w-[14rem]',
      Cell: (row) => (
        <Link className="text-blue-600 hover:underline font-medium" to={generateRoute(ROUTES.EDUCATION_LEVELS_DETAIL, { id: row.id })}>{row.name}</Link>
      )
    },
    { id: 'short_name', header: 'SHORT', accessor: r => r.short_name || '—', sortable: true, sortKey: 'short_name', className: 'w-32 uppercase tracking-wide text-xs' },
    { id: 'created_at', header: 'CREATED', accessor: r => (r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'), sortable: true, sortKey: 'created_at', className: 'w-32' },
    { id: 'updated_at', header: 'UPDATED', accessor: r => (r.updated_at ? new Date(r.updated_at).toLocaleDateString() : '—'), sortable: true, sortKey: 'updated_at', className: 'w-32' },
  ], []);

  const sortField = ordering.startsWith('-') ? ordering.slice(1) : ordering;
  const sortDirection = ordering.startsWith('-') ? 'desc' : 'asc';
  const handleSortChange = (field, direction) => {
    const nextOrdering = direction === 'desc' ? `-${field}` : field;
    setOrdering(nextOrdering);
    setPage(1);
  };

  // Selection handlers
  const onToggleRow = useCallback((id) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const onToggleAllPage = useCallback(() => {
    setSelected(prev => {
      const pageIds = list.map(r => r.id);
      const allSelected = pageIds.every(id => prev.has(id));
      if (allSelected) {
        const next = new Set(prev);
        pageIds.forEach(id => next.delete(id));
        return next;
      }
      const next = new Set(prev);
      pageIds.forEach(id => next.add(id));
      return next;
    });
  }, [list]);

  // Clear selection when search changes drastically or page size changes
  useEffect(() => { setSelected(new Set()); }, [search, pageSize]);

  // ---------------------------------------------
  // PDF Export (mirrors style in HouseholdsList simplified)
  // ---------------------------------------------
  const buildPdf = useCallback(async () => {
    try {
      const doc = new jsPDF({ orientation: 'portrait' });
      const mottoText = 'He must increase, but I must decrease';
      const contactText = 'www.exaltchristchurches.org';
      const titleText = 'Apex School Community Worship Center Education Levels';
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 10;
      // Attempt to load logo
      let logoDataUrl = null; let logoLoaded = false;
      try {
        const resp = await fetch('/logo.png');
        if (resp.ok) {
          const blob = await resp.blob();
          logoDataUrl = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
          logoLoaded = true;
        }
      } catch { /* ignore */ }
      const logoWidth = 24, logoHeight = 24, gap = 6;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
      const titleWidth = doc.getTextWidth(titleText);
      const totalWidth = logoLoaded ? (logoWidth + gap + titleWidth) : titleWidth;
      const startX = (pageWidth - totalWidth) / 2;
      const titleX = logoLoaded ? startX + logoWidth + gap : startX;
      if (logoLoaded && logoDataUrl) doc.addImage(logoDataUrl, 'PNG', startX, y, logoWidth, logoHeight);
      doc.text(titleText, titleX, y + 8, { align: 'left' });
      doc.setFont('helvetica', 'italic'); doc.setFontSize(12);
      doc.text(mottoText, pageWidth / 2, y + 16, { align: 'center' });
      const totalText = `${list.length} ${list.length === 1 ? 'level' : 'levels'}`;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
      doc.text(totalText, pageWidth / 2, y + 22, { align: 'center' });
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
      doc.text(contactText, pageWidth / 2, y + 28, { align: 'center' });
      y = y + 34;
      const rows = list.map((r, i) => [
        i + 1,
        r.name,
        r.short_name || '',
        r.created_at ? new Date(r.created_at).toLocaleDateString() : '',
        r.updated_at ? new Date(r.updated_at).toLocaleDateString() : ''
      ]);
      doc.autoTable({
        head: [['NO.', 'Name', 'Short', 'Created', 'Updated']],
        body: rows,
        startY: y,
        styles: { fontSize: 11 },
        headStyles: { fillColor: [25,55,109] }
      });
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont('helvetica', 'italic'); doc.setFontSize(8);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - 10, doc.internal.pageSize.getHeight() - 6, { align: 'right' });
      }
      return doc;
    } catch (e) {
      console.error(e); alert('PDF generation failed'); return null;
    }
  }, [list]);

  const handleExportPdf = async () => {
    const doc = await buildPdf();
    if (doc) doc.save('education_levels.pdf');
  };

  const handlePrint = async () => {
    const doc = await buildPdf();
    if (!doc) return;
    try {
      const blob = doc.output('blob');
      const blobUrl = URL.createObjectURL(blob);
      let iframe = document.getElementById('education-levels-pdf-print-frame');
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'education-levels-pdf-print-frame';
        Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
        document.body.appendChild(iframe);
      }
      iframe.src = blobUrl;
      iframe.onload = () => { iframe.contentWindow?.print(); };
    } catch {/* ignore */}
  };

  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await delMut.mutateAsync(confirmDeleteId);
      setSelected(prev => { const next = new Set(prev); next.delete(confirmDeleteId); return next; });
    } catch { alert('Delete failed'); }
    finally { setConfirmDeleteId(null); }
  };

  const confirmBulkDeleteAction = async () => {
    if (selected.size === 0) return;
    try {
      await bulkDelMut.mutateAsync(Array.from(selected));
      setSelected(new Set());
      setConfirmBulkDelete(false);
      // Optionally adjust page if empty after deletion
      if ((page - 1) * pageSize >= (count - selected.size) && page > 1) {
        setPage(page - 1);
      }
    } catch {
      alert('Bulk delete failed');
    }
  };

  return (
    <MainLayout title="Education Levels" subtitle="Manage standardized education level values">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100">Apex School Community Worship Center Education Levels</h1>
        {/* Toolbar (mirrors HouseholdsList structure) */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-3 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end flex-1">
            <div className="flex-1 min-w-[16rem] relative">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                aria-label="Search education levels"
                value={search}
                onChange={e=> setSearch(e.target.value)}
                placeholder="Search by name or short..."
                className="w-full rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 pl-8 pr-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={ROUTES.EDUCATION_LEVELS_CREATE} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-primary-600 hover:bg-primary-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
              <span>New Level</span>
            </Link>
            <button type="button" onClick={()=> setShowImport(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-secondary-600 hover:bg-secondary-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-secondary-500">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v18"/><path d="M5 12l7 7 7-7"/></svg>
              <span>Bulk Import</span>
            </button>
            <button type="button" onClick={handleExportPdf} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-accent-600 hover:bg-accent-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent-500">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8l-6-6Z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M9 17h3"/></svg>
              <span>Export PDF</span>
            </button>
            <button type="button" onClick={handlePrint} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-neutral-600 hover:bg-neutral-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-neutral-500">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>
              <span>Print</span>
            </button>
            {selected.size > 0 && (
              <button onClick={()=> setConfirmBulkDelete(true)} disabled={bulkDelMut.isPending} className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-red-600 hover:bg-red-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-red-500 disabled:opacity-50 transition">
                {bulkDelMut.isPending && <span className="h-3 w-3 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />}
                Delete Selected ({selected.size})
              </button>
            )}
          </div>
        </div>

        {error && <div className="text-red-600 text-sm">Error loading</div>}
        <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm overflow-hidden">
          <DataTable
            data={list}
            columns={columns}
            isLoading={isLoading}
            error={error ? 'Failed to load' : ''}
            emptyMessage="No education levels found"
            selectable={true}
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
                  to={generateRoute(ROUTES.EDUCATION_LEVELS_DETAIL, { id: row.id })}
                  className="px-3 py-1.5 rounded-md bg-primary-50 hover:bg-primary-100 text-primary-700 text-[11px] font-medium whitespace-nowrap shadow-sm border border-primary-100"
                >View</Link>
                <Link
                  to={generateRoute(ROUTES.EDUCATION_LEVELS_EDIT, { id: row.id })}
                  className="px-3 py-1.5 rounded-md bg-secondary-100 hover:bg-secondary-200 text-secondary-700 text-[11px] font-medium whitespace-nowrap shadow-sm border border-secondary-200"
                >Edit</Link>
                <button
                  onClick={() => setConfirmDeleteId(row.id)}
                  className="px-3 py-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-medium whitespace-nowrap shadow-sm border border-red-100"
                >Delete</button>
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

      <ConfirmationModal
        isOpen={!!confirmDeleteId}
        title="Delete Education Level"
        message="Are you sure you want to delete this education level?"
        confirmText={delMut.isPending ? 'Deleting...' : 'Delete'}
        onConfirm={confirmDelete}
        onClose={() => { if (!delMut.isPending) setConfirmDeleteId(null); }}
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      />

      <ConfirmationModal
        isOpen={confirmBulkDelete}
        title="Delete Selected Education Levels"
        message={`Are you sure you want to delete ${selected.size} selected education level${selected.size === 1 ? '' : 's'}?`}
        confirmText={bulkDelMut.isPending ? 'Deleting...' : 'Delete Selected'}
        onConfirm={confirmBulkDeleteAction}
        onClose={() => { if (!bulkDelMut.isPending) setConfirmBulkDelete(false); }}
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      />

      <BulkImportModal
        isOpen={showImport}
        onClose={()=> setShowImport(false)}
        title="Bulk Import Education Levels"
        description={<span>Upload a CSV or XLSX with columns: <code className="px-1 py-0.5 rounded bg-primary-50 text-primary-700 dark:bg-primary-700/30 dark:text-primary-200">name</code>, <code className="px-1 py-0.5 rounded bg-primary-50 text-primary-700 dark:bg-primary-700/30 dark:text-primary-200">short_name</code> (optional). Duplicates are skipped automatically.</span>}
        templateQuery={templateQuery}
        importMut={bulkImportMut}
        sampleColumns={[{name:'name', required:true},{name:'short_name', required:false}]}
        onImported={()=> { /* no-op: list invalidation handled by mutation hook */ }}
      />
    </MainLayout>
  );
}
