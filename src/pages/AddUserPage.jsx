import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AddUser from '../components/others/AddUser.jsx';
import MainLayout from '../components/layout/MainLayout.jsx';
import SuccessModal from '../components/ui/SuccessModal.jsx';

const AddUserPage = () => {
  const navigate = useNavigate();
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdUser, setCreatedUser] = useState(null);

  // Helper function to get user display name (safe & quiet)
  const getUserDisplayName = (user) => {
    if (!user) return 'User';
    // User may be nested under user.user
    const u = user.user ? user.user : user;
    const first = u.first_name?.trim();
    const last = u.last_name?.trim();
    if (first && last) return `${first} ${last}`;
    if (first) return first;
    if (last) return last;
    return u.username || 'User';
  };

  const handleSuccess = (newUser) => {
    // Debug: Log the received user data
    console.log('handleSuccess called with newUser:', newUser);
    console.log('newUser structure:', JSON.stringify(newUser, null, 2));
    
    // Store the created user and show success modal
    setCreatedUser(newUser);
    setShowSuccessModal(true);
  };

  const handleModalClose = () => {
    setShowSuccessModal(false);
    // Navigate to user management page after modal closes
    navigate('/users');
  };

  const handleCancel = () => {
    // Redirect back to user management page
    navigate('/users');
  };

  return (
    <MainLayout title="Add New User" subtitle="Create a new user account">
      <div className="w-full mx-auto max-w-5xl ">
        {/* Page heading (visible if MainLayout subtitle not shown in header) */}
    <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
      <h1 className="text-lg 2xs:text-xl sm:text-2xl font-semibold tracking-tight text-primary-700 dark:text-primary-300 leading-tight">Add New User</h1>
      <p className="mt-0.5 text-[11px] 2xs:text-xs sm:text-sm text-primary-600/80 dark:text-primary-300/70">Fill in the details below to create a user account.</p>
          </div>
          <button
            onClick={handleCancel}
      className="self-start sm:self-auto inline-flex items-center gap-1 rounded-md border border-primary-300/70 dark:border-primary-700/70 bg-white dark:bg-primary-900/30 px-3 py-1.5 text-[11px] 2xs:text-xs sm:text-sm font-medium text-primary-700 dark:text-primary-200 hover:bg-primary-50 dark:hover:bg-primary-800/50 focus:outline-none focus:ring-2 focus:ring-accent-400/60 focus:ring-offset-1 dark:focus:ring-offset-primary-950 transition-colors"
          >
            Cancel
          </button>
        </div>
    <div className="rounded-xl border border-primary-100 dark:border-primary-800/50 bg-white/95 dark:bg-primary-900/30 shadow-sm p-3 2xs:p-4 sm:p-5 md:p-6 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:supports-[backdrop-filter]:bg-primary-900/40">
          <AddUser
            onSuccess={handleSuccess}
            onCancel={handleCancel}
            isModal={false}
          />
        </div>
      </div>
      
      {/* Success Modal */}
      {createdUser && (
        <SuccessModal
          isOpen={showSuccessModal}
          message={`${getUserDisplayName(createdUser)} has been created successfully!`}
          onClose={handleModalClose}
          duration={5000}
          title="User Created"
          type="success"
        />
      )}
    </MainLayout>
  );
};

export default AddUserPage;
