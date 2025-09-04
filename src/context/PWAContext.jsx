/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useState } from 'react';
import { syncManager } from '../utils/syncManager.js';

const PWAContext = createContext();

export const usePWA = () => {
  const context = useContext(PWAContext);
  if (!context) {
    throw new Error('usePWA must be used within a PWAProvider');
  }
  return context;
};

export const PWAProvider = ({ children }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [pendingOperations, setPendingOperations] = useState(0);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  
  // Check if app is installed
  useEffect(() => {
    const checkInstallStatus = () => {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
      const isIOSStandalone = window.navigator.standalone === true;
      setIsInstalled(isStandalone || isIOSStandalone);
    };
    
    checkInstallStatus();
    window.matchMedia('(display-mode: standalone)').addEventListener('change', checkInstallStatus);
    
    return () => {
      window.matchMedia('(display-mode: standalone)').removeEventListener('change', checkInstallStatus);
    };
  }, []);
  
  // Listen for install prompt
  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      // If user dismissed recently (within 7 days), don't show again
      const dismissedAt = Number(localStorage.getItem('installPromptDismissed') || '0');
      const sevenDays = 7 * 24 * 60 * 60 * 1000;
      if (dismissedAt && Date.now() - dismissedAt < sevenDays) return;

      // Some browsers ignore preventDefault now, but keep for compatibility
      if (typeof e.preventDefault === 'function') {
        e.preventDefault();
      }
      // Store the event so it can be triggered later by our UI
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);
  
  // Listen for network changes
  useEffect(() => {
    const handleNetworkChange = (status) => {
      console.log('PWA Context: Network status changed to:', status);
      
      if (status === 'online') {
        setIsOnline(true);
        // Don't immediately set to 'syncing' - let the sync manager determine if sync is needed
        // Check if there are pending operations first
        setTimeout(async () => {
          try {
            const pending = await syncManager.getPendingOperations();
            if (pending.length > 0) {
              setSyncStatus('syncing');
            } else {
              setSyncStatus('synced');
            }
          } catch (error) {
            console.error('Failed to check pending operations:', error);
            setSyncStatus('synced'); // Fallback to synced state
          }
        }, 100); // Small delay to let sync manager process
      } else if (status === 'offline') {
        setIsOnline(false);
        setSyncStatus('offline');
      } else if (status === 'syncComplete') {
        setSyncStatus('synced');
        updatePendingCount();
      } else if (status === 'syncError') {
        setSyncStatus('error');
      }
    };
    
    // Listen to browser's online/offline events directly
    const handleBrowserOnline = () => {
      console.log('PWA Context: Browser online event detected');
      setIsOnline(true);
    };
    
    const handleBrowserOffline = () => {
      console.log('PWA Context: Browser offline event detected');
      setIsOnline(false);
    };
    
    // Periodic network status check (every 5 seconds)
    const checkNetworkStatus = () => {
      const browserOnline = navigator.onLine;
      if (isOnline !== browserOnline) {
        console.log('PWA Context: Network status mismatch detected in periodic check');
        console.log('PWA Context: PWA isOnline =', isOnline, 'navigator.onLine =', browserOnline);
        setIsOnline(browserOnline);
      }
    };
    
    // Add browser event listeners
    window.addEventListener('online', handleBrowserOnline);
    window.addEventListener('offline', handleBrowserOffline);
    
    // Listen to sync manager
    syncManager.onNetworkChange(handleNetworkChange);
    
    // Set up periodic check
    const networkCheckInterval = setInterval(checkNetworkStatus, 5000);
    
    // Initial status setup
    const initialStatus = syncManager.getSyncStatus();
    console.log('PWA Context: Initial status:', initialStatus);
    setIsOnline(initialStatus.isOnline);
    updatePendingCount();
    
    return () => {
      window.removeEventListener('online', handleBrowserOnline);
      window.removeEventListener('offline', handleBrowserOffline);
      clearInterval(networkCheckInterval);
      // Note: syncManager doesn't have removeCallback method
      // In a real app, you'd implement this
    };
  }, [isOnline]); // Add isOnline as dependency
  
  // Update pending operations count
  const updatePendingCount = async () => {
    try {
      const operations = await syncManager.getPendingOperations();
      setPendingOperations(operations.length);
    } catch (error) {
      console.error('Failed to get pending operations:', error);
    }
  };
  
  // Listen for service worker updates
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // New service worker has taken control
        window.location.reload();
      });
      
      // Listen for waiting service worker
      navigator.serviceWorker.ready.then((registration) => {
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setUpdateAvailable(true);
              }
            });
          }
        });
      });
    }
  }, []);
  
  // Install PWA
  const installPWA = async () => {
    if (!installPrompt) return false;

    try {
      // Newer Chrome shows the prompt on click without returning value here
      const maybePromise = installPrompt.prompt?.();
      // Prefer userChoice for cross-browser consistency
      const choice = installPrompt.userChoice
        ? await installPrompt.userChoice
        : (await maybePromise) || { outcome: 'dismissed' };

      if (choice?.outcome === 'accepted') {
        setIsInstalled(true);
        setInstallPrompt(null);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to install PWA:', error);
      return false;
    }
  };
  
  // Update app
  const updateApp = () => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((registration) => {
        if (registration.waiting) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      });
    }
  };
  
  // Manual sync
  const manualSync = async () => {
    setSyncStatus('syncing');
    try {
      await syncManager.syncAllPendingData();
      setSyncStatus('synced');
      updatePendingCount();
    } catch (error) {
      setSyncStatus('error');
      console.error('Manual sync failed:', error);
    }
  };
  
  // Network status helpers
  const getNetworkStatus = () => {
    if (!isOnline) return 'offline';
    if (syncStatus === 'syncing') return 'syncing';
    if (syncStatus === 'error') return 'error';
    if (pendingOperations > 0) return 'pending';
    return 'online';
  };
  
  const getStatusMessage = () => {
    const status = getNetworkStatus();
    switch (status) {
      case 'offline':
        return '';
      case 'syncing':
        return 'Syncing data...';
      case 'error':
        return 'Sync failed - will retry automatically';
      case 'pending':
        return `${pendingOperations} changes waiting to sync`;
      case 'online':
        return 'All changes synced';
      default:
        return '';
    }
  };
  
  const getStatusColor = () => {
    const status = getNetworkStatus();
    switch (status) {
      case 'offline':
        return 'text-orange-600 bg-orange-50';
      case 'syncing':
        return 'text-secondary-600 bg-secondary-50';
      case 'error':
        return 'text-red-600 bg-red-50';
      case 'pending':
        return 'text-accent-600 bg-accent-50';
      case 'online':
        return 'text-primary-600 bg-primary-50';
      default:
        return 'text-neutral-600 bg-neutral-50';
    }
  };
  
  const value = {
    // Installation
    isInstalled,
    canInstall: !!installPrompt,
    installPWA,
    
    // Updates
    updateAvailable,
    updateApp,
    
    // Network & Sync
    isOnline,
    syncStatus,
    pendingOperations,
    manualSync,
    
    // Status helpers
    getNetworkStatus,
    getStatusMessage,
    getStatusColor,
    
    // Sync manager access
    syncManager
  };
  
  return <PWAContext.Provider value={value}>{children}</PWAContext.Provider>;
};
