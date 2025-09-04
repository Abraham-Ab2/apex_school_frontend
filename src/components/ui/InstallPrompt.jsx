import React, { useState } from 'react';
import { usePWA } from '../../context/PWAContext';

const InstallPrompt = () => {
  const { canInstall, installPWA, isInstalled } = usePWA();
  const [isVisible, setIsVisible] = useState(true);
  const [isInstalling, setIsInstalling] = useState(false);
  
  // Don't show if already installed or can't install
  if (isInstalled || !canInstall || !isVisible) {
    return null;
  }
  
  const handleInstall = async () => {
    setIsInstalling(true);
    try {
      const success = await installPWA();
      if (success) {
        setIsVisible(false);
      }
    } catch (error) {
      console.error('Installation failed:', error);
    } finally {
      setIsInstalling(false);
    }
  };
  
  const handleDismiss = () => {
    setIsVisible(false);
    // Store dismissal to avoid showing again for a while
    localStorage.setItem('installPromptDismissed', Date.now().toString());
  };
  
  const base = import.meta.env.BASE_URL || '/';
  const logo192 = `${base}logo-192.png`;
  const logo512 = `${base}logo-512.png`;

  return (
    <div
      className="fixed bottom-3 2xs:bottom-3 xs:bottom-4 sm:bottom-5 md:bottom-6 left-3 right-3 xs:left-4 xs:right-4 md:left-auto md:right-6 z-50"
      aria-live="polite"
    >
      <div className="pointer-events-auto w-full md:max-w-sm 2xl:max-w-md bg-white dark:bg-neutral-900 rounded-xl shadow-xl border border-neutral-200 dark:border-neutral-800 p-3 xs:p-4 md:p-5">
        <div className="flex items-start gap-3">
          {/* App icon */}
          <div className="flex-shrink-0">
            <img
              src={logo192}
              srcSet={`${logo192} 192w, ${logo512} 512w`}
              sizes="48px"
              alt="Apex School System logo"
              className="w-12 h-12 rounded-lg object-contain bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-1"
            />
          </div>
          
          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 className="text-[13px] xs:text-sm font-semibold font-brand tracking-tight text-neutral-900 dark:text-neutral-50">
              Install Apex School System
            </h3>
            <p className="text-xs xs:text-sm text-neutral-600 dark:text-neutral-300 mt-1">
              Install our app for faster access and offline functionality!
            </p>
            
            {/* Benefits */}
            <div className="mt-2 space-y-1">
              <div className="flex items-center text-[11px] xs:text-xs text-neutral-500 dark:text-neutral-400">
                <svg className="w-3 h-3 mr-1 text-primary-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Works offline
              </div>
              <div className="flex items-center text-[11px] xs:text-xs text-neutral-500 dark:text-neutral-400">
                <svg className="w-3 h-3 mr-1 text-primary-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Faster loading
              </div>
              <div className="flex items-center text-[11px] xs:text-xs text-neutral-500 dark:text-neutral-400">
                <svg className="w-3 h-3 mr-1 text-primary-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                No browser needed
              </div>
            </div>
            
            {/* Actions */}
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleInstall}
                disabled={isInstalling}
                className="flex-1 bg-gradient-to-r from-primary-600 to-accent-400 hover:from-primary-700 hover:to-accent-500 active:from-primary-700 active:to-accent-600 text-white text-xs xs:text-sm font-semibold py-2.5 px-3 rounded-md shadow-sm disabled:opacity-60 disabled:cursor-not-allowed transition-[colors,background-position] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-900"
              >
                {isInstalling ? (
                  <div className="flex items-center justify-center">
                    <svg className="w-4 h-4 mr-2 animate-spin" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                      <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                    </svg>
                    Installing...
                  </div>
                ) : (
                  'Install'
                )}
              </button>
              
              <button
                onClick={handleDismiss}
                className="px-3 py-2.5 text-xs xs:text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white border border-neutral-200 dark:border-neutral-700 rounded-md bg-white/50 dark:bg-neutral-900/50 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-900"
              >
                Later
              </button>
            </div>
          </div>
          
          {/* Close button */}
            <button
              onClick={handleDismiss}
              className="flex-shrink-0 bg-primary-500 hover:bg-white text-white hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 transition-colors rounded-md p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-900"
              aria-label="Dismiss install prompt"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
        </div>
      </div>
    </div>
  );
};

export default InstallPrompt;
