import React, { useState, useEffect } from 'react';
import MainLayout from '../layout/MainLayout';
import { useAuth } from '../../hooks/useAuth';

const DirectorDashboard = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    monthlyGrowth: 0,
    totalStores: 0,
    activeEmployees: 0
  });

  useEffect(() => {
    // TODO: Fetch director metrics from API
    // This is placeholder data
    setMetrics({
      totalRevenue: 450000,
      monthlyGrowth: 12.5,
      totalStores: 3,
      activeEmployees: 25
    });
  }, []);

  return (
    <MainLayout 
      title="Director Dashboard" 
      subtitle={`Strategic Overview - ${user?.first_name || user?.username}`}
    >
      <div className="space-y-6">
        {/* Key Performance Indicators */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow p-6 text-white">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-chart-line text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-blue-100">Total Revenue</p>
                <p className="text-2xl font-bold">${metrics.totalRevenue.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg shadow p-6 text-white">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-trending-up text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-green-100">Monthly Growth</p>
                <p className="text-2xl font-bold">+{metrics.monthlyGrowth}%</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg shadow p-6 text-white">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-store text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-purple-100">Total Stores</p>
                <p className="text-2xl font-bold">{metrics.totalStores}</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg shadow p-6 text-white">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-users text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-orange-100">Active Employees</p>
                <p className="text-2xl font-bold">{metrics.activeEmployees}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Strategic Management */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Strategic Management</h3>
            <div className="space-y-3">
              <button className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <i className="fas fa-chart-bar text-blue-600 mr-3"></i>
                  <div>
                    <p className="font-medium">Business Analytics</p>
                    <p className="text-sm text-gray-500">View comprehensive business reports</p>
                  </div>
                </div>
              </button>
              
              <button className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <i className="fas fa-bullseye text-green-600 mr-3"></i>
                  <div>
                    <p className="font-medium">Goal Management</p>
                    <p className="text-sm text-gray-500">Set and track business objectives</p>
                  </div>
                </div>
              </button>
              
              <button className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <i className="fas fa-users-cog text-purple-600 mr-3"></i>
                  <div>
                    <p className="font-medium">Team Management</p>
                    <p className="text-sm text-gray-500">Oversee department performance</p>
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Overview</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">This Month's Target</span>
                <span className="font-semibold text-gray-800">$500,000</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Current Progress</span>
                <span className="font-semibold text-green-600">90%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-green-600 h-2 rounded-full" style={{ width: '90%' }}></div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Best Performing Store</span>
                <span className="font-semibold text-gray-800">Downtown Branch</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Employee Satisfaction</span>
                <span className="font-semibold text-blue-600">8.5/10</span>
              </div>
            </div>
          </div>
        </div>

        {/* Business Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Business Insights</h3>
            <div className="space-y-3">
              <div className="flex items-start p-3 bg-green-50 rounded-lg">
                <i className="fas fa-arrow-up text-green-600 mr-3 mt-1"></i>
                <div>
                  <p className="text-sm font-medium text-green-800">Revenue Increase</p>
                  <p className="text-xs text-green-600">Sales up 15% compared to last month</p>
                </div>
              </div>
              <div className="flex items-start p-3 bg-blue-50 rounded-lg">
                <i className="fas fa-star text-blue-600 mr-3 mt-1"></i>
                <div>
                  <p className="text-sm font-medium text-blue-800">Customer Satisfaction</p>
                  <p className="text-xs text-blue-600">Average rating improved to 4.7/5</p>
                </div>
              </div>
              <div className="flex items-start p-3 bg-orange-50 rounded-lg">
                <i className="fas fa-clock text-orange-600 mr-3 mt-1"></i>
                <div>
                  <p className="text-sm font-medium text-orange-800">Operational Efficiency</p>
                  <p className="text-xs text-orange-600">Processing time reduced by 20%</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Strategic Actions</h3>
            <div className="space-y-3">
              <div className="flex items-center p-3 border border-gray-200 rounded-lg">
                <div className="flex-shrink-0 w-2 h-2 bg-red-500 rounded-full mr-3"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Q4 Planning Meeting</p>
                  <p className="text-xs text-gray-500">Tomorrow, 10:00 AM</p>
                </div>
              </div>
              <div className="flex items-center p-3 border border-gray-200 rounded-lg">
                <div className="flex-shrink-0 w-2 h-2 bg-yellow-500 rounded-full mr-3"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Board Review</p>
                  <p className="text-xs text-gray-500">Next Week</p>
                </div>
              </div>
              <div className="flex items-center p-3 border border-gray-200 rounded-lg">
                <div className="flex-shrink-0 w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium">New Store Opening</p>
                  <p className="text-xs text-gray-500">End of Month</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default DirectorDashboard;
