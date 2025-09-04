import React, { useState, useEffect } from 'react';
import MainLayout from '../layout/MainLayout';
import { useAuth } from '../../hooks/useAuth';

const SellerDashboard = () => {
  const { user } = useAuth();
  const [salesData, setSalesData] = useState({
    dailySales: 0,
    dailyTransactions: 0,
    commission: 0,
    rank: ''
  });
  
  const [activeCart, setActiveCart] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);

  useEffect(() => {
    // TODO: Fetch seller statistics from API
    // This is placeholder data
    setSalesData({
      dailySales: 1250,
      dailyTransactions: 32,
      commission: 62.50,
      rank: '3rd'
    });

    setRecentTransactions([
      { id: 'TXN001', amount: 45.99, time: '14:32', customer: 'John Doe', items: 3 },
      { id: 'TXN002', amount: 129.50, time: '14:28', customer: 'Jane Smith', items: 5 },
      { id: 'TXN003', amount: 75.25, time: '14:15', customer: 'Mike Johnson', items: 2 },
      { id: 'TXN004', amount: 200.00, time: '14:05', customer: 'Sarah Wilson', items: 8 }
    ]);
  }, []);

  const quickAddItems = [
    { id: 1, name: 'Coffee', price: 4.99, category: 'Beverages' },
    { id: 2, name: 'Sandwich', price: 8.99, category: 'Food' },
    { id: 3, name: 'Water Bottle', price: 1.99, category: 'Beverages' },
    { id: 4, name: 'Chips', price: 3.49, category: 'Snacks' }
  ];

  const addToCart = (item) => {
    setActiveCart(prev => {
      const existingItem = prev.find(cartItem => cartItem.id === item.id);
      if (existingItem) {
        return prev.map(cartItem =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const getTotalAmount = () => {
    return activeCart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  return (
    <MainLayout 
      title="Seller Dashboard" 
      subtitle={`Point of Sale - ${user?.first_name || user?.username}`}
    >
      <div className="space-y-6">
        {/* Daily Performance Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-dollar-sign text-green-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Daily Sales</p>
                <p className="text-2xl font-semibold text-gray-900">${salesData.dailySales.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-shopping-cart text-blue-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Transactions</p>
                <p className="text-2xl font-semibold text-gray-900">{salesData.dailyTransactions}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-percentage text-purple-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Commission</p>
                <p className="text-2xl font-semibold text-gray-900">${salesData.commission}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-orange-500">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="fas fa-trophy text-orange-600 text-2xl"></i>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Daily Rank</p>
                <p className="text-2xl font-semibold text-gray-900">{salesData.rank}</p>
              </div>
            </div>
          </div>
        </div>

        {/* POS Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Sale Items</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {quickAddItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="p-4 border-2 border-neutral-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all text-center"
                >
                  <div className="text-lg font-semibold text-primary-900">{item.name}</div>
                  <div className="text-sm text-primary-600">{item.category}</div>
                  <div className="text-lg font-bold text-primary-600">${item.price}</div>
                </button>
              ))}
            </div>
            
            <div className="mt-6 flex gap-4">
              <button className="flex-1 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors">
                <i className="fas fa-search mr-2"></i>
                Search Products
              </button>
              <button className="flex-1 bg-secondary-600 text-white px-4 py-2 rounded-lg hover:bg-secondary-700 transition-colors">
                <i className="fas fa-barcode mr-2"></i>
                Scan Barcode
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Cart</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {activeCart.length === 0 ? (
                <p className="text-gray-500 text-center py-4">Cart is empty</p>
              ) : (
                activeCart.map(item => (
                  <div key={item.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-semibold">${(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                ))
              )}
            </div>
            
            {activeCart.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="text-xl font-bold text-green-600">${getTotalAmount().toFixed(2)}</span>
                </div>
                <button className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors">
                  <i className="fas fa-credit-card mr-2"></i>
                  Process Payment
                </button>
                <button 
                  onClick={() => setActiveCart([])}
                  className="w-full mt-2 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition-colors"
                >
                  <i className="fas fa-times mr-2"></i>
                  Clear Cart
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Transactions</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Transaction ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Items
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentTransactions.map(transaction => (
                  <tr key={transaction.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {transaction.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {transaction.customer}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {transaction.items} items
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">
                      ${transaction.amount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {transaction.time}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <button className="text-blue-600 hover:text-blue-900 mr-3">
                        <i className="fas fa-eye"></i>
                      </button>
                      <button className="text-green-600 hover:text-green-900">
                        <i className="fas fa-print"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default SellerDashboard;
