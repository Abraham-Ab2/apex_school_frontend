import React, { useState, useMemo, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Link, useSearchParams } from 'react-router-dom';
import { useChurchesList, useDeleteChurch, churchKeys } from '../hooks/useChurchesQueries.js';
import { churchesAPI } from '../api/api.js';
import { ROUTES, generateRoute } from '../routes/routeConfig.js';
import MainLayout from '../components/layout/MainLayout.jsx';
import ConfirmationModal from '../components/ui/ConfirmationModal.jsx';
import BulkImportModal from '../components/ui/BulkImportModal.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';

// Helper: convert ISO 3166-1 alpha-2 country code to English display name
let regionDisplay;
function countryFullName(code) {
  if (!code) return '—';
  try {
    if (!regionDisplay) regionDisplay = new Intl.DisplayNames(['en'], { type: 'region' });
    const name = regionDisplay.of(String(code).toUpperCase());
    return name || code;
  } catch {
    // Fallback minimal map (extend as needed)
    const fallback = { UG: 'Uganda' };
    return fallback[code.toUpperCase()] || code;
  }
}

export default function ChurchesList() {
  const [searchParams, setSearchParams] = useSearchParams();
    // Accept legacy 'q' param but prefer 'search'
    const initialSearchParam = searchParams.get('search') || searchParams.get('q') || '';
    const [search, setSearch] = useState(initialSearchParam);
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [countryFilter, setCountryFilter] = useState(searchParams.get('country') || '');
  const [pageSize, setPageSize] = useState(Number(searchParams.get('page_size')) || 20);
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || 'name');
  // Sync query params
  useEffect(() => {
    const next = {};
  if (search) next.search = search;
  // Include search_fields so backend (if implemented) can broaden matching across specified fields
  const searchFields = 'name,country,district,county,sub_county,parish,village';
  if (search) next.search_fields = searchFields;
  if (countryFilter) next.country = countryFilter;
    if (page > 1) next.page = String(page);
    if (![10,20,50,100].includes(pageSize) || pageSize !== 20) next.page_size = String(pageSize);
    if (ordering && ordering !== 'name') next.ordering = ordering;
    setSearchParams(next, { replace: true });
  }, [search, countryFilter, page, pageSize, ordering, setSearchParams]);

  // Reset page when search changes (debounce simple)
  useEffect(() => { setPage(1); }, [search]);
  const searchFields = 'name,country,district,county,sub_county,parish,village';
  const { data, isLoading, error } = useChurchesList({ page, page_size: pageSize, search: search || undefined, ordering, ...(search ? { search_fields: searchFields } : {}), ...(countryFilter ? { country: countryFilter } : {}) });
  const delMut = useDeleteChurch();
  const [selected, setSelected] = useState(new Set()); // Set of selected church IDs (current and across pages)
  const [showBulkCreate, setShowBulkCreate] = useState(false);
  const [importPending, setImportPending] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const qc = useQueryClient();
  const [bulkDeleteBusy, setBulkDeleteBusy] = useState(false);
  const [confirmDeleteSingle, setConfirmDeleteSingle] = useState(null); // row object awaiting confirmation
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  // Legacy bulk create states removed in favor of reusable BulkImportModal.
  // csvHeaders removed (handled inline in BulkImportModal templateQuery)

  // Template CSV is generated inline in BulkImportModal's templateQuery prop.

  // Validation helper inserted before runBulkCreate
  const REQUIRED_FIELDS = ['name','country'];
  // Replace the entire manual bulk creation flow with server-side bulkCreate call from parsed CSV via reusable modal.

  // CSV handling delegated to BulkImportModal (EducationLevels pattern) via import mutation below.

  const listRaw = useMemo(() => (Array.isArray(data) ? data : data?.results || []), [data]);
  const count = data?.count ?? listRaw.length;
  const pages = useMemo(() => Math.max(1, Math.ceil(count / pageSize)), [count, pageSize]);
  const pageData = listRaw; // backend already provided correct page slice
  const list = listRaw; // for exports

  // (Removed cleanup effect that caused infinite re-renders by always setting a new Set)

  // Selection handlers for DataTable
  const onToggleRow = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };
  const onToggleAllPage = () => {
    const idsOnPage = list.map(c => c.id);
    const allSelectedOnPage = idsOnPage.every(id => selected.has(id));
    setSelected(prev => {
      const next = new Set(prev);
      if (allSelectedOnPage) {
        idsOnPage.forEach(id => next.delete(id));
      } else {
        idsOnPage.forEach(id => next.add(id));
      }
      return next;
    });
  };

  // Sorting integration with DataTable
  const sortField = ordering.startsWith('-') ? ordering.slice(1) : ordering;
  const sortDirection = ordering.startsWith('-') ? 'desc' : 'asc';
  const handleSortChange = (field, direction) => {
    const nextOrdering = direction === 'desc' ? `-${field}` : field;
    setOrdering(nextOrdering);
    setPage(1);
  };

  // Columns definition for DataTable
  const columns = useMemo(() => [
    {
      id: 'name',
      header: 'NAME',
      sortable: true,
      sortKey: 'name',
      className: 'min-w-[12rem]',
      Cell: (row) => (
        <Link className="text-blue-600 hover:underline" to={generateRoute(ROUTES.CHURCHES_DETAIL, { id: row.id })}>{row.name}</Link>
      )
    },
    {
      id: 'abbreviation',
      header: 'ABBR',
      accessor: r => r.abbreviation || '—',
      mobileTruncate: 10,
  className: 'w-32 whitespace-nowrap'
    },
    {
      id: 'country',
      header: 'COUNTRY',
      sortable: true,
      sortKey: 'country',
      accessor: r => countryFullName(r.country),
      className: 'w-32'
    },
    {
      id: 'district',
      header: 'DISTRICT',
      sortable: true,
      sortKey: 'district',
      accessor: r => r.district || '—',
      mobileTruncate: 18,
      className: 'min-w-[8rem]'
    },
    {
      id: 'village',
      header: 'VILLAGE',
      sortable: true,
      sortKey: 'village',
      accessor: r => r.village || '—',
      mobileTruncate: 18,
      className: 'min-w-[8rem]'
    },
    {
      id: 'establishment_date',
      header: 'ESTABLISHMENT',
      sortable: true,
      sortKey: 'establishment_date',
      accessor: r => r.establishment_date || '—',
      className: 'w-36'
    },
  ], []);

  // Bulk delete execute (confirmation handled via modal)
  const runBulkDelete = async () => {
    if (!selected.size) return;
    try {
      setBulkDeleteBusy(true);
      await churchesAPI.bulkDelete(Array.from(selected));
      setSelected(new Set());
    } catch {
      alert('Bulk delete failed');
    } finally {
      setBulkDeleteBusy(false);
      setConfirmBulkDelete(false);
    }
  };

  // Replace original runBulkCreate implementation
  // runBulkCreate removed.

  // Build PDF (export + print share this) and return the jsPDF instance
  const buildChurchesPdf = async () => {
    try {
  const doc = new jsPDF({ orientation: 'landscape' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const titleText = 'Apex School Community Worship Center Churches';
  const titleFont = 'helvetica';
  const titleFontStyle = 'bold';
  const titleFontSize = 16; // slightly smaller for better fit
  const subFont = 'helvetica';
  const subFontStyle = 'normal';
  const subFontSize = 11; // increased for better readability
  const mottoText = 'He must increase, but I must decrease';
  const mottoFontStyle = 'italic';
  const mottoFontSize = 12;
  const logoWidth = 24;
  const logoHeight = 24;
  const gap = 6; // space between logo and heading
  let logoLoaded = false;
  let logoDataUrl = null;
  let y = 10;
  const contactText = 'www.exaltchristchurches.org, +256772825702, +256772956484';
  const contactFontSize = 10;

      // Dynamic sub heading based on filters
      const filterParts = [];
      if (countryFilter) filterParts.push(`Country: ${countryFullName(countryFilter)}`);
      if (search) filterParts.push(`Search: "${search}"`);
        // rows not yet built; will append count later
        let subHeadingBase = filterParts.length ? filterParts.join('  |  ') : 'All Churches';

      // Attempt to load logo first (so we can measure placement)
      try {
        const resp = await fetch('/logo.png');
        if (resp.ok) {
          const blob = await resp.blob();
          logoDataUrl = await new Promise(res => {
            const fr = new FileReader();
            fr.onload = () => res(fr.result);
            fr.readAsDataURL(blob);
          });
          logoLoaded = true;
        }
      } catch { /* ignore logo failure */ }

  // Measure title width with intended professional font styling
  doc.setFont(titleFont, titleFontStyle);
  doc.setFontSize(titleFontSize);
  const titleWidth = doc.getTextWidth(titleText);
      const totalWidth = logoLoaded ? (logoWidth + gap + titleWidth) : titleWidth;
      const startX = (pageWidth - totalWidth) / 2; // left edge of group
      const titleX = logoLoaded ? startX + logoWidth + gap : startX;
      if (logoLoaded && logoDataUrl) {
        doc.addImage(logoDataUrl, 'PNG', startX, y, logoWidth, logoHeight);
      }
  // Draw title with chosen professional styling
  doc.text(titleText, titleX, y + 8, { align: 'left' });
  // Motto line directly under title
  doc.setFont(subFont, mottoFontStyle);
  doc.setFontSize(mottoFontSize);
  doc.text(mottoText, titleX + (titleWidth / 2), y + 14, { align: 'center' });
  // Prepare subheading font
  doc.setFont(subFont, subFontStyle);
  doc.setFontSize(subFontSize);
  const rows = list.map((r, idx) => [
        idx + 1,
        r.name,
        r.abbreviation || '',
        countryFullName(r.country),
        r.district || '',
        r.village || '',
        r.establishment_date || ''
      ]);

  const totalText = `${rows.length} ${rows.length === 1 ? 'church' : 'churches'}`;
  const subHeading = `${subHeadingBase} • ${totalText}`;
  // Dynamic subheading centered under motto
  doc.text(subHeading, titleX + (titleWidth / 2), y + 20, { align: 'center' });
  // Contact info line below dynamic subheading
  doc.setFont(subFont, 'bold');
  doc.setFontSize(contactFontSize);
  doc.text(contactText, titleX + (titleWidth / 2), y + 26, { align: 'center' });
  y = y + 26 + 4; // tighter space (contact line baseline + small 4pt gap)

      doc.autoTable({
        head: [['No.','Name','Short','Country','District','Village','Est. Date']],
        body: rows,
        startY: y,
        styles: { fontSize: 11 },
        headStyles: { fillColor: [25,55,109] }
      });

      // Add page numbers (footer) after table rendering
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        const footerText = `Page ${i} of ${pageCount}`;
        const footerY = doc.internal.pageSize.getHeight() - 6;
        doc.text(footerText, pageWidth - 10, footerY, { align: 'right' });
      }
      return doc;
    } catch (e) {
      alert('PDF generation failed');
      console.error(e);
      return null;
    }
  };

  // Export current (filtered) list to PDF with logo + headings
  const handleExportPdf = async () => {
    const doc = await buildChurchesPdf();
    if (doc) doc.save('churches.pdf');
  };

  // Print current page (table area)
  const handlePrint = async () => {
    const doc = await buildChurchesPdf();
    if (!doc) return;
    try {
      const blob = doc.output('blob');
      const blobUrl = URL.createObjectURL(blob);
      let iframe = document.getElementById('pdf-print-frame');
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'pdf-print-frame';
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);
      }
      iframe.onload = () => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
          setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        } catch (err) {
          console.error(err);
        }
      };
      iframe.src = blobUrl;
    } catch (e) {
      console.error(e);
      alert('Unable to generate print.');
    }
  };

  return (
    <MainLayout title="Churches" subtitle="Manage registered churches">
      <div className="space-y-5">
  <h1 className="text-2xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100">Apex School Community Worship Center Churches</h1>
        {/* Professional Toolbar */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
              <Link to={ROUTES.CHURCHES_ADD} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-primary-600 hover:bg-primary-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>Add New Church</span>
            </Link>
            <button
              onClick={() => setShowBulkCreate(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-secondary-600 hover:bg-secondary-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-secondary-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v18" />
                <path d="M5 12l7 7 7-7" />
              </svg>
              <span>Bulk Import</span>
            </button>
            <button
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-accent-600 hover:bg-accent-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 2H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8l-6-6Z" />
                <path d="M14 2v6h6" />
                <path d="M9 13h6" />
                <path d="M9 17h3" />
              </svg>
              <span>Export PDF</span>
            </button>
            <button
              onClick={handlePrint}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-neutral-600 hover:bg-neutral-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-neutral-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9V2h12v7" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <path d="M6 14h12v8H6z" />
              </svg>
              <span>Print</span>
            </button>
            {selected.size > 0 && (
              <button
                disabled={bulkDeleteBusy}
                onClick={() => setConfirmBulkDelete(true)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md shadow-sm bg-red-600 hover:bg-red-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-red-500 disabled:opacity-50 transition"
              >{bulkDeleteBusy && <span className="h-3 w-3 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />}Delete Selected ({selected.size})</button>
            )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <svg aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 dark:text-neutral-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="7" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    className="w-64 rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 pl-8 pr-3 py-1.5 text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="Search name, country, district, village..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    aria-label="Search churches"
                  />
                </div>
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-md border border-neutral-300/70 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-600 hover:text-neutral-800 dark:hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500 transition shadow-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
                      <path fillRule="evenodd" d="M4.22 4.22a.75.75 0 0 1 1.06 0L10 8.94l4.72-4.72a.75.75 0 1 1 1.06 1.06L11.06 10l4.72 4.72a.75.75 0 1 1-1.06 1.06L10 11.06l-4.72 4.72a.75.75 0 0 1-1.06-1.06L8.94 10 4.22 5.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                    </svg>
                    Clear
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <select
                  className="rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 px-3 py-2 text-sm font-medium text-primary-700 dark:text-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                  value={countryFilter}
                  onChange={e => { setCountryFilter(e.target.value); setPage(1); }}
                >
                  <option value="">All Countries</option>
                  <option value="UG">Uganda</option>
                </select>
                {countryFilter && (
                  <button
                    type="button"
                    onClick={() => setCountryFilter('')}
                    aria-label="Clear country filter"
                    className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-md border border-neutral-300/70 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-600 hover:text-neutral-800 dark:hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary-500 transition shadow-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
                      <path fillRule="evenodd" d="M4.22 4.22a.75.75 0 0 1 1.06 0L10 8.94l4.72-4.72a.75.75 0 1 1 1.06 1.06L11.06 10l4.72 4.72a.75.75 0 1 1-1.06 1.06L10 11.06l-4.72 4.72a.75.75 0 0 1-1.06-1.06L8.94 10 4.22 5.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                    </svg>
                    Clear
                  </button>
                )}
              </div>
            </div>{/* end filters container */}
        </div>{/* end toolbar wrapper */}
        {error && <div className="text-red-600 text-sm">Error loading churches</div>}

        {/* Data Table (styled wrapper mirroring TemplatePermissionsList) */}
        <div className="rounded-lg bg-transparent dark:bg-transparent md:bg-white md:dark:bg-neutral-800 md:overflow-hidden md:shadow md:border md:border-neutral-200 md:dark:border-neutral-700">
          <DataTable
            columns={columns}
            data={pageData}
            keyField="id"
            loading={isLoading}
            emptyMessage={search ? 'No churches match your search' : 'No churches found'}
            selectable
            selected={selected}
            onToggleRow={onToggleRow}
            onToggleAllPage={onToggleAllPage}
            sortField={sortField}
            sortDirection={sortDirection}
            onSortChange={handleSortChange}
            mobileCardLayout="stacked"
            rowActions={(row) => (
              <>
                <Link to={generateRoute(ROUTES.CHURCHES_DETAIL, { id: row.id })} className="px-3 py-1 bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-md text-xs font-medium transition-colors">View</Link>
                <Link to={generateRoute(ROUTES.CHURCHES_EDIT, { id: row.id })} className="px-3 py-1 bg-secondary-100 text-secondary-700 hover:bg-secondary-200 rounded-md text-xs font-medium transition-colors">Edit</Link>
                <button
                  onClick={() => setConfirmDeleteSingle(row)}
                  className="px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md text-xs font-medium transition-colors"
                >Delete</button>
              </>
            )}
          />
        </div>

        {/* Pagination */}
  <Pagination
          page={page}
          totalPages={pages}
          pageSize={pageSize}
          pageSizeOptions={[10,20,50,100]}
          itemCountOnPage={pageData.length}
          totalCount={count}
          onPageChange={(p)=> setPage(Math.min(Math.max(1, p), pages))}
          onPageSizeChange={(sz)=> { setPageSize(sz); setPage(1); }}
        />

      <BulkImportModal
        isOpen={showBulkCreate}
        onClose={()=> setShowBulkCreate(false)}
        title="Bulk Import Churches"
        description={<span>Upload a CSV or XLSX with columns: <code className="px-1 py-0.5 rounded bg-primary-50 text-primary-700 dark:bg-primary-700/30 dark:text-primary-200">name</code>, <code className="px-1 py-0.5 rounded bg-primary-50 text-primary-700 dark:bg-primary-700/30 dark:text-primary-200">country</code>. Only these are required.</span>}
        templateQuery={{ data: (()=> { const header='name,country'; const sample='Central,UG'; return header+'\n'+sample+'\n'; })(), isLoading:false, isError:false }}
        templateFilename="churches_template.csv"
        importMut={{
          isPending: importPending,
          data: importResult,
          mutate: (file) => {
            setImportResult(null);
            setImportPending(true);
            const reader = new FileReader();
            reader.onload = async e => {
              try {
                const text = String(e.target.result || '').trim();
                const lines = text.split(/\r?\n/).filter(l=>l.trim());
                if (!lines.length) { alert('Empty file'); return; }
                const headers = lines[0].split(',').map(h=>h.trim().toLowerCase());
                const required = ['name','country'];
                if (!required.every(r=> headers.includes(r))) { alert('Missing required headers name,country'); return; }
                const hIndex = Object.fromEntries(headers.map((h,i)=>[h,i]));
                const rows = lines.slice(1).map(line => line.split(',').map(c=>c.trim()));
                const objects = rows.filter(r=>r.some(v=>v)).map(cols => ({
                  name: cols[hIndex.name] || '',
                  country: (cols[hIndex.country]||'').toUpperCase(),
                })).filter(o=> o.name && o.country);
                if (!objects.length) { alert('No valid rows'); return; }
                const created = await churchesAPI.bulkCreate(objects);
                setImportResult({ created: Array.isArray(created) ? created.length : objects.length, skipped: 0, errors: [] });
                // Invalidate all church-related queries so list refreshes immediately
                qc.invalidateQueries({ queryKey: churchKeys.all });
              } catch { alert('Import failed'); }
              finally { setImportPending(false); }
            };
            reader.readAsText(file);
          }
        }}
        sampleColumns={[{name:'name', required:true},{name:'country', required:true}]}
      />
      {/* Delete Confirmation Modals */}
      <ConfirmationModal
        isOpen={!!confirmDeleteSingle}
        title="Delete Church"
        message={`Are you sure you want to delete`}
        userName={confirmDeleteSingle ? `${confirmDeleteSingle.name} Church` : ''}
        confirmText="Delete"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
        onClose={() => setConfirmDeleteSingle(null)}
        onConfirm={() => { if (confirmDeleteSingle) delMut.mutate(confirmDeleteSingle.id); }}
      />
      <ConfirmationModal
        isOpen={confirmBulkDelete}
        title="Delete Selected Churches"
        message={`Are you sure you want to delete ${selected.size} selected church(es)?`}
        confirmText="Delete All"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
        onClose={() => setConfirmBulkDelete(false)}
        onConfirm={runBulkDelete}
      />
      </div>
    </MainLayout>
  );
}
