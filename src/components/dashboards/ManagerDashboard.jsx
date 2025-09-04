import React, { useState, useEffect } from 'react';
import MainLayout from '../layout/MainLayout';
import { useAuth } from '../../hooks/useAuth';

const ManagerDashboard = () => {
  const { user } = useAuth();
  const [dailyStats, setDailyStats] = useState({
    todaySales: 0,
    transactionCount: 0,
    averageTransaction: 0,
    staffOnDuty: 0
  });

  useEffect(() => {
    // TODO: Fetch manager statistics from API
    // This is placeholder data
    setDailyStats({
      todaySales: 8500,
      transactionCount: 145,
      averageTransaction: 58.62,
      staffOnDuty: 8
    });
  }, []);

  return (
    <MainLayout 
      title="Manager Dashboard" 
      subtitle={`Store Operations - ${user?.first_name || user?.username}`}
    >
      <div className="space-y-6">
        {/* Today's Performance */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-cash-register text-blue-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Today's Sales</p>
                <p className="text-2xl font-semibold text-gray-900">${dailyStats.todaySales.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-receipt text-green-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Transactions</p>
                <p className="text-2xl font-semibold text-gray-900">{dailyStats.transactionCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-calculator text-purple-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Avg. Transaction</p>
                <p className="text-2xl font-semibold text-gray-900">${dailyStats.averageTransaction.toFixed(2)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-orange-500">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-users text-orange-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Staff on Duty</p>
                <p className="text-2xl font-semibold text-gray-900">{dailyStats.staffOnDuty}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Management Tools */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Store Management</h3>
            <div className="space-y-3">
              <button className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <i className="fas fa-box text-blue-600 mr-3"></i>
                  <div>
                    <p className="font-medium">Inventory Management</p>
                    <p className="text-sm text-gray-500">Track stock levels and reorder items</p>
                  </div>
                </div>
              </button>
              
              <button className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <i className="fas fa-user-tie text-green-600 mr-3"></i>
                  <div>
                    <p className="font-medium">Staff Schedule</p>
                    <p className="text-sm text-gray-500">Manage employee shifts and attendance</p>
                  </div>
                </div>
              </button>
              
              <button className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <i className="fas fa-chart-pie text-purple-600 mr-3"></i>
                  <div>
                    <p className="font-medium">Sales Reports</p>
                    <p className="text-sm text-gray-500">View detailed sales analytics</p>
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Store Status</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Store Status</span>
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-sm">Open</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Store Systems</span>
                <span className="text-gray-800">4/4 Online</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Low Stock Items</span>
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">3 Items</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Daily Target</span>
                <span className="text-gray-800">$10,000</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Target Progress</span>
                <span className="font-semibold text-green-600">85%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-green-600 h-2 rounded-full" style={{ width: '85%' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Staff Performance and Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Staff Performance Today</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3">
                    JS
                  </div>
                  <div>
                    <p className="font-medium">John Smith</p>
                    <p className="text-sm text-gray-500">Cashier</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-green-600">$1,250</p>
                  <p className="text-xs text-gray-500">32 transactions</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3">
                    MD
                  </div>
                  <div>
                    <p className="font-medium">Mary Davis</p>
                    <p className="text-sm text-gray-500">Cashier</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-green-600">$980</p>
                  <p className="text-xs text-gray-500">28 transactions</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3">
                    RJ
                  </div>
                  <div>
                    <p className="font-medium">Robert Johnson</p>
                    <p className="text-sm text-gray-500">Sales Associate</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-green-600">$750</p>
                  <p className="text-xs text-gray-500">18 transactions</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Priority Tasks</h3>
            <div className="space-y-3">
              <div className="flex items-center p-3 border border-red-200 bg-red-50 rounded-lg">
                <div className="flex-shrink-0 w-2 h-2 bg-red-500 rounded-full mr-3"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-800">Restock Electronics Section</p>
                  <p className="text-xs text-red-600">3 items below minimum threshold</p>
                </div>
                <i className="fas fa-exclamation-triangle text-red-500"></i>
              </div>
              
              <div className="flex items-center p-3 border border-yellow-200 bg-yellow-50 rounded-lg">
                <div className="flex-shrink-0 w-2 h-2 bg-yellow-500 rounded-full mr-3"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-yellow-800">Schedule Staff Meeting</p>
                  <p className="text-xs text-yellow-600">Weekly team meeting due</p>
                </div>
                <i className="fas fa-clock text-yellow-500"></i>
              </div>
              
              <div className="flex items-center p-3 border border-blue-200 bg-blue-50 rounded-lg">
                <div className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-blue-800">Review Sales Reports</p>
                  <p className="text-xs text-blue-600">Weekly performance analysis</p>
                </div>
                <i className="fas fa-chart-bar text-blue-500"></i>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default ManagerDashboard;
