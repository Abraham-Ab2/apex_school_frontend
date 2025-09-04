import React from 'react'

/**
 * Reusable pagination block (desktop+mobile friendly) mirroring existing styles.
 *
 * Props:
 * - page: number
 * - totalPages: number
 * - pageSize: number
 * - pageSizeOptions?: number[]
 * - itemCountOnPage: number (current page item count)
 * - totalCount: number (overall items count)
 * - onPageChange: (newPage: number) => void
 * - onPageSizeChange: (newSize: number) => void
 * - className?: string
 * - compact?: boolean // renders a condensed UI
 */
const Pagination = ({
  page,
  totalPages,
  pageSize,
  pageSizeOptions = [10, 20, 50, 100, 200],
  itemCountOnPage,
  totalCount,
  onPageChange,
  onPageSizeChange,
  className = '',
}) => {
  const handleSizeChange = (e) => {
    const val = parseInt(e.target.value, 10)
    onPageSizeChange && onPageSizeChange(Number.isNaN(val) ? pageSize : val)
  }

  const handlePageInputChange = (e) => {
    const val = parseInt(e.target.value, 10)
    if (!Number.isNaN(val) && val >= 1) onPageChange && onPageChange(val)
  }

  const clampOnBlur = () => {
    const maxPage = Math.max(1, totalPages)
    if (page > maxPage) onPageChange && onPageChange(maxPage)
  }

  // Themed styles
  const wrapperCls = 'mt-6 w-full flex flex-col items-center justify-center sm:flex-row sm:items-center sm:justify-between gap-4 bg-white/95 dark:bg-neutral-800/90 backdrop-blur rounded-lg border border-neutral-200 dark:border-neutral-700 shadow-sm ring-1 ring-primary-100/60 dark:ring-neutral-700 px-4 py-4';
  const textCls = 'text-sm font-medium text-neutral-700 dark:text-neutral-300';
  const fieldBase = 'text-sm rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800';
  const selectCls = `${fieldBase} px-3 py-2 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 text-neutral-800 dark:text-neutral-100 hover:border-primary-400 dark:hover:border-primary-500 focus:border-primary-500 dark:focus:border-primary-500`;
  const inputCls = `${fieldBase} w-20 px-3 py-2 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 text-neutral-800 dark:text-neutral-100 hover:border-primary-400 dark:hover:border-primary-500 focus:border-primary-500 dark:focus:border-primary-500`;
  const btnBase = 'inline-flex items-center justify-center gap-1 rounded-md text-xs font-medium px-3 py-2 border transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed';
  const btnCls = `${btnBase} bg-primary-50 text-primary-700 hover:bg-primary-100 active:bg-primary-200 dark:bg-neutral-700 dark:text-primary-300 dark:hover:bg-neutral-600 border-primary-200 dark:border-neutral-600 disabled:hover:bg-primary-50 disabled:active:bg-primary-50 dark:disabled:hover:bg-neutral-700`;

  return (
    <div className={`${wrapperCls} ${className}`}>
      {/* Top (mobile) / Left (desktop): size + counts */}
  <div className="flex flex-wrap items-center justify-center gap-2 text-center">
        <span className="whitespace-nowrap text-neutral-600 dark:text-neutral-300 text-sm font-medium">Rows per page:</span>
        <label className="sr-only" htmlFor="pagination-page-size">Rows per page</label>
        <select
          id="pagination-page-size"
          value={pageSize}
          onChange={handleSizeChange}
          className={selectCls}
          aria-label="Rows per page"
        >
          {pageSizeOptions.map((sz) => (
            <option key={sz} value={sz}>{sz}</option>
          ))}
        </select>
  <span className="ml-2 whitespace-nowrap text-neutral-600 dark:text-neutral-300 text-sm">{itemCountOnPage} of {totalCount}</span>
        {/* Show full pages count only on sm+ to keep mobile compact */}
  <span className="ml-4 hidden sm:inline-block whitespace-nowrap text-neutral-500 dark:text-neutral-400 text-xs tracking-wide">Pages: {totalPages}</span>
      </div>

      {/* Bottom (mobile) / Right (desktop): navigation */}
  <div className="flex items-center justify-center gap-2">
        {/* First/Last hidden on mobile for cleaner compact UI */}
        <button
          onClick={() => onPageChange && onPageChange(1)}
          disabled={page === 1}
          aria-label="First page"
          className={`${btnCls} hidden sm:inline-flex`}
        >
          &laquo;
        </button>
        <button
          onClick={() => onPageChange && onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          aria-label="Previous page"
          className={btnCls}
        >
          Prev
        </button>
  <span className={textCls}>Page</span>
        <input
          type="number"
          min={1}
          value={page}
          onChange={handlePageInputChange}
          onBlur={clampOnBlur}
          aria-label="Current page"
          className={inputCls}
        />
  <span className={textCls}>/ {Math.max(1, totalPages)}</span>
        <button
          onClick={() => onPageChange && onPageChange(page < totalPages ? page + 1 : page)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className={btnCls}
        >
          Next
        </button>
        <button
          onClick={() => onPageChange && onPageChange(totalPages)}
          disabled={page >= totalPages}
          aria-label="Last page"
          className={`${btnCls} hidden sm:inline-flex`}
        >
          &raquo;
        </button>
      </div>
    </div>
  )
}

export default Pagination
