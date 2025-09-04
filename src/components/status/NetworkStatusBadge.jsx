import React from 'react';
import { usePWA } from '../../context/PWAContext.jsx';
import clsx from 'clsx';

/**
 * NetworkStatusBadge
 * Displays current network/sync status using PWA context helpers.
 * Statuses: offline | syncing | error | pending | online
 */
export default function NetworkStatusBadge({ className = '' }) {
  const pwa = usePWA();
  const status = pwa.getNetworkStatus();
  const message = pwa.getStatusMessage();
  const color = pwa.getStatusColor();
  if (status === 'online' && !pwa.pendingOperations) return null; // Hide when fully clean
  return (
    <span
      title={message || status}
      className={clsx('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap select-none', color, className)}
    >
      <span className={clsx('h-1.5 w-1.5 rounded-full',
        status === 'offline' && 'bg-orange-500 animate-pulse',
        status === 'syncing' && 'bg-secondary-500 animate-pulse',
        status === 'error' && 'bg-red-600 animate-pulse',
        status === 'pending' && 'bg-accent-500 animate-pulse',
        status === 'online' && 'bg-primary-500')}
      />
      {status === 'offline' && 'OFFLINE'}
      {status === 'syncing' && 'SYNCING'}
      {status === 'error' && 'SYNC FAILED'}
      {status === 'pending' && `${pwa.pendingOperations} PENDING`}
      {status === 'online' && 'SYNCED'}
    </span>
  );
}
