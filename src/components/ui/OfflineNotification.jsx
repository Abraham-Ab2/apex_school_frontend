import React, { useState, useEffect } from 'react';
import { usePWA } from '../../context/PWAContext';

const OfflineNotification = () => {
  const { isOnline } = usePWA();
  const [showModal, setShowModal] = useState(false);
  const [hasShownOfflineModal, setHasShownOfflineModal] = useState(false);

  useEffect(() => {
    // Show modal when going offline (only once per session)
    if (!isOnline && !hasShownOfflineModal) {
      setShowModal(true);
      setHasShownOfflineModal(true);
    }
    
    // Hide modal and reset the flag when coming back online
    if (isOnline) {
      setShowModal(false);
      setHasShownOfflineModal(false);
    }
  }, [isOnline, hasShownOfflineModal]);

  const handleClose = () => {
    setShowModal(false);
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  if (!showModal) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 2xs:p-3 xs:p-4 overflow-y-auto"
      onClick={handleBackdropClick}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-[92vw] xs:max-w-sm sm:max-w-md md:max-w-lg 2xl:max-w-xl max-h-[90vh] sm:max-h-[80vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="offline-modal-title"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 dark:border-gray-600">
          <div className="flex items-center">
            <div className="w-8 h-8 2xs:w-9 2xs:h-9 xs:w-10 xs:h-10 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mr-3">
              <svg className="w-5 h-5 xs:w-6 xs:h-6 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 id="offline-modal-title" className="text-base 2xs:text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">
              Connection Lost
            </h2>
          </div>
          
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors duration-200"
          >
            <svg className="w-5 h-5 xs:w-6 xs:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-6">
          <div className="text-center">
            {/* Offline Icon */}
            <div className="w-12 h-12 xs:w-14 xs:h-14 sm:w-16 sm:h-16 mx-auto mb-4 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-12.728 12.728m0-12.728l12.728 12.728M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            
            {/* Message */}
            <h3 className="text-lg xs:text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-2">
              You're Currently Offline
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm sm:text-base break-words">
              You've lost your internet connection. Don't worry - you can continue working. 
              Your changes will be saved locally and synchronized when you're back online.
            </p>
            
            {/* Features Available Offline */}
            <div className="text-left bg-gray-50 dark:bg-gray-700 rounded-lg p-3 sm:p-4 mb-6">
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3 text-center text-sm xs:text-base">
                Available Offline:
              </h4>
              <div className="space-y-2">
                <div className="flex items-center text-xs xs:text-sm text-gray-700 dark:text-gray-300">
                  <svg className="w-4 h-4 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Browse existing data
                </div>
                <div className="flex items-center text-xs xs:text-sm text-gray-700 dark:text-gray-300">
                  <svg className="w-4 h-4 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Create new entries
                </div>
                <div className="flex items-center text-xs xs:text-sm text-gray-700 dark:text-gray-300">
                  <svg className="w-4 h-4 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Auto-sync when reconnected
                </div>
              </div>
            </div>
            
            {/* Status Indicator */}
            <div className="flex items-center justify-center mb-6">
              <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
              <span className="text-xs xs:text-sm text-gray-600 dark:text-gray-400">
                Working offline - changes will be synced automatically
              </span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-3 sm:px-6 sm:py-4 bg-gray-50 dark:bg-gray-700 rounded-b-lg">
          <button
            onClick={handleClose}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-sm sm:text-base"
          >
            Got it, Continue Working
          </button>
        </div>
      </div>
    </div>
  );
};

export default OfflineNotification;
