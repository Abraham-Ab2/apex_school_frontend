import { useAuth } from '../hooks/useAuth';
import MainLayout from '../components/layout/MainLayout';

const Dashboard = () => {
  const { user } = useAuth();

  return (
    <MainLayout title="POS Dashboard" subtitle="Point of Sale Management">
      {/* Welcome Section */}
      <div className="max-w-7xl mx-auto px-2 sm:px-3 lg:px-4 py-4 sm:py-6 lg:py-8">
        <div className="mb-3 sm:mb-4">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="p-3 sm:p-4 lg:p-6">
              <div className="text-center">
                {/* Success Icon */}
                <div className="mx-auto h-12 w-12 sm:h-16 sm:w-16 flex items-center justify-center rounded-full bg-green-100 mb-3">
                  <svg className="h-6 w-6 sm:h-8 sm:w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                
                {/* Welcome Text */}
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-2">
                  Welcome to the POS Dashboard!
                </h2>
                <p className="text-gray-600 text-sm sm:text-base max-w-2xl mx-auto">
                  You have successfully logged in. The frontend and backend are now connected and ready for business operations.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* User Information Card */}
        {user && (
          <div className="mb-3 sm:mb-4">
            <div className="bg-white rounded-lg shadow-lg overflow-hidden">
              <div className="bg-blue-600 px-4 py-3">
                <h3 className="text-base sm:text-lg font-semibold text-white flex items-center">
                  <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  User Information
                </h3>
              </div>
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Username</label>
                    <p className="mt-1 text-sm text-gray-900">{user.username}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email</label>
                    <p className="mt-1 text-sm text-gray-900">{user.email || 'Not provided'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="p-4">
              <div className="flex items-center mb-3">
                <div className="bg-primary-100 p-2 rounded-lg">
                  <svg className="h-5 w-5 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
                <h3 className="ml-3 text-base font-semibold text-primary-900">Sales Management</h3>
              </div>
              <p className="text-primary-600 text-sm">Process transactions, manage inventory, and track sales performance.</p>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="p-4">
              <div className="flex items-center mb-3">
                <div className="bg-green-100 p-2 rounded-lg">
                  <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h3 className="ml-3 text-base font-semibold text-gray-900">Analytics & Reports</h3>
              </div>
              <p className="text-gray-600 text-sm">View detailed reports, analyze trends, and track business metrics.</p>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="p-4">
              <div className="flex items-center mb-3">
                <div className="bg-indigo-100 p-2 rounded-lg">
                  <svg className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h3 className="ml-3 text-base font-semibold text-gray-900">Settings & Configuration</h3>
              </div>
              <p className="text-gray-600 text-sm">Configure system settings, user permissions, and preferences.</p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-3">
          <div className="bg-primary-800 px-4 py-3">
            <h3 className="text-base sm:text-lg font-semibold text-white">Quick Actions</h3>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
              <button className="bg-primary-600 hover:bg-primary-700 text-white py-3 px-3 rounded-lg text-sm font-medium transition-colors duration-200 transform hover:scale-105 active:scale-95 min-h-[44px] touch-manipulation">
                New Sale
              </button>
              <button className="bg-secondary-600 hover:bg-secondary-700 text-white py-3 px-3 rounded-lg text-sm font-medium transition-colors duration-200 transform hover:scale-105 active:scale-95 min-h-[44px] touch-manipulation">
                Add Product
              </button>
              <button className="bg-accent-600 hover:bg-accent-700 text-white py-3 px-3 rounded-lg text-sm font-medium transition-colors duration-200 transform hover:scale-105 active:scale-95 min-h-[44px] touch-manipulation">
                View Reports
              </button>
              <button className="bg-neutral-600 hover:bg-neutral-700 text-white py-3 px-3 rounded-lg text-sm font-medium transition-colors duration-200 transform hover:scale-105 active:scale-95 min-h-[44px] touch-manipulation">
                Manage Users
              </button>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
