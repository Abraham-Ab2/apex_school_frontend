import React from 'react';
import AddUser from '../others/AddUser.jsx';

const AddUserModal = ({ isOpen, onClose, onSuccess }) => {
  if (!isOpen) return null;

  const handleSuccess = (createdProfile) => {
    if (onSuccess) {
      onSuccess(createdProfile);
    }
    onClose();
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-2 2xs:p-3 xs:p-4 overflow-y-auto"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label="Add New User Modal"
    >
      <div
        className="relative w-full max-w-[100%] xs:max-w-2xl md:max-w-3xl lg:max-w-4xl xl:max-w-5xl bg-white dark:bg-neutral-800 rounded-t-2xl sm:rounded-xl shadow-2xl ring-1 ring-black/5 dark:ring-white/10 max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Drag handle on very small screens */}
        <div className="sm:hidden h-5 flex items-center justify-center">
          <div className="mt-2 h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-600" />
        </div>
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-white/90 dark:bg-neutral-800/90 backdrop-blur border-b border-neutral-200 dark:border-neutral-700 px-3 2xs:px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3">
          <h2 className="flex-1 text-base 2xs:text-lg sm:text-xl font-semibold text-neutral-900 dark:text-neutral-100 truncate">
            Add New User
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-500 dark:text-neutral-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-neutral-800"
            aria-label="Close modal"
          >
            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {/* Content scroll area */}
        <div className="flex-1 overflow-y-auto px-3 2xs:px-4 sm:px-6 pb-4 sm:pb-6 pt-2 sm:pt-4 space-y-4">
          <AddUser
            onSuccess={handleSuccess}
            onCancel={onClose}
            isModal={true}
          />
        </div>
      </div>
    </div>
  )
};

export default AddUserModal;
