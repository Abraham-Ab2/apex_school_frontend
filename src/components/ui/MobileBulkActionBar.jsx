import React, { useLayoutEffect, useState } from 'react'

/**
 * Mobile-only floating bulk action bar.
 *
 * Props:
 * - visible: boolean — when false, renders null
 * - count: number — selected count to display
 * - selectProps?: {
 *     value: string,
 *     onChange: (e) => void,
 *     options: Array<{ value: string, label: string, disabled?: boolean }>,
 *     className?: string,
 *   }
 * - actions: Array<{
 *     key: string,
 *     label: string,
 *     onClick: () => void,
 *     variant?: 'secondary' | 'danger' | 'neutral',
 *     disabled?: boolean,
 *   }>
 */
const MobileBulkActionBar = ({ visible, count = 0, selectProps, actions = [], position = 'bottom', topOffset = 68 }) => {

  const variantClass = (variant) => {
    switch (variant) {
      case 'secondary':
        return 'bg-secondary-100 text-secondary-700 hover:bg-secondary-200'
      case 'danger':
        return 'bg-red-100 text-red-700 hover:bg-red-200'
      default:
        return 'bg-neutral-200 dark:bg-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-300 dark:hover:bg-neutral-500'
    }
  }

  const [measuredTop, setMeasuredTop] = useState(topOffset)
  useLayoutEffect(() => {
    if (position === 'top') {
      // Locate header element to position bar just below it
      const header = document.querySelector('header');
      if (header) {
        const rect = header.getBoundingClientRect();
        const offset = rect.height + 8; // 8px gap
        if (Math.abs(offset - measuredTop) > 2) setMeasuredTop(offset);
      }
    }
  }, [position, measuredTop])

  if (!visible) return null
  return (
  <div style={position === 'top' ? { top: measuredTop } : { bottom: 16 }} className={`fixed left-1/2 z-30 -translate-x-1/2 transform rounded-full border border-neutral-300 bg-white px-3 py-2 shadow-lg dark:border-neutral-600 dark:bg-neutral-800 md:hidden`}>
      <div className="flex items-center gap-2 text-sm">
        <span className="hidden xs:inline text-neutral-700 dark:text-neutral-200">{count} selected</span>
        {selectProps && (
          <select
            value={selectProps.value}
            onChange={selectProps.onChange}
            className={`max-w-[10rem] truncate form-select rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-900 shadow-sm outline-none ring-0 transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100 ${selectProps.className || ''}`}
          >
            {selectProps.options?.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={!!opt.disabled}>
                {opt.label}
              </option>
            ))}
          </select>
        )}
        {actions.map((a) => (
          <button
            key={a.key}
            onClick={a.onClick}
            disabled={a.disabled}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${variantClass(a.variant)}`}
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default MobileBulkActionBar
