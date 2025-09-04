import { BrowserRouter as Router } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import { PermissionsProvider } from './context/PermissionsContext';
import { PWAProvider } from './context/PWAContext';
import ErrorBoundary from './components/shared/ErrorBoundary';
import PWAStatus from './components/ui/PWAStatus';
import InstallPrompt from './components/ui/InstallPrompt';
import UpdateNotification from './components/ui/UpdateNotification';
import OfflineNotification from './components/ui/OfflineNotification';
import AppRoutes from './routes';
import './App.css';
import { useBackgroundPrefetch } from './hooks/useBackgroundPrefetch';

function AppContent() {
  const { loading } = useAuth();
  // Kick off background prefetch once authenticated & permissions loaded
  useBackgroundPrefetch();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 sm:h-20 sm:w-20 flex items-center justify-center rounded-full bg-white shadow-lg mb-4">
            <svg className="animate-spin h-8 w-8 sm:h-10 sm:w-10 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">Loading Apex School</h2>
          <p className="text-sm sm:text-base text-gray-600">Please wait while we initialize your session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      {/* PWA Status Bar */}
      <PWAStatus />
      
      {/* PWA Notifications */}
      <UpdateNotification />
      <InstallPrompt />
      <OfflineNotification />
      
      {/* All routes are now managed in the routes directory */}
      <AppRoutes />
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <PWAProvider>
        <AuthProvider>
          <PermissionsProvider>
            <Router>
              <AppContent />
            </Router>
          </PermissionsProvider>
        </AuthProvider>
      </PWAProvider>
    </ErrorBoundary>
  );
}

export default App;
