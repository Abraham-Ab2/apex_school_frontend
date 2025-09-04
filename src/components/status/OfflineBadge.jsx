import React from 'react';
import clsx from 'clsx';

/**
 * OfflineBadge
 * Reusable pill/label to indicate an entity or the app is offline / pending sync.
 * Props:
 *  - text: label text (default: 'OFFLINE')
 *  - title: tooltip text
 *  - size: 'xs' | 'sm' (default 'xs')
 *  - variant: 'warning' | 'info' (default 'warning')
 *  - className: additional classes
 */
export default function OfflineBadge({ text = 'OFFLINE', title = 'Pending sync', size = 'xs', variant = 'warning', className = '' }) {
  const base = 'inline-flex items-center font-medium rounded border backdrop-blur-sm';
  const sizeCls = size === 'sm'
    ? 'text-[11px] px-2 py-0.5'
    : 'text-[10px] px-1.5 py-0.5';
  const variantCls = variant === 'info'
    ? 'bg-blue-500/15 text-blue-700 border-blue-400/40'
    : 'bg-amber-500/15 text-amber-700 border-amber-400/40';
  return (
    <span title={title} className={clsx(base, sizeCls, variantCls, className)}>
      <span className={clsx('h-1.5 w-1.5 rounded-full mr-1', variant === 'info' ? 'bg-blue-500' : 'bg-amber-500', 'animate-pulse')} />
      {text}
    </span>
  );
}
