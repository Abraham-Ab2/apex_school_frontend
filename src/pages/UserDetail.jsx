import React, { useState, useEffect } from 'react';
import { fixInsecureAssetUrl } from '../utils/url.js';
import { useParams, useNavigate } from 'react-router-dom';
import { accountsAPI } from '../api/accounts.js';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useDjangoPermissions } from '../hooks/useDjangoPermissions.js';

const UserDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasPermission } = useDjangoPermissions();
  
  // State management
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch user details on component mount
  useEffect(() => {
    const fetchUserDetail = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await accountsAPI.getProfile(id);
        setUser(response);
      } catch (err) {
        console.error('Error fetching user details:', err);
        setError('Failed to load user details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchUserDetail();
    }
  }, [id]);

  const retryFetchUser = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await accountsAPI.getProfile(id);
      setUser(response);
    } catch (err) {
      console.error('Error fetching user details:', err);
      setError('Failed to load user details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get user display name
  const getUserDisplayName = (userData) => {
    if (!userData || !userData.user) return 'Unknown User';
    
    const { first_name, last_name, username } = userData.user;
    
    if (first_name && last_name) {
      return `${first_name} ${last_name}`;
    } else if (first_name) {
      return first_name;
    } else if (last_name) {
      return last_name;
    } else if (username) {
      return username;
    } else {
      return 'Unknown User';
    }
  };

  // Helper function to format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  // Helper function to calculate age
  const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return 'N/A';
    try {
      const today = new Date();
      const birthDate = new Date(dateOfBirth);
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      
      return age >= 0 ? `${age} years` : 'N/A';
    } catch {
      return 'N/A';
    }
  };

  if (loading) {
    return (
      <MainLayout title="User Details" subtitle="Loading user information...">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <svg className="animate-spin h-8 w-8 text-primary-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-neutral-600 dark:text-neutral-400">Loading user details...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (error) {
    return (
      <MainLayout title="User Details" subtitle="Error loading user">
        <div className="max-w-4xl mx-auto px-2 sm:px-3 lg:px-4 py-4 sm:py-6 lg:py-8">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <div className="flex items-center">
              <div className="text-red-600 dark:text-red-400 mr-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-medium text-red-800 dark:text-red-200">Error Loading User</h3>
                <p className="text-red-700 dark:text-red-300 mt-1">{error}</p>
                <div className="mt-4 flex space-x-3">
                  <button
                    onClick={retryFetchUser}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={() => navigate('/users')}
                    className="px-4 py-2 bg-neutral-600 text-white rounded-lg hover:bg-neutral-700 transition-colors duration-200"
                  >
                    Back to Users
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!user) {
    return (
      <MainLayout title="User Details" subtitle="User not found">
        <div className="max-w-4xl mx-auto px-2 sm:px-3 lg:px-4 py-4 sm:py-6 lg:py-8">
          <div className="text-center">
            <div className="text-neutral-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-neutral-900 dark:text-white mb-2">User Not Found</h3>
            <p className="text-neutral-600 dark:text-neutral-400 mb-6">The user you're looking for doesn't exist or has been removed.</p>
            <button
              onClick={() => navigate('/users')}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors duration-200"
            >
              Back to Users
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout 
      title={`User Details - ${getUserDisplayName(user)}`} 
      subtitle="View comprehensive user information"
    >
      <div className="max-w-6xl mx-auto px-2 sm:px-3 lg:px-4 py-4 sm:py-6 lg:py-8">
        <div className="space-y-6">
          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/users')}
              className="flex items-center text-white dark:text-neutral-400 hover:text-accent-400 dark:hover:text-white transition-colors duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Users
            </button>
            
            {hasPermission('accounts.change_profile') && (
              <button
                onClick={() => navigate(`/users/edit/${user.id}`)}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors duration-200 flex items-center"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit User
              </button>
            )}
          </div>

          {/* User Profile Header */}
          <div className="bg-white dark:bg-neutral-800 rounded-lg shadow overflow-hidden">
            <div className="bg-gradient-to-r from-primary-500 to-secondary-500 h-32"></div>
            <div className="relative px-6 pb-6">
              <div className="flex flex-col sm:flex-row sm:items-end sm:space-x-6">
                <div className="-mt-16 relative">
                  <div className="h-32 w-32 bg-white rounded-full p-2 shadow-lg">
                    <div className="h-full w-full bg-neutral-300 rounded-full flex items-center justify-center overflow-hidden">
            {user.profile_pic ? (
                        <img
              src={fixInsecureAssetUrl(user.profile_pic)}
                          alt={getUserDisplayName(user)}
                          className="h-full w-full object-cover rounded-full"
                          onError={(e) => {
                            const initials = user.user?.first_name?.charAt(0) || user.user?.username?.charAt(0) || 'U';
                            e.target.outerHTML = `<span class="text-3xl font-bold text-neutral-700 flex items-center justify-center h-full w-full">${initials}</span>`;
                          }}
                        />
                      ) : (
                        <span className="text-3xl font-bold text-neutral-700">
                          {user.user?.first_name?.charAt(0) || user.user?.username?.charAt(0) || 'U'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 sm:mt-0 flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">
                        {getUserDisplayName(user)}
                      </h1>
                      <p className="text-lg text-neutral-600 dark:text-neutral-400">
                        @{user.user?.username || 'unknown'}
                      </p>
                      <div className="mt-2 flex items-center space-x-4">
                        <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                          user.status === 'active' 
                            ? 'bg-primary-100 text-primary-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {user.status || 'unknown'}
                        </span>
                        <span className="inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-secondary-100 text-secondary-800">
                          {user.role?.role || user.role_name || 'No Role'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* User Information Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Personal Information */}
            <div className="bg-white dark:bg-neutral-800 rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Personal Information
              </h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">First Name</label>
                    <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.user?.first_name || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Last Name</label>
                    <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.user?.last_name || 'N/A'}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Email</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.user?.email || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Date of Birth</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">
                    {formatDate(user.date_of_birth)} {user.date_of_birth && `(${calculateAge(user.date_of_birth)})`}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">NIN Number</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.nin_number || 'N/A'}</p>
                </div>
                {user.bio && (
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Bio</label>
                    <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.bio}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Contact Information */}
            <div className="bg-white dark:bg-neutral-800 rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                Contact Information
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Primary Phone</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.phone1 || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Secondary Phone</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.phone2 || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Address</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.address || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div className="bg-white dark:bg-neutral-800 rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Account Information
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Username</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.user?.username || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Role</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{user.role?.role || user.role_name || 'No Role'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Status</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white capitalize">{user.status || 'Unknown'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Date Joined</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{formatDate(user.user?.date_joined)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Last Updated</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{formatDate(user.updated_at)}</p>
                </div>
              </div>
            </div>

            {/* Created/Updated By Information */}
            <div className="bg-white dark:bg-neutral-800 rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Audit Information
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Created By</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">
                    {user.created_by ? 
                      `${user.created_by.first_name || ''} ${user.created_by.last_name || ''}`.trim() || user.created_by.username || 'Unknown' 
                      : 'System'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Created At</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{formatDate(user.created_at)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Last Updated By</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">
                    {user.updated_by ? 
                      `${user.updated_by.first_name || ''} ${user.updated_by.last_name || ''}`.trim() || user.updated_by.username || 'Unknown' 
                      : 'System'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">Last Updated At</label>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-white">{formatDate(user.updated_at)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default UserDetail;
