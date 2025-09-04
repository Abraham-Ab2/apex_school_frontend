import React from 'react';

const SuspendedUserModal = ({ isOpen, onClose, message }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}></div>
      
      {/* Modal */}
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-700 overflow-hidden">
          {/* Header */}
          <div className="bg-red-50 dark:bg-red-900/20 px-6 py-4 border-b border-red-200 dark:border-red-800">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg 
                  className="w-8 h-8 text-red-600 dark:text-red-400" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" 
                  />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-semibold text-red-900 dark:text-red-200">
                  Account Suspended
                </h3>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-6">
            <div className="text-center">
              <p className="text-neutral-600 dark:text-neutral-300 text-sm leading-relaxed mb-6">
                {message || 'Your account has been suspended. Please contact the administrator for assistance.'}
              </p>
              
              <div className="bg-neutral-50 dark:bg-neutral-700 rounded-lg p-4 mb-6">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  <strong>Next Steps:</strong>
                </p>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1">
                  Contact your system administrator to resolve this issue and restore access to your account.
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-neutral-50 dark:bg-neutral-700 px-6 py-4 flex justify-center">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 text-white font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-800"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuspendedUserModal;
