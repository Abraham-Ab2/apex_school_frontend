import React from 'react';
import { usePWA } from '../../context/PWAContext';

const PWAStatus = () => {
  const { 
    getStatusMessage, 
    getStatusColor, 
    getNetworkStatus,
    manualSync,
    pendingOperations
  } = usePWA();
  
  const status = getNetworkStatus();
  const message = getStatusMessage();
  const colorClass = getStatusColor();
  
  if (status === 'online' && pendingOperations === 0) {
    return null; // Don't show status when everything is synced
  }
  
  if (status === 'offline') {
    return null; // Don't show status when offline (handled by special notification component)
  }
  
  return (
    <div className={`fixed top-0 left-0 right-0 z-50 px-4 py-2 text-sm ${colorClass} border-b transition-all duration-300`}>
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center space-x-2">
          {/* Status icon */}
          <div className="flex-shrink-0">
            {status === 'offline' && (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            )}
            
            {status === 'syncing' && (
              <svg className="w-4 h-4 animate-spin" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
              </svg>
            )}
            
            {status === 'error' && (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            )}
            
            {status === 'pending' && (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
            )}
          </div>
          
          {/* Status message */}
          <span className="font-medium">{message}</span>
        </div>
        
        {/* Action button */}
        {(status === 'error' || status === 'pending') && (
          <button
            onClick={manualSync}
            className="flex items-center space-x-1 px-3 py-1 text-xs font-medium bg-white bg-opacity-20 rounded-md hover:bg-opacity-30 transition-colors"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
            </svg>
            <span>Retry</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default PWAStatus;
