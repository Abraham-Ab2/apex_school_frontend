import React from 'react';
import PermissionGuard from '../shared/PermissionGuard.jsx';
import MainLayout from '../layout/MainLayout.jsx';
import GenerateUserPage from '../../pages/GenerateUserPage.jsx';

const ProtectedGenerateUser = (props) => {
  return (
    <PermissionGuard 
      permission="add-user"
      fallback={
        <MainLayout title="Access Denied" subtitle="Insufficient permissions">
          <div className="max-w-md mx-auto mt-8">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
              <div className="text-yellow-600 mb-3">
                <svg className="w-12 h-12 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="text-yellow-800 font-semibold mb-2">Generate User Permission Required</h3>
              <p className="text-yellow-700 text-sm mb-3">
                You need the "Add User" permission to generate users and email credentials.
              </p>
              <p className="text-yellow-600 text-xs">
                Contact your administrator to request this permission.
              </p>
            </div>
          </div>
        </MainLayout>
      }
    >
      <GenerateUserPage {...props} />
    </PermissionGuard>
  );
};

export default ProtectedGenerateUser;
