import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import SuccessModal from '../components/ui/SuccessModal.jsx';
import AddUser from '../components/others/AddUser.jsx';
import { accountsAPI } from '../api/accounts.js';

const GenerateUserPage = () => {
  const navigate = useNavigate();
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdUser, setCreatedUser] = useState(null);
  const [pageLoading, setPageLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Generating user...');

  const getUserDisplayName = (user) => {
    if (!user) return 'User';
    const u = user.user ? user.user : user;
    const first = u.first_name?.trim();
    const last = u.last_name?.trim();
    if (first && last) return `${first} ${last}`;
    if (first) return first;
    if (last) return last;
    return u.username || 'User';
  };

  const handleSuccess = async (newProfile) => {
    // Show spinner while sending credentials
    setLoadingMessage('Sending credentials...');
    setPageLoading(true);
    try {
      await accountsAPI.sendGeneratedCredentials(newProfile?.id);
    } catch (err) {
      console.error('Failed to send generated credentials email:', err);
    } finally {
      setPageLoading(false);
    }
    setCreatedUser(newProfile);
    setShowSuccessModal(true);
  };

  const handleCancel = () => navigate('/users');
  const handleModalClose = () => { setShowSuccessModal(false); navigate('/users'); };

  return (
    <MainLayout title="Generate User" subtitle="Create a user and email their credentials">
      <div className="max-w-4xl mx-auto px-2 sm:px-3 lg:px-4 py-4 sm:py-6 lg:py-8">
        <AddUser
          onSuccess={handleSuccess}
          onCancel={handleCancel}
          isModal={false}
          mode="generate"
          onLoadingChange={(isLoading) => {
            setLoadingMessage('Generating user...');
            setPageLoading(isLoading);
          }}
        />
      </div>
      {pageLoading && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-neutral-900/40">
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-neutral-800 text-white shadow-xl ring-1 ring-black/10">
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0c-4.418 0-8 3.582-8 8h0z"></path>
            </svg>
            <span className="text-sm font-medium">{loadingMessage}</span>
          </div>
        </div>
      )}
      {createdUser && (
        <SuccessModal
          isOpen={showSuccessModal}
          message={`${getUserDisplayName(createdUser)} has been generated successfully! Credentials emailed.`}
          onClose={handleModalClose}
          duration={5000}
          title="User Generated"
          type="success"
        />
      )}
    </MainLayout>
  );
};

export default GenerateUserPage;
