import React, { useState, useEffect } from 'react';
import MainLayout from '../layout/MainLayout';
import { useAuth } from '../../hooks/useAuth';

const DefaultDashboard = () => {
  const { user } = useAuth();
  const [systemInfo, setSystemInfo] = useState({
    currentTime: new Date(),
    storeStatus: 'Open',
    announcements: []
  });

  useEffect(() => {
    // Update time every minute
    const timer = setInterval(() => {
      setSystemInfo(prev => ({
        ...prev,
        currentTime: new Date()
      }));
    }, 60000);

    // TODO: Fetch announcements from API
    // This is placeholder data
    setSystemInfo(prev => ({
      ...prev,
      announcements: [
        {
          id: 1,
          title: 'System Maintenance',
          message: 'Scheduled maintenance tonight from 11 PM to 1 AM',
          type: 'info',
          date: '2024-01-15'
        },
        {
          id: 2,
          title: 'New Features Available',
          message: 'Check out the updated inventory management system',
          type: 'success',
          date: '2024-01-12'
        },
        {
          id: 3,
          title: 'Training Session',
          message: 'Monthly training session scheduled for next Friday',
          type: 'warning',
          date: '2024-01-10'
        }
      ]
    }));

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getAnnouncementIcon = (type) => {
    switch (type) {
      case 'success':
        return 'fas fa-check-circle text-primary-600';
      case 'warning':
        return 'fas fa-exclamation-triangle text-accent-600';
      case 'error':
        return 'fas fa-times-circle text-red-600';
      default:
        return 'fas fa-info-circle text-secondary-600';
    }
  };

  const getAnnouncementBorder = (type) => {
    switch (type) {
      case 'success':
        return 'border-l-4 border-primary-500 bg-primary-50';
      case 'warning':
        return 'border-l-4 border-accent-500 bg-accent-50';
      case 'error':
        return 'border-l-4 border-red-500 bg-red-50';
      default:
        return 'border-l-4 border-secondary-500 bg-secondary-50';
    }
  };

  return (
    <MainLayout 
      title="Dashboard" 
      subtitle={`Welcome, ${user?.first_name || user?.username}`}
    >
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-primary-600 to-secondary-600 rounded-lg shadow-lg p-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold mb-2">
                Welcome back, {user?.first_name || user?.username}!
              </h2>
              <p className="text-blue-100 text-lg">
                {formatDate(systemInfo.currentTime)}
              </p>
              {!user?.profile && (
                <p className="text-blue-200 text-sm mt-2">
                  <i className="fas fa-info-circle mr-1"></i>
                  Contact your administrator to set up your role and permissions
                </p>
              )}
            </div>
            <div className="text-right">
              <div className="text-4xl font-bold mb-1">
                {formatTime(systemInfo.currentTime)}
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-400 rounded-full mr-2"></div>
                <span className="text-blue-100">Store {systemInfo.storeStatus}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Access */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">Quick Access</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button className="p-4 border-2 border-neutral-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all text-center">
              <i className="fas fa-user text-primary-600 text-2xl mb-2"></i>
              <p className="font-medium text-primary-900">My Profile</p>
              <p className="text-sm text-primary-600">View and edit profile</p>
            </button>
            
            <button className="p-4 border-2 border-neutral-200 rounded-lg hover:border-secondary-500 hover:bg-secondary-50 transition-all text-center">
              <i className="fas fa-clock text-secondary-600 text-2xl mb-2"></i>
              <p className="font-medium text-primary-900">Time Tracking</p>
              <p className="text-sm text-primary-600">Clock in/out</p>
            </button>
            
            <button className="p-4 border-2 border-neutral-200 rounded-lg hover:border-accent-500 hover:bg-accent-50 transition-all text-center">
              <i className="fas fa-calendar text-accent-600 text-2xl mb-2"></i>
              <p className="font-medium text-primary-900">Schedule</p>
              <p className="text-sm text-primary-600">View work schedule</p>
            </button>
            
            <button className="p-4 border-2 border-neutral-200 rounded-lg hover:border-neutral-500 hover:bg-neutral-50 transition-all text-center">
              <i className="fas fa-question-circle text-neutral-600 text-2xl mb-2"></i>
              <p className="font-medium text-primary-900">Help & Support</p>
              <p className="text-sm text-primary-600">Get assistance</p>
            </button>
          </div>
        </div>

        {/* System Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-primary-900 mb-4">System Status</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <i className="fas fa-server text-green-600 mr-3"></i>
                  <span className="text-primary-700">Apex School</span>
                </div>
                <span className="px-2 py-1 bg-primary-100 text-primary-800 rounded-full text-sm">Online</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <i className="fas fa-database text-primary-600 mr-3"></i>
                  <span className="text-primary-700">Database</span>
                </div>
                <span className="px-2 py-1 bg-primary-100 text-primary-800 rounded-full text-sm">Connected</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <i className="fas fa-wifi text-primary-600 mr-3"></i>
                  <span className="text-primary-700">Network</span>
                </div>
                <span className="px-2 py-1 bg-primary-100 text-primary-800 rounded-full text-sm">Stable</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <i className="fas fa-print text-accent-600 mr-3"></i>
                  <span className="text-primary-700">Receipt Printer</span>
                </div>
                <span className="px-2 py-1 bg-accent-100 text-accent-800 rounded-full text-sm">Low Paper</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-primary-900 mb-4">My Information</h3>
            <div className="space-y-4">
              <div className="flex items-center">
                <i className="fas fa-user text-primary-600 mr-3"></i>
                <div>
                  <p className="text-sm text-primary-600">Name</p>
                  <p className="font-medium">{user?.first_name} {user?.last_name}</p>
                </div>
              </div>
              
              <div className="flex items-center">
                <i className="fas fa-envelope text-gray-600 mr-3"></i>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-medium">{user?.email || 'Not provided'}</p>
                </div>
              </div>
              
              <div className="flex items-center">
                <i className="fas fa-id-badge text-gray-600 mr-3"></i>
                <div>
                  <p className="text-sm text-gray-500">Username</p>
                  <p className="font-medium">{user?.username}</p>
                </div>
              </div>
              
              <div className="flex items-center">
                <i className="fas fa-calendar-alt text-gray-600 mr-3"></i>
                <div>
                  <p className="text-sm text-gray-500">Last Login</p>
                  <p className="font-medium">{user?.last_login ? new Date(user.last_login).toLocaleDateString() : 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Announcements */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Announcements</h3>
          <div className="space-y-4">
            {systemInfo.announcements.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No announcements at this time</p>
            ) : (
              systemInfo.announcements.map(announcement => (
                <div
                  key={announcement.id}
                  className={`p-4 rounded-lg ${getAnnouncementBorder(announcement.type)}`}
                >
                  <div className="flex items-start">
                    <i className={`${getAnnouncementIcon(announcement.type)} mr-3 mt-1`}></i>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">{announcement.title}</h4>
                      <p className="text-gray-700 mb-2">{announcement.message}</p>
                      <p className="text-sm text-gray-500">{new Date(announcement.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default DefaultDashboard;
