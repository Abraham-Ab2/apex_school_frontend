import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 sm:h-20 sm:w-20 flex items-center justify-center rounded-full bg-white shadow-lg mb-4">
            <svg className="animate-spin h-8 w-8 sm:h-10 sm:w-10 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 714 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">Authenticating</h2>
          <p className="text-sm sm:text-base text-gray-600">Verifying your credentials...</p>
        </div>
      </div>
    );
  }
  // If authenticated but flagged to change password, force redirect
  if (isAuthenticated) {
    const onChangePassword = location.pathname.startsWith('/change-password');
    if (user?.profile?.must_change_password && !onChangePassword) {
      return <Navigate to="/change-password" replace />;
    }
    return children;
  }

  return <Navigate to="/" replace />;
};

export default ProtectedRoute;
