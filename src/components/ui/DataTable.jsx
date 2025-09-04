import React, { useEffect, useMemo, useRef } from 'react';

/**
 * Reusable responsive data table (cards on < md, table on >= md).
 *
 * Props:
 * - columns: Array<{
 *      id: string,
 *      header: string | ReactNode,
 *      className?: string,
 *      accessor?: (row)=>any,
 *      Cell?: (row)=>ReactNode,
 *      mobileHidden?: boolean,          // hide in mobile card layout
 *      mobileTruncate?: number,         // number of characters to clamp in mobile view
 *      mobileNoTruncate?: boolean,      // show full value with wrapping on mobile (overrides mobileTruncate & truncate styling)
 *      label?: string,                  // fallback label for mobile (defaults to header if string)
 *      sortable?: boolean,
 *      sortKey?: string
 *   }>
 * - data: Array<any>
 * - keyField: string (default 'id')
 * - loading: boolean
 * - emptyMessage: string
 * - selectable: boolean (default true)
 * - selected: Set<any>
 * - onToggleRow: (key:any)=>void
 * - onToggleAllPage: ()=>void
 * - rowActions?: (row:any)=>ReactNode
 * - getRowClassName?: (row:any)=>string
 * - sortField?: string | null // the current sorted field id/key
 * - sortDirection?: 'asc' | 'desc' | null // current direction
 * - onSortChange?: (field: string, direction: 'asc' | 'desc') => void
 */
const DataTable = ({
  columns = [],
  data = [],
  keyField = 'id',
  loading = false,
  emptyMessage = 'No records found',
  selectable = true,
  selected = new Set(),
  onToggleRow,
  onToggleAllPage,
  rowActions,
  getRowClassName,
  sortField = null,
  sortDirection = null,
  onSortChange,
  // mobileCardLayout: 'default' => original 2-col grid details; 'stacked' => identity block then labeled rows one per line
  mobileCardLayout = 'default',
  // mobileCardStyle: visual treatment for mobile cards (default|elevated)
  mobileCardStyle = 'default',
  // Sticky columns (desktop): make the checkbox column and first data column sticky like UserLogs page
  stickyCheckbox = false,
  stickyFirstDataColumn = false,
}) => {
  // Helper to render a cell value
  const renderValue = (col, row) => {
    if (col.Cell) return col.Cell(row)
    if (col.accessor) return col.accessor(row)
    return row?.[col.id]
  }

  const idsOnPage = useMemo(() => data.map((r) => r?.[keyField]), [data, keyField])
  const isAllSelectedOnPage = useMemo(
    () => selectable && idsOnPage.length > 0 && idsOnPage.every((id) => selected.has(id)),
    [idsOnPage, selected, selectable]
  )
  const isIndeterminate = useMemo(
    () => selectable && selected.size > 0 && !isAllSelectedOnPage && idsOnPage.some((id) => selected.has(id)),
    [idsOnPage, selected, isAllSelectedOnPage, selectable]
  )
  const selectAllRef = useRef(null)
  useEffect(() => { if (selectAllRef.current) selectAllRef.current.indeterminate = isIndeterminate }, [isIndeterminate])
  const colCount = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)

  return (
  <div className="w-full relative z-0">
      {/* Mobile / small screens (cards) */}
  <div className="md:hidden space-y-4">
        {loading && (
          <div className="p-4 flex items-center justify-center text-sm text-neutral-600 dark:text-neutral-300 bg-white dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700 shadow">
            <span className="inline-block h-5 w-5 mr-2 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500 dark:border-t-primary-400" />
            Loading...
          </div>
        )}
        {!loading && data.length === 0 && (
          <div className="p-4 text-center text-sm text-neutral-600 dark:text-neutral-300 bg-white dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700 shadow">{emptyMessage}</div>
        )}
        {!loading && data.map((row) => {
          const key = row?.[keyField];
          const baseCard = 'relative flex flex-col gap-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800';
          const padding = mobileCardLayout === 'stacked' ? 'p-3.5' : 'p-3';
          const styleVariant = mobileCardStyle === 'elevated'
            ? 'shadow-md shadow-neutral-200/70 dark:shadow-black/30'
            : 'shadow-sm';
          return (
            <div
              key={key}
              className={`${baseCard} ${padding} ${styleVariant} ${getRowClassName ? getRowClassName(row) : ''}`}
            >
              {mobileCardLayout === 'stacked' ? (
                <>
                  <div className="flex items-start gap-3">
                    {selectable && (
                      <input
                        type="checkbox"
                        checked={selected.has(key)}
                        onChange={() => onToggleRow && onToggleRow(key)}
                        aria-label={`Select row ${key}`}
                        className="mt-0.5 form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
                      />
                    )}
                    <div className="flex-1 min-w-0 text-left font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                      {columns[0] ? (
                        renderValue(columns[0], row)
                      ) : (
                        <span>{key}</span>
                      )}
                    </div>
                  </div>
                  <div className={`mt-1 space-y-1 text-[12px] leading-snug ${selectable ? 'pl-8' : ''}`}> 
                    {columns.slice(1).map((col) => {
                      if (col.mobileHidden) return null;
                      const rawVal = renderValue(col, row);
                      let display;
                      if (typeof rawVal === 'string' || typeof rawVal === 'number') {
                        const str = String(rawVal);
                        if (col.mobileNoTruncate) {
                          display = str;
                        } else {
                          display = col.mobileTruncate && str.length > col.mobileTruncate ? str.slice(0, col.mobileTruncate) + '…' : str;
                        }
                      } else if (React.isValidElement(rawVal)) {
                        // If it's a React element (e.g. a styled badge), try to derive a plain text fallback for truncation; otherwise show element.
                        const fallback = (col.id && row[col.id] && typeof row[col.id] === 'string') ? row[col.id] : '';
                        if (!col.mobileNoTruncate && fallback && col.mobileTruncate && fallback.length > col.mobileTruncate) {
                          display = fallback.slice(0, col.mobileTruncate) + '…';
                        } else if (fallback) {
                          display = fallback; // simple text fallback
                        } else {
                          display = rawVal; // show the element directly
                        }
                      } else {
                        display = '';
                      }
                      const label = col.label || (typeof col.header === 'string' ? col.header : col.id);
                      return (
                        <div key={col.id} className="flex items-start gap-1 min-w-0">
                          <span className="font-semibold uppercase tracking-wide text-neutral-800 dark:text-neutral-200 shrink-0">{label}</span>
          <span className="font-semibold text-neutral-800 dark:text-neutral-200 shrink-0">:</span>
          <span className={`${col.mobileNoTruncate ? 'whitespace-normal break-all' : 'truncate'} text-neutral-700 dark:text-neutral-300`}
            title={typeof display === 'string' ? (!col.mobileNoTruncate && display.endsWith('…') ? (typeof rawVal === 'string' ? rawVal : (row[col.id] || '')) : display) : undefined}>{display}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-2">
                    {selectable && (
                      <input
                        type="checkbox"
                        checked={selected.has(key)}
                        onChange={() => onToggleRow && onToggleRow(key)}
                        aria-label={`Select row ${key}`}
                        className="mt-0.5 form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
                      />
                    )}
                    <span className="font-medium text-sm text-primary-700 dark:text-primary-300 truncate max-w-[11rem]">
                      {columns[0] ? renderValue(columns[0], row) : key}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] leading-snug text-neutral-600 dark:text-neutral-300">
                    {columns.slice(1).map((col) => {
                      if (col.mobileHidden) return null;
                      const rawVal = renderValue(col, row);
                      let display;
                      if (typeof rawVal === 'string' || typeof rawVal === 'number') {
                        const str = String(rawVal);
                        if (col.mobileNoTruncate) {
                          display = str;
                        } else {
                          display = col.mobileTruncate && str.length > col.mobileTruncate ? str.slice(0, col.mobileTruncate) + '…' : str;
                        }
                      } else if (React.isValidElement(rawVal)) {
                        const fallback = (col.id && row[col.id] && typeof row[col.id] === 'string') ? row[col.id] : '';
                        if (!col.mobileNoTruncate && fallback && col.mobileTruncate && fallback.length > col.mobileTruncate) {
                          display = fallback.slice(0, col.mobileTruncate) + '…';
                        } else if (fallback) {
                          display = fallback;
                        } else {
                          display = rawVal;
                        }
                      } else {
                        display = '';
                      }
                      const label = col.label || (typeof col.header === 'string' ? col.header : col.id);
                      return (
                        <div key={col.id} className="flex flex-col min-w-0">
                          <span className="uppercase text-[10px] tracking-wide text-neutral-500 dark:text-neutral-400">{label}</span>
          <span className={`${col.mobileNoTruncate ? 'whitespace-normal break-all' : 'truncate'}`}
            title={typeof display === 'string' ? (!col.mobileNoTruncate && display.endsWith('…') ? (typeof rawVal === 'string' ? rawVal : (row[col.id] || '')) : display) : undefined}>{display}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
              {rowActions && (
                <div className="pt-3 mt-2 border-t border-neutral-300 dark:border-neutral-600 flex gap-2 flex-nowrap overflow-x-auto scrollbar-thin scrollbar-thumb-neutral-300 dark:scrollbar-thumb-neutral-600 scrollbar-track-transparent justify-center">
                  {rowActions(row)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block">
        {/* Desktop wrapper: allow subtle max width expansion on very large screens while keeping centered content */}
  <div className="relative overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm lg:shadow md:ring-1 ring-neutral-100/60 dark:ring-0 themed-scrollbar z-0">
          <table className="min-w-full table-fixed align-middle text-[13px] lg:text-sm">
            <thead className="bg-gradient-to-b from-primary-50/90 to-primary-100/40 dark:from-neutral-700 dark:to-neutral-700/80 border-b border-primary-100/70 dark:border-neutral-600 sticky top-0 z-[100] backdrop-blur supports-[backdrop-filter]:bg-primary-50/80 dark:supports-[backdrop-filter]:bg-neutral-700/85">
              <tr className="">
                {selectable && (
                  <th
                    scope="col"
                    className={`w-10 min-w-[2.5rem] px-4 py-3 text-left align-middle ${stickyCheckbox ? 'sticky left-0 z-30 bg-gradient-to-b from-primary-50/90 to-primary-100/40 dark:from-neutral-700 dark:to-neutral-700/80 supports-[backdrop-filter]:bg-primary-50/80 dark:supports-[backdrop-filter]:bg-neutral-700/85' : ''}`}
                  >
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={isAllSelectedOnPage}
                      onChange={onToggleAllPage}
                      aria-label="Select all on page"
                      className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
                    />
                  </th>
                )}
                {columns.map((col, idx) => {
                  const sortable = col.sortable;
                  const colKey = col.sortKey || col.id;
                  const isActive = sortable && sortField === colKey;
                  const ariaSort = isActive ? (sortDirection === 'desc' ? 'descending' : 'ascending') : 'none';
                  const handleClick = () => {
                    if (!sortable || !onSortChange) return;
                    const nextDir = isActive ? (sortDirection === 'asc' ? 'desc' : 'asc') : 'asc';
                    onSortChange(colKey, nextDir);
                  };
                  const isFirstData = idx === 0 && stickyFirstDataColumn;
                  return (
                    <th
                      key={col.id}
                      scope="col"
                      aria-sort={ariaSort}
                      className={`px-4 xl:px-5 py-3 text-left text-[10px] tracking-wide font-semibold uppercase text-primary-700 dark:text-neutral-100 group ${col.className || ''} select-none ${isFirstData ? (stickyCheckbox ? 'sticky left-10' : 'sticky left-0') + ' z-20 bg-gradient-to-b from-primary-50/90 to-primary-100/40 dark:from-neutral-700 dark:to-neutral-700/80 supports-[backdrop-filter]:bg-primary-50/80 dark:supports-[backdrop-filter]:bg-neutral-700/85 w-[14rem] min-w-[14rem]' : ''}`}
                    >
                      {sortable ? (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={handleClick}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); }
                          }}
                          aria-label={`Sort by ${typeof col.header === 'string' ? col.header : colKey}`}
                          className="inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span className="flex items-center gap-1">
                            <span className="whitespace-nowrap">{col.header}</span>
                            <span className="flex flex-col text-[9px] leading-[9px] text-primary-500/70 group-hover:text-primary-600 dark:text-primary-300/70 dark:group-hover:text-primary-300">
                              <span className={`${isActive && sortDirection === 'asc' ? 'opacity-100 text-primary-600 dark:text-primary-300' : 'opacity-30'}`}>▲</span>
                              <span className={`${isActive && sortDirection === 'desc' ? 'opacity-100 text-primary-600 dark:text-primary-300' : 'opacity-30'}`}>▼</span>
                            </span>
                          </span>
                        </span>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
                {rowActions && (
                  <th scope="col" className="px-4 xl:px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wide text-primary-700 dark:text-neutral-100 whitespace-nowrap">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-700/80">
              {loading && (
                <tr>
                  <td colSpan={colCount} className="text-center py-8">
                    <span className="inline-block h-5 w-5 mr-2 align-[-0.125em] animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500 dark:border-t-primary-400" aria-hidden="true" />
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && data.length === 0 && (
                <tr>
                  <td colSpan={colCount} className="text-center py-8 text-neutral-600 dark:text-neutral-300">{emptyMessage}</td>
                </tr>
              )}
              {!loading && data.map((row) => {
                const key = row?.[keyField];
                return (
                  <tr
                    key={key}
                    className={`align-middle transition-colors even:bg-neutral-50/70 dark:even:bg-neutral-800/40 hover:bg-primary-50/70 dark:hover:bg-neutral-700/60 ${getRowClassName ? getRowClassName(row) : ''}`}
                  >
                    {selectable && (
                      <td className={`px-4 py-3 text-left align-middle ${stickyCheckbox ? 'sticky left-0 z-10 bg-white dark:bg-neutral-800' : ''}`}>
                        <input
                          type="checkbox"
                          checked={selected.has(key)}
                          onChange={() => onToggleRow && onToggleRow(key)}
                          aria-label={`Select row ${key}`}
                          className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
                        />
                      </td>
                    )}
                    {columns.map((col, idx) => {
                      const isFirstData = idx === 0 && stickyFirstDataColumn;
                      return (
                        <td
                          key={col.id}
                          className={`px-4 xl:px-5 py-3 text-left align-top ${idx === 0 ? 'font-medium text-neutral-900 dark:text-neutral-100' : 'text-neutral-700 dark:text-neutral-200'} ${col.className || ''} ${isFirstData ? (stickyCheckbox ? 'sticky left-10' : 'sticky left-0') + ' z-10 bg-white dark:bg-neutral-800 w-[14rem] min-w-[14rem]' : ''}`}
                        >
                          <div className="min-w-0 max-w-[15rem] 2xl:max-w-[20rem] break-words">
                            {renderValue(col, row)}
                          </div>
                        </td>
                      );
                    })}
                    {rowActions && (
                      <td className="px-4 xl:px-5 py-3 text-left align-middle">
                        <div className="flex gap-2 flex-nowrap overflow-x-auto themed-scrollbar">
                          {rowActions(row)}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {/* Fallback gradient edge for browsers without :has/utility (already handled by scroll-fade-x pseudo) */}
          <div className="hidden" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}

export default DataTable;
