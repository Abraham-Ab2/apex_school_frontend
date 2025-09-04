import React, { useState, useEffect } from 'react';
import MainLayout from '../layout/MainLayout';
import { useAuth } from '../../hooks/useAuth';

const AdministratorDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalSales: 0,
    systemHealth: 'Good'
  });

  useEffect(() => {
    // TODO: Fetch administrator statistics from API
    // This is placeholder data
    setStats({
      totalUsers: 45,
      activeUsers: 38,
      totalSales: 125000,
      systemHealth: 'Good'
    });
  }, []);

  return (
    <MainLayout 
      title="Administrator Dashboard" 
      subtitle={`Welcome back, ${user?.first_name || user?.username}`}
    >
      <div className="space-y-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-users text-blue-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Users</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalUsers}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-user-check text-green-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Active Users</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.activeUsers}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-dollar-sign text-green-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Sales</p>
                <p className="text-2xl font-semibold text-gray-900">${stats.totalSales.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-server text-blue-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">System Health</p>
                <p className="text-2xl font-semibold text-green-600">{stats.systemHealth}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Admin Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">System Management</h3>
            <div className="space-y-3">
              <button className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <i className="fas fa-users-cog text-blue-600 mr-3"></i>
                  <div>
                    <p className="font-medium">User Management</p>
                    <p className="text-sm text-gray-500">Manage user accounts and permissions</p>
                  </div>
                </div>
              </button>
              
              <button className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <i className="fas fa-shield-alt text-green-600 mr-3"></i>
                  <div>
                    <p className="font-medium">Security Settings</p>
                    <p className="text-sm text-gray-500">Configure system security</p>
                  </div>
                </div>
              </button>
              
              <button className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <i className="fas fa-database text-purple-600 mr-3"></i>
                  <div>
                    <p className="font-medium">Database Management</p>
                    <p className="text-sm text-gray-500">Backup and maintenance</p>
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">System Overview</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Server Status</span>
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-sm">Online</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Database Status</span>
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-sm">Connected</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Last Backup</span>
                <span className="text-gray-800">2 hours ago</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Active Sessions</span>
                <span className="text-gray-800">{stats.activeUsers}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent System Activity</h3>
          <div className="space-y-3">
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <i className="fas fa-user-plus text-blue-600 mr-3"></i>
              <div className="flex-1">
                <p className="text-sm font-medium">New user account created</p>
                <p className="text-xs text-gray-500">John Doe - 2 hours ago</p>
              </div>
            </div>
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <i className="fas fa-cog text-orange-600 mr-3"></i>
              <div className="flex-1">
                <p className="text-sm font-medium">System settings updated</p>
                <p className="text-xs text-gray-500">Security policy - 4 hours ago</p>
              </div>
            </div>
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <i className="fas fa-download text-green-600 mr-3"></i>
              <div className="flex-1">
                <p className="text-sm font-medium">Database backup completed</p>
                <p className="text-xs text-gray-500">Automatic backup - 6 hours ago</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default AdministratorDashboard;
