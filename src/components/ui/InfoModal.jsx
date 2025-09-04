import React from 'react';

// Simple informational modal (no irreversible warning tail)
const InfoModal = ({ isOpen, title = 'Notice', message, onClose, listItems = [] }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60" onClick={onClose} />
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
        <div className="inline-block align-bottom bg-white dark:bg-neutral-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg w-full">
          <div className="px-5 pt-5 pb-4 sm:p-6">
            <div className="sm:flex sm:items-start gap-4">
              <div className="mx-auto sm:mx-0 flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/30">
                <svg className="h-6 w-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 3C7.03 3 3 7.03 3 12s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9z" />
                </svg>
              </div>
              <div className="mt-3 sm:mt-0 sm:text-left flex-1 min-w-0">
                <h3 className="text-lg leading-6 font-semibold text-neutral-900 dark:text-neutral-100">{title}</h3>
                <div className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 space-y-3">
                  {message && <p>{message}</p>}
                  {listItems.length > 0 && (
                    <div className="max-h-40 overflow-auto border border-neutral-200 dark:border-neutral-700 rounded-md bg-neutral-50 dark:bg-neutral-900/40 p-2 text-xs">
                      <ul className="space-y-1 list-disc pl-4">
                        {listItems.slice(0, 25).map((name,i)=>(<li key={i}>{name}</li>))}
                        {listItems.length > 25 && <li>...and {listItems.length - 25} more</li>}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="bg-neutral-50 dark:bg-neutral-800 px-5 py-3 flex justify-end">
            <button
              onClick={onClose}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-primary-600 hover:bg-primary-500 active:bg-primary-700 text-white text-sm font-medium shadow focus:outline-none focus:ring-2 focus:ring-primary-400/70"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InfoModal;
