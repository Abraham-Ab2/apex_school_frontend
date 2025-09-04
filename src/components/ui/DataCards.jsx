import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Reusable mobile cards list (visible on < md only).
 *
 * Props:
 * - data: Array<any>
 * - keyField: string (default 'id')
 * - loading: boolean
 * - emptyMessage: string
 * - selected: Set<any>
 * - selectable: boolean (default true)
 * - onToggleRow: (key:any)=>void
 * - onToggleAllPage: ()=>void
 * - renderTitle: (row)=>ReactNode
 * - renderActions: (row)=>ReactNode
 * - renderDetails: (row)=>ReactNode
 * - toolbarRight?: ReactNode (rendered on top bar right side)
 * - collapseDetailsBelow?: string (tailwind breakpoint key, default '2xs' => details collapsed below that)
 * - defaultExpanded?: boolean (default true)
 * - titleClampCharsMobile?: number (truncate title text on very small screens, default 40)
 */
const DataCards = ({
  data = [],
  keyField = 'id',
  loading = false,
  emptyMessage = 'No records found',
  selected = new Set(),
  selectable = true,
  onToggleRow,
  onToggleAllPage,
  renderTitle,
  renderActions,
  renderDetails,
  toolbarRight,
  collapseDetailsBelow = '2xs',
  defaultExpanded = true,
  titleClampCharsMobile = 40,
}) => {
  const idsOnPage = useMemo(() => data.map((r) => r?.[keyField]), [data, keyField]);
  const isAllSelectedOnPage = useMemo(
    () => selectable && idsOnPage.length > 0 && idsOnPage.every((id) => selected.has(id)),
    [idsOnPage, selected, selectable]
  );
  const isIndeterminate = useMemo(
    () => selectable && selected.size > 0 && !isAllSelectedOnPage && idsOnPage.some((id) => selected.has(id)),
    [idsOnPage, selected, isAllSelectedOnPage, selectable]
  );
  const selectAllRef = useRef(null);
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = isIndeterminate;
  }, [isIndeterminate]);

  // Track row expansion state (only relevant if we collapse for very small screens)
  const [expanded, setExpanded] = useState(() => new Set())
  useEffect(() => {
    if (defaultExpanded) {
      // Prefill expanded for all existing rows
      setExpanded(new Set(idsOnPage))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleExpand = (key) => {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key); else next.add(key)
      return next
    })
  }

  // Responsive detail visibility: if breakpoint not reached and row not manually expanded
  // We'll use utility classes plus JS for accessibility.
  const belowClass = collapseDetailsBelow // e.g. '2xs'
  const forcedHiddenCls = belowClass ? `hidden ${belowClass}:block` : ''

  return (
    <div className="md:hidden">
      {/* Mobile select-all toolbar */}
      {data.length > 0 && selectable && (
        <div className="mb-2 flex flex-wrap gap-2 items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[12px] xs:text-sm shadow-sm dark:border-neutral-700 dark:bg-neutral-800">
          <label className="inline-flex items-center gap-2 text-neutral-800 dark:text-neutral-100">
            <input
              ref={selectAllRef}
              type="checkbox"
              checked={isAllSelectedOnPage}
              onChange={onToggleAllPage}
              aria-label="Select all on page"
              className="form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
            />
            <span>Select all on page</span>
          </label>
          {toolbarRight || null}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-8">
          <span className="inline-block h-5 w-5 mr-2 align-[-0.125em] animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-600 border-t-primary-500 dark:border-t-primary-400" aria-hidden="true" />
          <span>Loading...</span>
        </div>
      )}

      {!loading && data.length === 0 && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-6 text-center text-neutral-600 dark:text-neutral-300">{emptyMessage}</div>
      )}

      <div className="grid grid-cols-1 gap-2 2xs:gap-3 pb-20">
        {!loading && data.map((row) => {
          const key = row?.[keyField];
          const isExpanded = expanded.has(key)
          let renderedTitle = null
          if (renderTitle) {
            renderedTitle = renderTitle(row)
          } else {
            renderedTitle = <div className="font-semibold text-neutral-900 dark:text-neutral-100">{String(key)}</div>
          }
          // Basic truncation for plain string titles on narrow screens
          if (typeof renderedTitle === 'string') {
            const truncated = renderedTitle.length > titleClampCharsMobile ? renderedTitle.slice(0, titleClampCharsMobile) + '…' : renderedTitle
            renderedTitle = <div className="font-semibold text-neutral-900 dark:text-neutral-100">{truncated}</div>
          }
          return (
            <div key={key} className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-3 xs:p-4 shadow-sm transition-colors">
              <div className="flex items-start justify-between gap-2 xs:gap-3">
                <div className="flex items-start gap-2 xs:gap-3 min-w-0">
                  {selectable && (
                    <input
                      type="checkbox"
                      checked={selected.has(key)}
                      onChange={() => onToggleRow && onToggleRow(key)}
                      aria-label={`Select row ${key}`}
                      className="mt-1 form-checkbox h-5 w-5 rounded border-2 border-neutral-300 dark:border-neutral-500 text-primary-600 bg-white dark:bg-neutral-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 checked:bg-primary-600 checked:hover:bg-primary-500 transition-colors duration-150"
                    />
                  )}
                  <div className="min-w-0">
                    {renderedTitle}
                  </div>
                </div>
                <div className="flex gap-1 xs:gap-2 items-start">
                  {/* Details toggle (visible when collapse active) */}
                  {renderDetails && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(key)}
                      className={`inline-flex items-center rounded-md border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-600 px-2 py-1 text-[10px] xs:text-xs font-medium ${belowClass ? `${belowClass}:hidden` : ''}`}
                      aria-expanded={isExpanded}
                      aria-controls={`card-details-${key}`}
                    >
                      {isExpanded ? 'Hide' : 'Show'}
                    </button>
                  )}
                  <div className="flex gap-1 xs:gap-2">
                    {renderActions ? renderActions(row) : null}
                  </div>
                </div>
              </div>
              {renderDetails && (
                <div
                  id={`card-details-${key}`}
                  className={`mt-2 xs:mt-3 text-[11px] xs:text-sm ${!isExpanded ? forcedHiddenCls : 'block'}`}
                >
                  {renderDetails(row)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DataCards;
